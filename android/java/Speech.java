package ir.samanasekhi.midnightmotel;

/** Microphone samples of any rate in, 40 ms blocks of 12 kHz speech out; silence is left out. Plain Java, so it can be tested on a computer. */
abstract class Speech {
    private final double ratio; private final float[] buf = new float[Adpcm.N]; private int n, hang; private double pos; private float pv, nf = .004f, hx, hy; private float[] pre; private boolean me;
    private final float ha; private final float[][] lp = new float[2][4]; private final float b0, a1, a2;
    Speech(int rate) { ratio = rate / (double) Adpcm.RATE; ha = (float) (1 / (1 + 2 * Math.PI * 110 / rate)); double w = 2 * Math.PI * Math.min(5000, rate * .4) / rate, al = Math.sin(w) / 1.414, c = Math.cos(w), a0 = 1 + al; b0 = (float) ((1 - c) / 2 / a0); a1 = (float) (-2 * c / a0); a2 = (float) ((1 - al) / a0); }
    abstract void out(float[] a);
    abstract void talking(boolean y);
    void feed(short[] s, int len) {
        for (int i = 0; i < len; i++) {
            float x = s[i] / 32768f; hy = ha * (hy + x - hx); hx = x; x = hy; for (float[] z : lp) { float y = b0 * x + 2 * b0 * z[0] + b0 * z[1] - a1 * z[2] - a2 * z[3]; z[1] = z[0]; z[0] = x; z[3] = z[2]; z[2] = y; x = y; }
            while (pos < 1) { buf[n++] = pv + (x - pv) * (float) pos; pos += ratio; if (n == buf.length) { n = 0; block(); } } pos -= 1; pv = x;
        }
    }
    private void block() {
        float e = 0; for (float v : buf) e += v * v; e = (float) Math.sqrt(e / buf.length); nf += (e - nf) * (e < nf ? .2f : .004f); if (e > Math.max(.007f, nf * 2.6f)) hang = 13; else if (hang > 0) hang--; boolean on = hang > 0;
        if (on) { if (!me && pre != null) out(pre); out(buf); } else pre = buf.clone(); if (me != on) talking(on); me = on;
    }
}
