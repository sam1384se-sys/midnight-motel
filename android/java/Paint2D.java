package ir.samanasekhi.midnightmotel;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Rect;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.util.SparseArray;
import java.util.LinkedHashMap;
import java.util.Map;

/** Plays the drawing list of the game (see class Ctx in 00_host.js) on an Android canvas. One object per thread. */
final class Paint2D {
    static final class Frame { int[] a; int n; String[] s; }
    static Typeface[] FACE;
    static final SparseArray<Bitmap> IMG = new SparseArray<Bitmap>();

    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), line = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final TextPaint one = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
    private final RectF r = new RectF();
    private final Path path = new Path(), tmp = new Path();
    private final Matrix[] st = new Matrix[24];
    private int sp;
    private final Matrix pm = new Matrix(), inv = new Matrix();
    private final SparseArray<Path> icons = new SparseArray<Path>();
    private final LinkedHashMap<String, StaticLayout> cache = new LinkedHashMap<String, StaticLayout>(64, .75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, StaticLayout> e) { return size() > 160; }
    };

    Paint2D(Context c) {
        synchronized (Paint2D.class) {
            if (FACE == null) FACE = new Typeface[] { Typeface.createFromAsset(c.getAssets(), "regular.ttf"), Typeface.createFromAsset(c.getAssets(), "bold.ttf"), Typeface.createFromAsset(c.getAssets(), "black.ttf"), Typeface.create(Typeface.MONOSPACE, Typeface.BOLD) };
        }
        line.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < st.length; i++) st[i] = new Matrix();
    }

    /* ---- text blocks ---- */
    StaticLayout layout(String s, int font, float size, float width, int al) {
        String k = font + "|" + size + "|" + width + "|" + al + "|" + s;
        StaticLayout l = cache.get(k);
        if (l == null) {
            TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
            p.setTypeface(FACE[font]);
            p.setTextSize(size);
            int w = width > 0 ? (int) Math.ceil(width) : 16000;
            boolean rtl = TextDirectionHeuristics.FIRSTSTRONG_LTR.isRtl(s, 0, s.length());
            Layout.Alignment a = al == 1 ? Layout.Alignment.ALIGN_CENTER : al == 2 && rtl || al == 3 && !rtl ? Layout.Alignment.ALIGN_OPPOSITE : Layout.Alignment.ALIGN_NORMAL;
            l = new StaticLayout(s, p, w, a, 1, 0, false);
            cache.put(k, l);
        }
        return l;
    }
    /** width and height of a text; the size is given in the same unit as the answer */
    float[] measure(String s, int font, float size, float width) {
        final float k = 4; /* measured four times larger, so rounding to whole pixels does not matter */
        StaticLayout l = layout(s, font, size * k, width * k, 0);
        float m = 0;
        for (int i = 0; i < l.getLineCount(); i++) m = Math.max(m, l.getLineWidth(i));
        return new float[] { m / k, l.getHeight() / k };
    }

    /* ---- drawing list ---- */
    private int[] a;
    private int i;
    private float f() { return Float.intBitsToFloat(a[i++]); }
    private void style(Paint p) {
        int k = a[i++];
        p.setShader(null);
        if (k == 0) { p.setColor(a[i++]); return; }
        int n = a[i++];
        float x0 = f(), y0 = f(), x1 = f(), y1 = f();
        int[] c = new int[Math.max(2, n)];
        float[] t = new float[c.length];
        for (int j = 0; j < n; j++) { t[j] = f(); c[j] = a[i++]; }
        if (n == 1) { t[1] = 1; c[1] = c[0]; }
        p.setColor(0xff000000);
        p.setShader(k == 1 ? new LinearGradient(x0, y0, x1, y1, c, t, Shader.TileMode.CLAMP) : new RadialGradient(x0, y0, Math.max(x1, .0001f), c, t, Shader.TileMode.CLAMP));
    }
    /** the path keeps its place when the canvas is moved or scaled between its points, as on the web */
    private void sync() {
        Matrix m = st[sp];
        if (m.equals(pm)) return;
        if (!path.isEmpty() && m.invert(inv)) { inv.preConcat(pm); path.transform(inv); }
        pm.set(m);
    }

    void play(Canvas c, Frame fr) {
        a = fr.a; i = 0; sp = 0; st[0].reset(); path.rewind(); pm.reset();
        final int n = fr.n, base = c.getSaveCount();
        while (i < n) {
            int op = a[i++];
            switch (op) {
                case 1: c.save(); if (sp + 1 < st.length) { st[sp + 1].set(st[sp]); sp++; } break;
                case 2: if (sp > 0) { c.restore(); sp--; } break;
                case 3: { float x = f(), y = f(); c.translate(x, y); st[sp].preTranslate(x, y); break; }
                case 4: { float x = f(), y = f(); c.scale(x, y); st[sp].preScale(x, y); break; }
                case 5: { float d = (float) Math.toDegrees(f()); c.rotate(d); st[sp].preRotate(d); break; }
                case 6: path.rewind(); pm.set(st[sp]); break;
                case 7: { sync(); float x = f(), y = f(); path.moveTo(x, y); break; }
                case 8: { sync(); float x = f(), y = f(); if (path.isEmpty()) path.moveTo(x, y); else path.lineTo(x, y); break; }
                case 9: { sync(); float x = f(), y = f(), z = f(), w = f(); path.quadTo(x, y, z, w); break; }
                case 10: { sync(); float x = f(), y = f(), z = f(), w = f(), u = f(), v = f(); path.cubicTo(x, y, z, w, u, v); break; }
                case 11: path.close(); break;
                case 12: {
                    sync(); float x = f(), y = f(), rx = Math.abs(f()), ry = Math.abs(f()), rot = (float) Math.toDegrees(f()), s = (float) Math.toDegrees(f()), w = (float) Math.toDegrees(f());
                    r.set(x - rx, y - ry, x + rx, y + ry); Path q = path; if (rot != 0) { tmp.rewind(); q = tmp; }
                    if (Math.abs(w) > 359.9f) { q.arcTo(r, s, w / 2); q.arcTo(r, s + w / 2, w / 2); } else q.arcTo(r, s, w);
                    if (rot != 0) { inv.setRotate(rot, x, y); tmp.transform(inv); path.addPath(tmp); }
                    break;
                }
                case 13: { sync(); float x = f(), y = f(), w = f(), h = f(); path.addRect(x, y, x + w, y + h, Path.Direction.CW); break; }
                case 14: sync(); style(fill); c.drawPath(path, fill); break;
                case 15: { sync(); line.setStrokeWidth(f()); boolean o = f() > 0; line.setStrokeCap(o ? Paint.Cap.ROUND : Paint.Cap.BUTT); line.setStrokeJoin(Paint.Join.MITER); style(line); c.drawPath(path, line); break; }
                case 16: sync(); c.clipPath(path); break;
                case 17: { float x = f(), y = f(), w = f(), h = f(); style(fill); c.drawRect(x, y, x + w, y + h, fill); break; }
                case 18: { float x = f(), y = f(), w = f(), h = f(); line.setStrokeWidth(f()); line.setStrokeCap(Paint.Cap.BUTT); line.setStrokeJoin(Paint.Join.MITER); style(line); c.drawRect(x, y, x + w, y + h, line); break; }
                case 19: {
                    float x = f(), y = f(), z = f(); int face = (int) f(), al = (int) f(), mid = (int) f(); float mw = f(); String s = fr.s[(int) f()];
                    one.setTypeface(FACE[face]); one.setTextSize(z); one.setTextScaleX(1); one.setTextAlign(al == 1 ? Paint.Align.CENTER : al == 2 ? Paint.Align.RIGHT : Paint.Align.LEFT); style(one);
                    if (mw > 0) { float w = one.measureText(s); if (w > mw) one.setTextScaleX(mw / w); }
                    if (mid == 1) y -= (one.ascent() + one.descent()) / 2;
                    c.drawText(s, x, y, one); break;
                }
                case 20: { Bitmap b = IMG.get((int) f()); float sx = f(), sy = f(), sw = f(), sh = f(), x = f(), y = f(), w = f(), h = f(); if (b != null) { fill.setShader(null); fill.setColor(0xff000000); r.set(x, y, x + w, y + h); c.drawBitmap(b, new Rect((int) sx, (int) sy, (int) (sx + sw), (int) (sy + sh)), r, fill); } break; }
                case 21: { float x = f(), y = f(), w = f(), h = f(), q = f(), lw = f(); r.set(x, y, x + w, y + h); Paint p = lw > 0 ? line : fill; if (lw > 0) line.setStrokeWidth(lw); style(p); if (q > 0) c.drawRoundRect(r, q, q, p); else c.drawRect(r, p); break; }
                case 22: {
                    float x = f(), y = f(), w = f(), z = f(); int face = (int) f(), al = (int) f(); float glow = f(); String s = fr.s[(int) f()]; int gc = a[i++], col = a[i++];
                    if (s.length() == 0) break;
                    /* laid out in real pixels so letters stay sharp, then drawn back at that scale */
                    float k = scale(st[sp]); StaticLayout l = layout(s, face, z * k, w * k, al); TextPaint p = l.getPaint(); p.setColor(col);
                    if (glow > 0) p.setShadowLayer(glow * k * .6f, 0, k, gc); else p.clearShadowLayer();
                    c.save(); c.translate(x, y); c.scale(1 / k, 1 / k); l.draw(c); c.restore(); break;
                }
                case 23: {
                    float x = f(), y = f(), z = f(), lw = f(); int id = (int) f(); String s = fr.s[(int) f()]; int col = a[i++];
                    Path p = icons.get(id); if (p == null) icons.put(id, p = Svg.path(s));
                    line.setShader(null); line.setColor(col); line.setStrokeWidth(lw); line.setStrokeCap(Paint.Cap.ROUND); line.setStrokeJoin(Paint.Join.ROUND);
                    c.save(); c.translate(x, y); c.scale(z, z); c.drawPath(p, line); c.restore(); break;
                }
                case 24: { float x = f(), y = f(), q = f(), lw = f(), part = f(); line.setShader(null); line.setColor(a[i++]); line.setStrokeWidth(lw); line.setStrokeCap(Paint.Cap.BUTT); r.set(x - q, y - q, x + q, y + q); if (part >= .999f) c.drawOval(r, line); else if (part > 0) c.drawArc(r, -90, part * 360, false, line); break; }
                default: throw new IllegalStateException("drawing command " + op + " at " + i);
            }
        }
        c.restoreToCount(base);
    }
    private final float[] mv = new float[9];
    private float scale(Matrix m) { m.getValues(mv); return Math.max(.1f, (float) Math.hypot(mv[Matrix.MSCALE_X], mv[Matrix.MSKEW_Y])); }

    /** the small part of SVG path syntax that the icons use */
    static final class Svg {
        final String s; int i; Svg(String s) { this.s = s; }
        boolean more() { while (i < s.length() && (s.charAt(i) == ' ' || s.charAt(i) == ',')) i++; if (i >= s.length()) return false; char c = s.charAt(i); return c == '-' || c == '.' || c >= '0' && c <= '9'; }
        float n() { more(); int b = i; boolean dot = false; if (s.charAt(i) == '-') i++; while (i < s.length()) { char c = s.charAt(i); if (c == '.' && !dot) dot = true; else if (c < '0' || c > '9') break; i++; } return Float.parseFloat(s.substring(b, i)); }
        int flag() { more(); return s.charAt(i++) - '0'; }
        static Path path(String d) {
            Path p = new Path(); Svg v = new Svg(d); float x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0; char k = ' ';
            while (true) {
                if (!v.more()) { if (v.i >= d.length()) break; k = d.charAt(v.i++); if (k == 'z' || k == 'Z') { p.close(); x = sx; y = sy; continue; } }
                boolean rel = k >= 'a'; float ox = rel ? x : 0, oy = rel ? y : 0;
                switch (Character.toLowerCase(k)) {
                    case 'm': x = ox + v.n(); y = oy + v.n(); p.moveTo(x, y); sx = x; sy = y; k = rel ? 'l' : 'L'; break;
                    case 'l': x = ox + v.n(); y = oy + v.n(); p.lineTo(x, y); break;
                    case 'h': x = ox + v.n(); p.lineTo(x, y); break;
                    case 'v': y = oy + v.n(); p.lineTo(x, y); break;
                    case 'c': { float a = ox + v.n(), b = oy + v.n(); cx = ox + v.n(); cy = oy + v.n(); x = ox + v.n(); y = oy + v.n(); p.cubicTo(a, b, cx, cy, x, y); break; }
                    case 's': { float a = 2 * x - cx, b = 2 * y - cy; cx = ox + v.n(); cy = oy + v.n(); x = ox + v.n(); y = oy + v.n(); p.cubicTo(a, b, cx, cy, x, y); break; }
                    case 'a': { float rx = v.n(), ry = v.n(); v.n(); int big = v.flag(), sw = v.flag(); float nx = ox + v.n(), ny = oy + v.n(); arc(p, x, y, rx, ry, big != 0, sw != 0, nx, ny); x = nx; y = ny; break; }
                    default: throw new IllegalArgumentException("icon path " + k);
                }
            }
            return p;
        }
        static void arc(Path p, float x0, float y0, float rx, float ry, boolean big, boolean sweep, float x, float y) {
            double dx = (x0 - x) / 2.0, dy = (y0 - y) / 2.0, l = dx * dx / (rx * rx) + dy * dy / (ry * ry);
            if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
            double q = Math.max(0, ((double) rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx)), k = (big == sweep ? -1 : 1) * Math.sqrt(q), ux = k * rx * dy / ry, uy = -k * ry * dx / rx, cx = ux + (x0 + x) / 2.0, cy = uy + (y0 + y) / 2.0;
            double a0 = Math.atan2((dy - uy) / ry, (dx - ux) / rx), a1 = Math.atan2((-dy - uy) / ry, (-dx - ux) / rx), d = a1 - a0;
            if (sweep && d < 0) d += 2 * Math.PI; else if (!sweep && d > 0) d -= 2 * Math.PI;
            p.arcTo(new RectF((float) (cx - rx), (float) (cy - ry), (float) (cx + rx), (float) (cy + ry)), (float) Math.toDegrees(a0), (float) Math.toDegrees(d));
        }
    }
}
