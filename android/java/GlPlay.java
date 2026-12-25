package ir.samanasekhi.midnightmotel;

import android.opengl.GLES20;
import android.opengl.GLES30;
import java.nio.ByteBuffer;
import java.nio.FloatBuffer;
import java.nio.IntBuffer;
import java.util.Arrays;

/** Plays the command list written by class GL in 00_host.js with OpenGL ES 3. */
final class GlPlay {
    private final IntBuffer in; private final FloatBuffer fl; private final ByteBuffer blob;
    private int[] tex = new int[1024], locs = new int[512]; private int nLoc = 1; /* object number -> GL name; every number is used once */
    private final int[] one = new int[1];
    private int i;

    GlPlay(ByteBuffer c, ByteBuffer b) { c.position(0); in = c.asIntBuffer(); fl = c.asFloatBuffer(); blob = b; }
    private int n() { return in.get(i++); }
    private float f() { return fl.get(i++); }
    private int obj() { int k = in.get(i++); return k == 0 ? 0 : tex[k]; }
    private void put(int k, int v) { if (k >= tex.length) tex = Arrays.copyOf(tex, Math.max(k + 1, tex.length * 2)); tex[k] = v; }
    private ByteBuffer at(int o, int len) { blob.limit(o + len); blob.position(o); return blob; }
    private int gone() { int k = in.get(i++); one[0] = tex[k]; tex[k] = 0; return one[0]; }

    static boolean trace; /* test builds: says which graphics call was slow */
    void play(int len) {
        i = 0; long t = 0; int last = 0;
        while (i < len) {
            if (trace) { long u = System.nanoTime(); if (last > 0 && u - t > 400000000L) android.util.Log.i(Host.TAG, "slow graphics command " + last + " " + (u - t) / 1000000 + " ms"); t = u; }
            int op = in.get(i++), k, a, b, c, d; last = op;
            switch (op) {
                case 1: k = n(); GLES20.glGenTextures(1, one, 0); put(k, one[0]); break;
                case 2: k = n(); GLES20.glGenBuffers(1, one, 0); put(k, one[0]); break;
                case 3: k = n(); GLES20.glGenFramebuffers(1, one, 0); put(k, one[0]); break;
                case 4: k = n(); GLES20.glGenRenderbuffers(1, one, 0); put(k, one[0]); break;
                case 5: k = n(); GLES30.glGenVertexArrays(1, one, 0); put(k, one[0]); break;
                case 6: k = n(); put(k, GLES20.glCreateProgram()); break;
                case 7: k = n(); put(k, GLES20.glCreateShader(n())); break;
                case 8: gone(); GLES20.glDeleteTextures(1, one, 0); break;
                case 9: gone(); GLES20.glDeleteBuffers(1, one, 0); break;
                case 10: gone(); GLES20.glDeleteFramebuffers(1, one, 0); break;
                case 11: gone(); GLES20.glDeleteRenderbuffers(1, one, 0); break;
                case 12: gone(); GLES30.glDeleteVertexArrays(1, one, 0); break;
                case 13: GLES20.glActiveTexture(n()); break;
                case 14: a = n(); GLES20.glBindTexture(a, obj()); break;
                case 15: a = n(); GLES20.glBindBuffer(a, obj()); break;
                case 16: a = n(); GLES20.glBindFramebuffer(a, obj()); break;
                case 17: a = n(); GLES20.glBindRenderbuffer(a, obj()); break;
                case 18: GLES30.glBindVertexArray(obj()); break;
                case 19: GLES20.glUseProgram(obj()); break;
                case 20: a = obj(); GLES20.glAttachShader(a, obj()); break;
                case 21: GLES20.glCompileShader(obj()); break;
                case 22: GLES20.glLinkProgram(obj()); break;
                case 23: GLES20.glEnable(n()); break;
                case 24: GLES20.glDisable(n()); break;
                case 25: a = n(); GLES20.glBlendFunc(a, n()); break;
                case 26: a = n(); b = n(); c = n(); GLES20.glBlendFuncSeparate(a, b, c, n()); break;
                case 27: GLES20.glDepthFunc(n()); break;
                case 28: GLES20.glDepthMask(n() != 0); break;
                case 29: GLES20.glCullFace(n()); break;
                case 30: GLES20.glFrontFace(n()); break;
                case 31: a = n(); b = n(); c = n(); GLES20.glViewport(a, b, c, n()); break;
                case 32: GLES20.glClear(n()); break;
                case 33: { float x = f(), y = f(), z = f(); GLES20.glClearColor(x, y, z, f()); break; }
                case 34: { float x = f(); GLES20.glPolygonOffset(x, f()); break; }
                case 35: a = n(); GLES20.glPixelStorei(a, n()); break;
                case 36: a = n(); b = n(); c = n(); d = n(); GLES30.glTexStorage2D(a, b, c, d, n()); break;
                case 37: a = n(); b = n(); c = n(); d = n(); k = n(); GLES30.glTexStorage3D(a, b, c, d, k, n()); break;
                case 38: a = n(); b = n(); GLES20.glTexParameteri(a, b, n()); break;
                case 39: a = n(); b = n(); GLES20.glTexParameterf(a, b, f()); break;
                case 40: GLES20.glGenerateMipmap(n()); break;
                case 41: { a = n(); b = n(); c = n(); d = n(); int h = n(), fm = n(), ty = n(), o = n(); GLES20.glTexImage2D(a, b, c, d, h, 0, fm, ty, at(o, n())); blob.clear(); break; }
                case 42: { a = n(); b = n(); int x = n(), y = n(), z = n(), w = n(), h = n(), dp = n(), fm = n(), ty = n(), o = n(); GLES30.glTexSubImage3D(a, b, x, y, z, w, h, dp, fm, ty, at(o, n())); blob.clear(); break; }
                case 43: a = n(); b = n(); c = n(); d = obj(); GLES20.glFramebufferTexture2D(a, b, c, d, n()); break;
                case 44: a = n(); b = n(); c = obj(); d = n(); GLES30.glFramebufferTextureLayer(a, b, c, d, n()); break;
                case 45: a = n(); b = n(); c = n(); GLES20.glFramebufferRenderbuffer(a, b, c, obj()); break;
                case 46: a = n(); b = n(); c = n(); GLES20.glRenderbufferStorage(a, b, c, n()); break;
                case 47: a = n(); b = n(); c = n(); d = n(); GLES30.glRenderbufferStorageMultisample(a, b, c, d, n()); break;
                case 48: { a = n(); b = n(); c = n(); d = n(); int e = n(), g = n(), h = n(), j = n(), mk = n(); GLES30.glBlitFramebuffer(a, b, c, d, e, g, h, j, mk, n()); break; }
                case 49: one[0] = n(); GLES30.glDrawBuffers(1, one, 0); break;
                case 50: GLES30.glReadBuffer(n()); break;
                case 51: a = n(); b = n(); c = n(); d = n(); GLES20.glBufferData(a, c, at(b, c), d); blob.clear(); break;
                case 52: GLES20.glEnableVertexAttribArray(n()); break;
                case 53: { a = n(); b = n(); c = n(); boolean nm = n() != 0; d = n(); GLES20.glVertexAttribPointer(a, b, c, nm, d, n()); break; }
                case 54: a = n(); b = n(); c = n(); GLES20.glDrawElements(a, b, c, n()); break;
                case 55: a = n(); b = n(); GLES20.glDrawArrays(a, b, n()); break;
                case 56: a = n(); b = n(); c = n(); GLES30.glDrawArraysInstanced(a, b, c, n()); break;
                case 57: a = locs[n()]; GLES20.glUniform1i(a, n()); break;
                case 58: a = locs[n()]; GLES20.glUniform1f(a, f()); break;
                case 59: { a = locs[n()]; float x = f(); GLES20.glUniform2f(a, x, f()); break; }
                case 60: { a = locs[n()]; float x = f(), y = f(); GLES20.glUniform3f(a, x, y, f()); break; }
                case 61: { a = locs[n()]; float x = f(), y = f(), z = f(); GLES20.glUniform4f(a, x, y, z, f()); break; }
                case 62: a = locs[n()]; b = n(); fl.position(i); GLES20.glUniform3fv(a, b, fl); i += b * 3; break;
                case 63: a = locs[n()]; b = n(); fl.position(i); GLES20.glUniform4fv(a, b, fl); i += b * 4; break;
                case 64: a = locs[n()]; b = n(); fl.position(i); GLES20.glUniformMatrix4fv(a, b, false, fl); i += b * 16; break;
                default: throw new IllegalStateException("graphics command " + op + " at " + i);
            }
        }
    }

    /** questions that need an answer: only used while loading */
    int ask(int k, int a, int b, String s) {
        if (!trace) return ask0(k, a, b, s);
        long t = System.nanoTime(); int r = ask0(k, a, b, s); t = System.nanoTime() - t; if (t > 400000000L) android.util.Log.i(Host.TAG, "slow question " + k + " " + t / 1000000 + " ms"); return r;
    }
    private int ask0(int k, int a, int b, String s) {
        switch (k) {
            case 1: GLES20.glShaderSource(tex[a], s); return 0;
            case 2: GLES20.glGetProgramiv(tex[a], b, one, 0); return one[0];
            case 6: { int l = GLES20.glGetUniformLocation(tex[a], s); if (l < 0) return -1; if (nLoc == locs.length) locs = Arrays.copyOf(locs, nLoc * 2); locs[nLoc] = l; return nLoc++; }
            case 7: GLES20.glGetIntegerv(a, one, 0); return one[0];
            case 8: { String e = GLES20.glGetString(GLES20.GL_EXTENSIONS); return e != null && e.contains(s) ? 1 : 0; }
            case 9: blob.clear(); GLES20.glReadPixels(0, 0, a, b, GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, blob); return 0;
            default: throw new IllegalStateException("question " + k);
        }
    }
    String text(int k, int a, int b) {
        String s = k == 3 ? GLES20.glGetShaderInfoLog(tex[a]) : k == 4 ? GLES20.glGetProgramInfoLog(tex[a]) : GLES20.glGetActiveUniform(tex[a], b, new int[1], 0, new int[1], 0);
        return s == null ? "" : s;
    }
}
