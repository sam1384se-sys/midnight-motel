package ir.samanasekhi.midnightmotel;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.opengl.GLSurfaceView;
import android.os.Vibrator;
import android.util.Log;
import com.eclipsesource.v8.JavaCallback;
import com.eclipsesource.v8.V8;
import com.eclipsesource.v8.V8Array;
import com.eclipsesource.v8.V8ArrayBuffer;
import com.eclipsesource.v8.V8Object;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

/** Runs the game logic (V8 engine, no browser) on the graphics thread and gives it graphics, text, sound, storage and network. */
final class Host implements GLSurfaceView.Renderer {
    static final String TAG = "MidnightMotel";
    final Main m;
    volatile boolean dead;
    private V8 v8;
    private GlPlay gl;
    private Paint2D paint;
    private final ByteBuffer cmd = mem(1 << 20), blob = mem(8 << 20), pnt = mem(1 << 20);
    private Bitmap sheet;
    private final long t0 = System.nanoTime();
    private final ArrayList<Object[]> q = new ArrayList<Object[]>();
    private int w, h; private float dpr; private int[] cut = new int[4]; private boolean sized;
    private final Map<Integer, Sock> socks = new HashMap<Integer, Sock>(); private final Map<Integer, Rtc> lines = new HashMap<Integer, Rtc>();
    private byte[] mesh; private int blank;

    static ByteBuffer mem(int n) { return ByteBuffer.allocateDirect(n).order(ByteOrder.nativeOrder()); }
    Host(Main m) { this.m = m; }

    /* ---- things that happen on other threads wait here for the next frame ---- */
    void event(Object... e) { synchronized (q) { q.add(e); } }
    void touch(int k, int id, float x, float y) {
        synchronized (q) {
            if (k == 1) for (int i = q.size() - 1; i >= 0; i--) { Object[] o = q.get(i); if (!"J_ontouch".equals(o[0]) || (Integer) o[2] == id && (Integer) o[1] != 1) break; if ((Integer) o[2] == id) { o[3] = (double) x; o[4] = (double) y; return; } }
            q.add(new Object[] { "J_ontouch", k, id, (double) x, (double) y });
        }
    }
    void size(int w, int h, float dpr, int[] cut) { synchronized (q) { this.w = w; this.h = h; this.dpr = dpr; this.cut = cut.clone(); sized = true; } event("size"); }
    void hide(final boolean on) { m.gl.queueEvent(new Runnable() { public void run() { if (v8 != null) call("J_onhide", on ? 1 : 0); } }); }
    void eval(final String js) { m.gl.queueEvent(new Runnable() { public void run() { try { Log.i(TAG, "EVAL " + v8.executeScript(js)); } catch (Throwable e) { Log.e(TAG, "EVAL error " + e); } } }); }

    private void call(String f, Object... a) {
        try { Object r = v8.executeJSFunction(f, a); if (r instanceof com.eclipsesource.v8.Releasable) ((com.eclipsesource.v8.Releasable) r).release(); }
        catch (Throwable e) { Log.e(TAG, f + ": " + e); }
    }

    /* ---- GLSurfaceView ---- */
    @Override public void onSurfaceCreated(GL10 g, EGLConfig c) { if (v8 != null) stop(); /* the phone threw the graphics away: start again, the save is kept */ }
    @Override public void onSurfaceChanged(GL10 g, int w, int h) { }
    @Override public void onDrawFrame(GL10 g) {
        if (dead) return;
        /* two empty frames first, so the window is on the screen while the engine starts */
        if (v8 == null) { if (!sized || ++blank < 3) return; try { start(); } catch (Throwable e) { Log.e(TAG, "start", e); throw new RuntimeException(e); } }
        Object[][] ev; synchronized (q) { ev = q.toArray(new Object[q.size()][]); q.clear(); }
        for (Object[] e : ev) {
            if (e[0].equals("size")) { sendSize(); continue; }
            if (e[0].equals("bytes")) { byte[] b = (byte[]) e[2]; blob.position(0); blob.put(b); call("J_onws", e[1], 3, "", b.length); continue; }
            if (e[0].equals("rtcbytes")) { byte[] b = (byte[]) e[2]; blob.position(0); blob.put(b); call("J_onrtc", e[1], "bytes", 0, b.length, ""); continue; }
            Object[] a = new Object[e.length - 1]; System.arraycopy(e, 1, a, 0, a.length); call((String) e[0], a);
        }
        call("J_tick");
    }
    private void sendSize() { call("J_onsize", (double) (w / dpr), (double) (h / dpr), (double) dpr, (double) (cut[0] / dpr), (double) (cut[1] / dpr), (double) (cut[2] / dpr), (double) (cut[3] / dpr), android.os.Build.VERSION.SDK_INT); }
    private void stop() { m.talk.stop(); m.talk.line = null; m.talk.direct = null; for (Rtc r : lines.values()) r.close(); lines.clear(); for (Sock s : socks.values()) s.close(); socks.clear(); try { v8.release(false); } catch (Throwable e) { Log.w(TAG, "release " + e); } v8 = null; m.mixer.reset(); }

    private interface Fn { Object run(V8Array a); }
    private void reg(String name, final Fn f) { v8.registerJavaMethod(new JavaCallback() { public Object invoke(V8Object self, V8Array a) { try { return f.run(a); } catch (RuntimeException e) { Log.e(TAG, "host", e); throw e; } } }, name); }

    private void start() throws Exception {
        paint = new Paint2D(m); GlPlay.trace = (m.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        gl = new GlPlay(cmd, blob);
        V8.setFlags("--stack-size=640"); /* the graphics thread of a phone has only 1 MB of stack */
        v8 = V8.createV8Runtime();
        ByteBuffer[] b = { cmd, blob, pnt }; String[] bn = { "J_cmd", "J_blob", "J_paint" };
        for (int i = 0; i < 3; i++) { V8ArrayBuffer x = new V8ArrayBuffer(v8, b[i]); v8.add(bn[i], x); x.release(); }
        reg("J_now", new Fn() { public Object run(V8Array a) { return (System.nanoTime() - t0) / 1e6; } });
        reg("J_flush", new Fn() { public Object run(V8Array a) { gl.play(a.getInteger(0)); return null; } });
        reg("J_gl", new Fn() { public Object run(V8Array a) { return gl.ask(a.getInteger(0), a.getInteger(1), a.getInteger(2), a.getString(3)); } });
        reg("J_gls", new Fn() { public Object run(V8Array a) { return gl.text(a.getInteger(0), a.getInteger(1), a.getInteger(2)); } });
        reg("J_canvas", new Fn() { public Object run(V8Array a) { canvas(a.getInteger(0), a.getInteger(1), a.getInteger(2), a.getInteger(3), a.getString(4)); return null; } });
        reg("J_measure", new Fn() { public Object run(V8Array a) { float[] r = paint.measure(a.getString(0), a.getInteger(1), (float) a.getDouble(2), (float) a.getDouble(3)); pnt.putFloat(0, r[0]); pnt.putFloat(4, r[1]); return null; } });
        reg("J_audio", new Fn() { public Object run(V8Array a) { float[] f = new float[a.getInteger(0)]; pnt.position(0); pnt.asFloatBuffer().get(f); m.mixer.send(f); return null; } });
        final SharedPreferences sp = m.getSharedPreferences("save", Context.MODE_PRIVATE);
        reg("J_store", new Fn() { public Object run(V8Array a) { String v = a.getType(1) == V8.STRING ? a.getString(1) : null; if (v == null) sp.edit().remove(a.getString(0)).apply(); else sp.edit().putString(a.getString(0), v).apply(); return null; } });
        reg("J_wsend", new Fn() { public Object run(V8Array a) { Sock s = socks.get(a.getInteger(0)); if (s == null) return null; if (a.getType(1) == V8.STRING) s.send(1, a.getString(1).getBytes(java.nio.charset.Charset.forName("UTF-8"))); else { byte[] d = new byte[a.getInteger(2)]; blob.position(0); blob.get(d); s.send(2, d); } return null; } });
        reg("J_sys", new Fn() { public Object run(V8Array a) { return sys(a.getString(0), a.getString(1)); } });
        long t = System.nanoTime();
        v8.executeVoidScript("var J_boot;"); /* the globals the script fills in */
        byte[] js = read("game.js");
        v8.executeVoidScript(new String(js, "UTF-8").replace("(() => { 'use strict';", "J_boot = (() => { 'use strict';").replaceFirst("\\}\\)\\(\\);\\s*$", "});"), "game.js", 0);
        /* sizes and saves must be there before the first line of the game runs */
        v8.executeVoidScript("var J_pre = " + pre(sp) + ";");
        v8.executeVoidScript("J_boot();");
        Log.i(TAG, "engine " + V8.getV8Version() + " ready in " + (System.nanoTime() - t) / 1000000 + " ms, " + android.opengl.GLES20.glGetString(android.opengl.GLES20.GL_RENDERER));
    }
    private String pre(SharedPreferences sp) {
        org.json.JSONObject o = new org.json.JSONObject(), s = new org.json.JSONObject();
        try {
            for (Map.Entry<String, ?> e : sp.getAll().entrySet()) s.put(e.getKey(), e.getValue());
            o.put("save", s).put("w", w / dpr).put("h", h / dpr).put("dpr", dpr).put("sl", cut[0] / dpr).put("st", cut[1] / dpr).put("sr", cut[2] / dpr).put("sb", cut[3] / dpr).put("api", android.os.Build.VERSION.SDK_INT).put("tier", guess());
        } catch (org.json.JSONException e) { throw new RuntimeException(e); }
        return o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
    }
    /** 0 light, 1 medium, 2 high: what this phone probably manages; the game measures the real speed afterwards */
    private int guess() {
        android.app.ActivityManager.MemoryInfo i = new android.app.ActivityManager.MemoryInfo();
        ((android.app.ActivityManager) m.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(i);
        long mb = i.totalMem >> 20; int cores = Runtime.getRuntime().availableProcessors();
        int t = mb < 2300 || cores <= 4 && android.os.Build.VERSION.SDK_INT < 26 ? 0 : mb >= 5300 && cores >= 8 && android.os.Build.VERSION.SDK_INT >= 28 ? 2 : 1;
        Log.i(TAG, "memory " + mb + " MB, " + cores + " cores, starting quality " + t); return t;
    }
    byte[] read(String name) {
        try { InputStream in = m.getAssets().open(name); java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(Math.max(in.available(), 1024)); byte[] b = new byte[65536]; int k; while ((k = in.read(b)) > 0) o.write(b, 0, k); in.close(); return o.toByteArray(); }
        catch (java.io.IOException e) { throw new RuntimeException(e); }
    }

    /** kind 0: the interface, shown by the view on top. kind 1: a texture; its pixels go back into the shared block. */
    private void canvas(int kind, int cw, int ch, int n, String s) {
        Paint2D.Frame f = new Paint2D.Frame(); f.n = n; f.a = new int[n]; pnt.position(0); pnt.asIntBuffer().get(f.a, 0, n); f.s = s.split("\u0001", -1);
        if (kind == 0) { m.overlay.show(f); return; }
        if (sheet == null || sheet.getWidth() != cw || sheet.getHeight() != ch) sheet = Bitmap.createBitmap(cw, ch, Bitmap.Config.ARGB_8888);
        paint.play(new android.graphics.Canvas(sheet), f);
        blob.position(0); sheet.copyPixelsToBuffer(blob);
    }

    /** "t12c 512": one ready-made texture, unpacked into the shared block; half size comes straight from the decoder */
    private void texture(String v) {
        String[] p = v.split(" "); int s = Integer.parseInt(p[1]), full = p[0].endsWith("c") ? 512 : 256; byte[] b = read(p[0]);
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inPremultiplied = false; o.inPreferredConfig = Bitmap.Config.ARGB_8888; o.inSampleSize = Math.max(1, full / s);
        Bitmap i = BitmapFactory.decodeByteArray(b, 0, b.length, o);
        if (i == null || i.getWidth() != s) throw new IllegalStateException("texture " + v);
        blob.clear(); i.copyPixelsToBuffer(blob); blob.clear(); i.recycle();
    }

    private String sys(final String k, final String v) {
        if (k.equals("log")) Log.i(TAG, v);
        else if (k.equals("err")) Log.e(TAG, v);
        else if (k.equals("rand")) { byte[] b = new byte[Integer.parseInt(v)]; new SecureRandom().nextBytes(b); StringBuilder o = new StringBuilder(); for (byte x : b) o.append(Character.forDigit(x >> 4 & 15, 16)).append(Character.forDigit(x & 15, 16)); return o.toString(); }
        else if (k.equals("vibrate")) { Vibrator x = (Vibrator) m.getSystemService(Context.VIBRATOR_SERVICE); if (x != null) try { x.vibrate(Math.min(600, (long) Double.parseDouble(v))); } catch (RuntimeException e) { /* no motor */ } }
        else if (k.equals("mesh")) { if (mesh == null) mesh = read("mesh.bin"); String[] p = v.split(" "); blob.position(0); blob.put(mesh, Integer.parseInt(p[0]), Integer.parseInt(p[1])); }
        else if (k.equals("tex")) texture(v);
        else if (k.equals("booted")) { mesh = null; sheet = null; }
        else if (k.equals("image")) { byte[] b = read("poster" + v); Bitmap i = BitmapFactory.decodeByteArray(b, 0, b.length); if (i == null) return "0x0"; synchronized (Paint2D.IMG) { Paint2D.IMG.put(Integer.parseInt(v), i); } return i.getWidth() + "x" + i.getHeight(); }
        else if (k.equals("talk")) return (m.talk.speaking ? "1" : "0") + (m.talk.hearing() ? "1" : "0");
        else if (k.equals("mic") && v.equals("0")) m.talk.stop();
        else if (k.equals("ws")) { int c = v.indexOf(' '); int id = Integer.parseInt(v.substring(0, c)); Sock s = new Sock(this, id, v.substring(c + 1)); socks.put(id, s); m.talk.line = s; s.start(); }
        else if (k.startsWith("rtc")) { /* the direct line: "id rest" */
            if (k.equals("rtc?")) return Rtc.able() ? "1" : ""; int c = v.indexOf(' '); int id = Integer.parseInt(c < 0 ? v : v.substring(0, c)); String x = c < 0 ? "" : v.substring(c + 1); Rtc r = lines.get(id);
            if (k.equals("rtcnew")) { r = new Rtc(this, id, x); lines.put(id, r); m.talk.direct = r; }
            else if (r == null) return "0";
            else if (k.equals("rtcbuf")) return String.valueOf(r.waiting());
            else if (k.equals("rtcask")) { String[] p = x.split(" ", 3); r.ask(Integer.parseInt(p[0]), p[1], p.length > 2 ? p[2] : ""); }
            else if (k.equals("rtctext")) r.send(x.getBytes(java.nio.charset.Charset.forName("UTF-8")), false);
            else if (k.equals("rtcsend")) { byte[] d = new byte[Integer.parseInt(x)]; blob.position(0); blob.get(d); r.send(d, true); }
            else if (k.equals("rtcclose")) { lines.remove(id); if (m.talk.direct == r) m.talk.direct = null; r.close(); }
        }
        else if (k.equals("wsbuf")) { Sock s = socks.get(Integer.parseInt(v)); return s == null ? "0" : String.valueOf(s.waiting()); }
        else if (k.equals("wsclose")) { Sock s = socks.remove(Integer.parseInt(v)); if (s != null) s.close(); }
        else m.runOnUiThread(new Runnable() { public void run() { ui(v, k); } });
        return "";
    }
    private void ui(String v, String k) {
        if (k.equals("mic")) m.askMic();
        else if (k.equals("surface")) { String[] p = v.split("x"); m.gl.getHolder().setFixedSize(Integer.parseInt(p[0]), Integer.parseInt(p[1])); }
        else if (k.equals("exit")) m.moveTaskToBack(true);
        else if (k.equals("url")) { if (v.startsWith("https://www.instagram.com/")) try { m.startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(v))); } catch (RuntimeException e) { /* no browser on this device */ } }
        else if (k.equals("restart")) m.gl.queueEvent(new Runnable() { public void run() { if (v8 != null) stop(); } }); /* the next frame starts the game again from its save */
        else if (k.equals("share")) { Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, v); m.startActivity(Intent.createChooser(i, null)); }
        else if (k.equals("ask")) { String[] p = v.split("\u0001", -1); m.ask(p[0], p[1], p[2], p[3], p[4]); }
    }
}
