package ir.samanasekhi.midnightmotel;

/** Speech packets, byte for byte the same as in src/52_voice.js: 40 ms of 12 kHz sound, 4 bits a sample, each packet readable alone. */
final class Adpcm {
    static final int RATE = 12000, N = 480, SIZE = 5 + N / 2, KIND = 0x10;
    private static final int[] S = new int[89], I = { -1, -1, -1, -1, 2, 4, 6, 8 };
    static { S[0] = 7; for (int i = 1; i < 89; i++) S[i] = Math.min(32767, S[i - 1] + Math.max(1, (S[i - 1] + 5) / 10)); }
    private int p, i;
    private int step(int c) { int s = S[i], d = s >> 3; if ((c & 4) != 0) d += s; if ((c & 2) != 0) d += s >> 1; if ((c & 1) != 0) d += s >> 2; p = Math.max(-32768, Math.min(32767, (c & 8) != 0 ? p - d : p + d)); i = Math.max(0, Math.min(88, i + I[c & 7])); return p; }
    byte[] pack(float[] a, int seq) {
        byte[] b = new byte[SIZE]; b[0] = KIND; b[1] = (byte) seq; b[2] = (byte) p; b[3] = (byte) (p >> 8); b[4] = (byte) i;
        for (int k = 0; k < N; k++) { int v = Math.max(-32768, Math.min(32767, (int) (a[k] * 32767))), s = S[i], d = v - p, c = 0; if (d < 0) { c = 8; d = -d; } if (d >= s) { c |= 4; d -= s; } s >>= 1; if (d >= s) { c |= 2; d -= s; } s >>= 1; if (d >= s) c |= 1; step(c); b[5 + (k >> 1)] |= (byte) ((k & 1) != 0 ? c << 4 : c); }
        return b;
    }
    static boolean ours(byte[] b) { return b.length == SIZE && b[0] == KIND; }
    static void unpack(byte[] b, float[] o) { Adpcm s = new Adpcm(); s.p = (short) (b[2] & 255 | b[3] << 8); s.i = Math.min(88, b[4] & 255); for (int k = 0; k < N; k++) { int v = b[5 + (k >> 1)] & 255; o[k] = s.step((k & 1) != 0 ? v >> 4 : v & 15) / 32768f; } }
}
