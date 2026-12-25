package ir.samanasekhi.midnightmotel;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.media.AudioManager;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.GLSurfaceView;
import android.os.Build;
import android.os.Bundle;
import android.text.InputFilter;
import android.text.InputType;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;

/** The one screen of the game: a GL surface for the picture and a plain View on top for menus and buttons. */
public final class Main extends Activity {
    GLSurfaceView gl;
    Overlay overlay;
    Host host;
    Mixer mixer;
    Talk talk;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) try { /* use the strip beside the camera hole too */
            WindowManager.LayoutParams p = getWindow().getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1);
            getWindow().setAttributes(p);
        } catch (Exception e) { /* older system */ }
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (!es3()) {
            new AlertDialog.Builder(this).setCancelable(false).setMessage("گرافیک این گوشی OpenGL ES 3 نداره و بازی روش اجرا نمی‌شه.\n\nThis phone has no OpenGL ES 3 graphics, which the game needs.")
                .setPositiveButton("OK", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { finish(); } }).show();
            return;
        }
        mixer = new Mixer(this);
        host = new Host(this);
        talk = new Talk(host, mixer);
        gl = new GLSurfaceView(this);
        gl.setEGLContextClientVersion(3);
        gl.setEGLConfigChooser(8, 8, 8, 0, 0, 0);
        gl.setPreserveEGLContextOnPause(true);
        gl.setRenderer(host);
        overlay = new Overlay(this);
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(0xff05070c);
        f.addView(gl, new FrameLayout.LayoutParams(-1, -1));
        f.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        setContentView(f);
        immerse();
    }

    /** asks the graphics driver itself: the version that phones write in their settings is not always right */
    static boolean es3() {
        EGLDisplay d = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        int[] v = new int[2], n = new int[1];
        if (!EGL14.eglInitialize(d, v, 0, v, 1)) return false;
        EGLConfig[] c = new EGLConfig[1];
        if (!EGL14.eglChooseConfig(d, new int[] { EGL14.EGL_RENDERABLE_TYPE, 0x40, EGL14.EGL_RED_SIZE, 8, EGL14.EGL_NONE }, 0, c, 0, 1, n, 0) || n[0] < 1) return false;
        EGLContext x = EGL14.eglCreateContext(d, c[0], EGL14.EGL_NO_CONTEXT, new int[] { EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE }, 0);
        if (x == null || x == EGL14.EGL_NO_CONTEXT) return false;
        EGL14.eglDestroyContext(d, x);
        return true;
    }

    void immerse() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immerse(); }
    @Override protected void onPause() { super.onPause(); if (host == null) return; host.hide(true); talk.stop(); gl.onPause(); mixer.pause(true); }
    @Override protected void onResume() { super.onResume(); if (host == null) return; immerse(); gl.onResume(); mixer.pause(false); host.hide(false); }
    @Override protected void onDestroy() { super.onDestroy(); if (talk != null) talk.stop(); if (mixer != null) mixer.quit(); if (host != null) { host.dead = true; android.os.Process.killProcess(android.os.Process.myPid()); } }
    @Override public void onBackPressed() { if (host != null) host.event("J_onback"); else super.onBackPressed(); }

    /** Test builds only: runs a line of script that "adb" passes in and logs the answer. */
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String js = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 ? i.getStringExtra("js") : null;
        if (js != null && host != null) host.eval(new String(android.util.Base64.decode(js, 0)));
    }

    /** Voice chat: the phone asks the player once; before Android 6 the permission was given when the app was installed. */
    void askMic() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { android.Manifest.permission.RECORD_AUDIO }, 7);
        else talk.start();
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code != 7 || host == null) return; immerse();
        if (r.length > 0 && r[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) host.event("J_onmic", 2); else host.event("J_onmic", -1);
    }

    /** Asks for a name, a room code or a server address with the phone's own keyboard. */
    void ask(final String kind, String title, String value, String ok, String cancel) {
        final EditText e = new EditText(this);
        e.setSingleLine(true);
        e.setText(value);
        e.setSelection(e.getText().length());
        if (kind.equals("relay")) e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        else if (kind.equals("code")) { e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS); e.setFilters(new InputFilter[] { new InputFilter.LengthFilter(4) }); }
        else e.setFilters(new InputFilter[] { new InputFilter.LengthFilter(16) });
        e.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        FrameLayout box = new FrameLayout(this);
        int p = (int) (20 * getResources().getDisplayMetrics().density);
        box.setPadding(p, p / 2, p, 0);
        box.addView(e);
        AlertDialog d = new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert).setTitle(title).setView(box)
            .setPositiveButton(ok, new DialogInterface.OnClickListener() { public void onClick(DialogInterface x, int w) { host.event("J_onask", kind, e.getText().toString()); } })
            .setNegativeButton(cancel, null).create();
        d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        d.setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface x) { immerse(); } });
        d.show();
    }

    /** Menus, buttons and subtitles; also receives every finger. */
    static final class Overlay extends View {
        final Main m;
        final Paint2D p;
        Paint2D.Frame frame;
        Overlay(Main m) { super(m); this.m = m; p = new Paint2D(m); setWillNotDraw(false); }
        void show(Paint2D.Frame f) { synchronized (this) { frame = f; } postInvalidateOnAnimation(); }
        @Override protected void onDraw(android.graphics.Canvas c) { Paint2D.Frame f; synchronized (this) { f = frame; } if (f != null) p.play(c, f); }
        @Override protected void onSizeChanged(int w, int h, int ow, int oh) { report(); }
        int[] cut = new int[4];
        @Override public WindowInsets onApplyWindowInsets(WindowInsets i) {
            if (Build.VERSION.SDK_INT >= 28) try {
                Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(i);
                String[] n = { "getSafeInsetLeft", "getSafeInsetTop", "getSafeInsetRight", "getSafeInsetBottom" };
                for (int k = 0; k < 4; k++) cut[k] = c == null ? 0 : (Integer) c.getClass().getMethod(n[k]).invoke(c);
                report();
            } catch (Exception e) { /* no cutout information */ }
            return super.onApplyWindowInsets(i);
        }
        void report() { if (getWidth() > getHeight()) m.host.size(getWidth(), getHeight(), getResources().getDisplayMetrics().density, cut); }
        @Override public boolean onTouchEvent(MotionEvent e) {
            int a = e.getActionMasked(), i = e.getActionIndex();
            if (a == MotionEvent.ACTION_DOWN || a == MotionEvent.ACTION_POINTER_DOWN) m.host.touch(0, e.getPointerId(i), e.getX(i), e.getY(i));
            else if (a == MotionEvent.ACTION_MOVE) { for (int k = 0; k < e.getPointerCount(); k++) m.host.touch(1, e.getPointerId(k), e.getX(k), e.getY(k)); }
            else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_POINTER_UP) m.host.touch(2, e.getPointerId(i), e.getX(i), e.getY(i));
            else if (a == MotionEvent.ACTION_CANCEL) { for (int k = 0; k < e.getPointerCount(); k++) m.host.touch(3, e.getPointerId(k), e.getX(k), e.getY(k)); }
            return true;
        }
    }
}
