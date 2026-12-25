package ir.samanasekhi.midnightmotel;

import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import java.io.DataInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;
import java.util.concurrent.ConcurrentLinkedQueue;

/** Mixes every sound of the game: loops, footsteps in space, the manager heard with two ears, echo and a limiter. */
final class Mixer extends Thread {
    static final int N = 512, SRC = 22050, MAXV = 28;
    private final Context cx; private final ConcurrentLinkedQueue<float[]> q = new ConcurrentLinkedQueue<float[]>();
    private volatile boolean quit, paused; private final Object lock = new Object();
    private short[][] snd; private float[] amp; private int rate = 44100;

    static final class Loop { short[] d; float a; double p; float v, vt, vk = .4f, c = 20000, ct = 20000, ck = .25f, z; int bus; }
    static final class Voice { short[] d; float a, g, cut, pan, x, y, z, ref, rev, l1, l2, gl, gr; double p, st; int mode, wait; boolean on, fresh; float b0, b1, b2, a1, a2, x1, x2, y1, y2; }
    private final Loop[] loops = new Loop[10]; private final Voice[] vs = new Voice[MAXV];
    private final float[] L = new float[N], R = new float[N], rv = new float[N], mg = new float[N];
    private float vm = .9f, vsf = 1, vu = .7f, vmT = .9f, vsT = 1, vuT = .7f, lx, ly, lz, fx, fz = -1, mx, my, mz, mCut = 8000, mCutT = 8000, mz1, mz2, mgL, mgR, shL, shR; private final float[] ring = new float[128]; private int ringP; private float dl, dr;
    private boolean susp; private final Echo echo = new Echo(); private float env;

    Mixer(Context c) { super("mixer"); cx = c; for (int i = 0; i < loops.length; i++) loops[i] = new Loop(); for (int i = 0; i < MAXV; i++) vs[i] = new Voice(); setDaemon(true); start(); }
    void send(float[] f) { if (snd != null || q.size() < 400) q.add(f); }
    void pause(boolean p) { synchronized (lock) { paused = p; lock.notifyAll(); } }
    /** in the same queue as the sounds, so what the restarted game sends next is not lost */
    void reset() { q.clear(); float[] c = new float[13]; c[0] = 9; q.add(c); }
    void quit() { quit = true; pause(false); }

    private void load() throws IOException {
        java.io.InputStream in = cx.getAssets().open("snd.bin"); DataInputStream d = new DataInputStream(in); byte[] h = new byte[4]; d.readFully(h); int n = ByteBuffer.wrap(h).order(ByteOrder.LITTLE_ENDIAN).getInt(); h = new byte[n * 8]; d.readFully(h); ByteBuffer b = ByteBuffer.wrap(h).order(ByteOrder.LITTLE_ENDIAN); int[] len = new int[n]; amp = new float[n]; for (int i = 0; i < n; i++) { len[i] = b.getInt(); amp[i] = b.getFloat() / 32768f; }
        short[][] s = new short[n][]; for (int i = 0; i < n; i++) { byte[] r = new byte[len[i] * 2]; d.readFully(r); s[i] = new short[len[i]]; ByteBuffer.wrap(r).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(s[i]); } d.close(); snd = s;
    }

    @Override public void run() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO); AudioTrack t = null;
        try {
            load(); int nat = AudioTrack.getNativeOutputSampleRate(AudioManager.STREAM_MUSIC); if (nat >= 32000 && nat <= 48000) rate = nat; echo.init(rate);
            int min = AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT);
            t = new AudioTrack(AudioManager.STREAM_MUSIC, rate, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, N * 4 * 3), AudioTrack.MODE_STREAM);
            if (t.getState() != AudioTrack.STATE_INITIALIZED) return; t.play(); short[] out = new short[N * 2];
            while (!quit) {
                if (paused) { t.pause(); synchronized (lock) { while (paused && !quit) lock.wait(); } if (quit) break; t.play(); }
                float[] c; while ((c = q.poll()) != null) for (int i = 0; i + 13 <= c.length; i += 13) cmd(c, i);
                mix(out); if (t.write(out, 0, out.length) < 0) break;
            }
        } catch (InterruptedException e) { /* closing */ } catch (Throwable e) { android.util.Log.e(Host.TAG, "sound", e); } finally { if (t != null) t.release(); }
    }

    private void cmd(float[] c, int o) {
        switch ((int) c[o]) {
            case 1: { Loop l = loops[(int) c[o + 1]]; int k = (int) c[o + 2]; l.d = snd[k]; l.a = amp[k]; l.bus = (int) c[o + 3]; l.p = c[o + 4] > 0 ? Math.random() * 1.5 * SRC : 0; l.v = l.vt = 0; break; }
            case 2: { Loop l = loops[(int) c[o + 1]]; if (c[o + 4] > 0) { l.ct = c[o + 2]; l.ck = c[o + 3]; } else { l.vt = c[o + 2]; l.vk = c[o + 3]; } break; }
            case 3: vmT = c[o + 1]; vsT = c[o + 2]; vuT = c[o + 3]; break;
            case 4: {
                if (susp) break; Voice v = null; double old = -1; for (Voice x : vs) { if (!x.on) { v = x; break; } double k = x.p / x.d.length; if (k > old) { old = k; v = x; } }
                int k = (int) c[o + 1]; v.d = snd[k]; v.a = amp[k] * c[o + 2]; v.st = c[o + 3] * SRC / rate; v.cut = c[o + 4]; v.mode = (int) c[o + 5]; v.pan = v.x = c[o + 6]; v.y = c[o + 7]; v.z = c[o + 8]; v.ref = c[o + 9]; v.rev = c[o + 10]; v.wait = (int) (c[o + 11] * rate); v.p = 0; v.x1 = v.x2 = v.y1 = v.y2 = 0; v.fresh = true; v.on = true;
                if (v.cut > 0 && v.cut < rate * .45f) { double w = 2 * Math.PI * v.cut / rate, al = Math.sin(w) / (2 * 1.12), cs = Math.cos(w), a0 = 1 + al; v.b0 = (float) ((1 - cs) / 2 / a0); v.b1 = 2 * v.b0; v.b2 = v.b0; v.a1 = (float) (-2 * cs / a0); v.a2 = (float) ((1 - al) / a0); } else v.cut = 0; break;
            }
            case 5: mx = c[o + 1]; my = c[o + 2]; mz = c[o + 3]; break;
            case 6: mCutT = c[o + 1]; break;
            case 7: lx = c[o + 1]; ly = c[o + 2]; lz = c[o + 3]; fx = c[o + 4]; fz = c[o + 5]; break;
            case 8: susp = c[o + 1] > 0; break;
            case 10: vg = c[o + 1]; break;
            case 9: for (Voice v : vs) v.on = false; for (Loop l : loops) l.v = l.vt = 0; susp = false; break;
            default: break;
        }
    }
    /* the friend's voice: a ring that the network thread fills; it starts a tenth of a second behind, so small delays are not heard */
    private final float[] vq = new float[16384]; private volatile long vw; private long vr0; private double vfr; private boolean vplay; private long vsince; private float vg = 1, v1, v2;
    void voice(float[] a, boolean gap) { long w = vw; if (w - vread > Adpcm.RATE * 7 / 10) return; for (int i = 0; i < a.length; i++) vq[(int) (w + i) & 16383] = gap && i < 24 ? a[i] * i / 24 : a[i]; vw = w + a.length; }
    private volatile long vread;
    private void friend() {
        long have = vw - vr0; if (!vplay) { if (have <= 0) { vsince = 0; return; } long t = System.nanoTime(); if (vsince == 0) vsince = t; if (have < Adpcm.RATE / 10 && t - vsince < 200000000L) return; vplay = true; vfr = 0; }
        double st = (double) Adpcm.RATE / rate * (have > Adpcm.RATE / 5 ? 1.05 : 1); float k = 1 - (float) Math.exp(-2 * Math.PI * 5400 / rate), g = vg * 1.8f;
        for (int i = 0; i < N; i++) { if (vw - vr0 < 2) { vplay = false; vsince = 0; vr0 = vw; break; } float a = vq[(int) vr0 & 16383], b = vq[(int) (vr0 + 1) & 16383], x = a + (b - a) * (float) vfr; v1 += k * (x - v1); v2 += k * (v1 - v2); L[i] += v2 * g; R[i] += v2 * g; vfr += st; if (vfr >= 1) { vfr -= 1; vr0++; } } vread = vr0;
    }
    /** -1 left .. 1 right, from the listener's point of view */
    private float side(float x, float y, float z) { float dx = x - lx, dz = z - lz, d = (float) Math.sqrt(dx * dx + dz * dz); return d < .001f ? 0 : (dx * -fz + dz * fx) / d; }
    private float far(float x, float y, float z, float ref, float roll) { float dx = x - lx, dy = y - ly, dz = z - lz, d = (float) Math.sqrt(dx * dx + dy * dy + dz * dz); return ref / (ref + roll * (Math.max(d, ref) - ref)); }
    private static float ease(float v, float t, float tc, float dt) { return t + (v - t) * (float) Math.exp(-dt / Math.max(.004f, tc)); }

    private void mix(short[] out) {
        if (susp) { Arrays.fill(out, (short) 0); return; }
        Arrays.fill(L, 0); Arrays.fill(R, 0); Arrays.fill(rv, 0); Arrays.fill(mg, 0); final float dt = (float) N / rate; final double step = (double) SRC / rate;
        float s0 = vsf, u0 = vu; vsf = ease(vsf, vsT, .05f, dt); vu = ease(vu, vuT, .05f, dt); float sfx = vsf;
        for (Loop l : loops) {
            if (l.d == null) continue; float v0 = l.v * (l.bus == 1 ? u0 : s0), c0 = l.c; l.v = ease(l.v, l.vt, l.vk, dt); l.c = ease(l.c, l.ct, l.ck, dt); float v1 = l.v * (l.bus == 1 ? vu : vsf); final int n = l.d.length;
            if (v0 < .0004f && v1 < .0004f) { l.p += step * N; while (l.p >= n) l.p -= n; continue; }
            float g = v0 * l.a, dg = (v1 - v0) * l.a / N, z = l.z, k = l.c > 16000 ? 1 : 1 - (float) Math.exp(-2 * Math.PI * l.c / rate); double p = l.p; short[] d = l.d;
            for (int i = 0; i < N; i++) { int a = (int) p, b = a + 1 == n ? 0 : a + 1; float f = (float) (p - a), x = d[a] + (d[b] - d[a]) * f; z += k * (x - z); float y = z * g; g += dg; L[i] += y; R[i] += y; p += step; if (p >= n) p -= n; }
            l.p = p; l.z = z;
        }
        boolean man = false;
        for (Voice v : vs) {
            if (!v.on) continue; int i = 0; if (v.wait > 0) { if (v.wait >= N) { v.wait -= N; continue; } i = v.wait; v.wait = 0; }
            float gl = v.a * sfx, gr = gl; if (v.mode == 1) { float x = (v.pan + 1) * .7853982f; gl *= Math.cos(x) * 1.414f; gr *= Math.sin(x) * 1.414f; } else if (v.mode == 2) { float x = (side(v.x, v.y, v.z) + 1) * .7853982f, k = far(v.x, v.y, v.z, v.ref, 1.1f); gl *= k * (float) Math.cos(x); gr *= k * (float) Math.sin(x); }
            if (v.fresh) { v.gl = gl; v.gr = gr; v.fresh = false; } float a = v.gl, b = v.gr, da = (gl - a) / N, db = (gr - b) / N; v.gl = gl; v.gr = gr; final short[] d = v.d; final int n = d.length - 1; double p = v.p; final double st = v.st; final float rev = v.rev * (v.mode == 2 ? .7f : 1); final boolean fl = v.cut > 0, m3 = v.mode == 3; if (m3) man = true;
            for (; i < N; i++) { int k = (int) p; if (k >= n) { v.on = false; break; } float x = d[k] + (d[k + 1] - d[k]) * (float) (p - k); p += st; if (fl) { float y = v.b0 * x + v.b1 * v.x1 + v.b2 * v.x2 - v.a1 * v.y1 - v.a2 * v.y2; v.x2 = v.x1; v.x1 = x; v.y2 = v.y1; v.y1 = y; x = y; } if (m3) mg[i] += x * a; else { float l = x * a, r = x * b; L[i] += l; R[i] += r; rv[i] += (l + r) * rev; } a += da; b += db; }
            v.p = p;
        }
        manager(dt); friend();
        echo.run(rv, L, R); vm = ease(vm, vmT, .05f, dt); final float at = 1 - (float) Math.exp(-1 / (.003 * rate)), re = 1 - (float) Math.exp(-1 / (.2 * rate)), mk = 2.16f; float e = env, m = vm;
        for (int i = 0; i < N; i++) { float l = L[i] * m, r = R[i] * m, x = Math.max(Math.abs(l), Math.abs(r)); e += (x > e ? at : re) * (x - e); float g = mk; if (e > .2f) g *= (float) Math.pow(e / .2f, -.8); l = soft(l * g); r = soft(r * g); out[i * 2] = (short) (l * 32767); out[i * 2 + 1] = (short) (r * 32767); } env = e < 1e-9f ? 0 : e;
    }
    private static float soft(float x) { return x > .8f ? .8f + .2f * (1 - 1 / (1 + (x - .8f) * 5)) : x < -.8f ? -.8f - .2f * (1 - 1 / (1 + (-x - .8f) * 5)) : x; }
    /** the night manager: later and duller in the ear that is turned away */
    private void manager(float dt) {
        float s = side(mx, my, mz), g = far(mx, my, mz, 1.2f, 1.35f), gl = g * (s > 0 ? 1 - .5f * s : 1), gr = g * (s < 0 ? 1 + .5f * s : 1), itd = .00065f * rate, tl = s > 0 ? s * itd : 0, tr = s < 0 ? -s * itd : 0; mCut = ease(mCut, mCutT, .15f, dt); float k = 1 - (float) Math.exp(-2 * Math.PI * Math.min(mCut, 15000) / rate), kl = 1 - .72f * Math.max(0, s), kr = 1 - .72f * Math.max(0, -s), da = (gl - mgL) / N, db = (gr - mgR) / N;
        for (int i = 0; i < N; i++) { mz1 += k * (mg[i] - mz1); mz2 += k * (mz1 - mz2); ring[ringP] = mz2; dl += (tl - dl) * .002f; dr += (tr - dr) * .002f; float a = tap(dl), b = tap(dr); shL += kl * (a - shL); shR += kr * (b - shR); mgL += da; mgR += db; float l = shL * mgL, r = shR * mgR; L[i] += l; R[i] += r; rv[i] += (l + r) * .2f; ringP = ringP + 1 & 127; }
    }
    private float tap(float d) { int k = (int) d; float f = d - k; return ring[ringP - k & 127] * (1 - f) + ring[ringP - k - 1 & 127] * f; }

    /** short, dark room echo */
    static final class Echo {
        final int[] cl = { 1116, 1277, 1422, 1557, 1617, 1188 }; final float[][] c = new float[12][], ap = new float[4][]; final int[] ci = new int[12], ai = new int[4]; final float[] z = new float[12]; float fb = .8f, lp;
        void init(int rate) { for (int i = 0; i < 12; i++) c[i] = new float[(cl[i % 6] + i / 6 * 23) * rate / 44100]; int[] a = { 556, 341, 579, 364 }; for (int i = 0; i < 4; i++) ap[i] = new float[a[i] * rate / 44100]; }
        void run(float[] in, float[] L, float[] R) {
            for (int i = 0; i < in.length; i++) {
                lp += .5f * (in[i] * .032f - lp); float x = lp + 1e-12f, l = 0, r = 0;
                for (int k = 0; k < 12; k++) { float[] b = c[k]; int p = ci[k]; float o = b[p]; z[k] += .55f * (o - z[k]); b[p] = x + z[k] * fb; ci[k] = p + 1 == b.length ? 0 : p + 1; if (k < 6) l += o; else r += o; }
                for (int k = 0; k < 4; k++) { float[] b = ap[k]; int p = ai[k]; float o = b[p], v = k < 2 ? l : r; b[p] = v + o * .5f; v = o - v * .5f; ai[k] = p + 1 == b.length ? 0 : p + 1; if (k < 2) l = v; else r = v; }
                L[i] += l * 2.4f; R[i] += r * 2.4f;
            }
        }
    }
}
