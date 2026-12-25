package ir.samanasekhi.midnightmotel;

import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.security.SecureRandom;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** A small WebSocket client for playing with a friend. */
final class Sock extends Thread {
    private final Host host; private final int id; private final String url;
    private volatile Socket s; private volatile boolean closed;
    private final LinkedBlockingQueue<byte[]> out = new LinkedBlockingQueue<byte[]>();
    private final AtomicInteger bytes = new AtomicInteger();
    private final SecureRandom rnd = new SecureRandom();
    Sock(Host h, int id, String url) { super("socket"); host = h; this.id = id; this.url = url; setDaemon(true); }
    int waiting() { return bytes.get(); }

    void send(int op, byte[] d) {
        if (closed) return;
        int n = d.length, h = n < 126 ? 6 : n < 65536 ? 8 : 14; byte[] f = new byte[h + n], k = new byte[4]; rnd.nextBytes(k);
        f[0] = (byte) (0x80 | op);
        if (n < 126) f[1] = (byte) (0x80 | n); else if (n < 65536) { f[1] = (byte) 0xfe; f[2] = (byte) (n >> 8); f[3] = (byte) n; } else { f[1] = (byte) 0xff; for (int i = 0; i < 4; i++) f[6 + i] = (byte) (n >> 24 - 8 * i); }
        System.arraycopy(k, 0, f, h - 4, 4); for (int i = 0; i < n; i++) f[h + i] = (byte) (d[i] ^ k[i & 3]);
        bytes.addAndGet(f.length); out.add(f);
    }
    void close() { if (closed) return; send(8, new byte[] { 3, (byte) 0xe8 }); closed = true; out.add(new byte[0]); }

    @Override public void run() {
        try { talk(); } catch (Exception e) { if (!closed) android.util.Log.w(Host.TAG, "socket: " + e); }
        boolean own = closed; closed = true; out.add(new byte[0]);
        Socket x = s; if (x != null && !own) try { x.close(); } catch (IOException e) { /* gone */ }
        if (!own) host.event("J_onws", id, 4, "", 0);
    }
    private void talk() throws Exception {
        URI u = new URI(url); boolean tls = "wss".equals(u.getScheme()); String h = u.getHost(); int port = u.getPort() > 0 ? u.getPort() : tls ? 443 : 80; if (h == null) throw new IOException("address");
        Socket t = new Socket(); s = t; t.setTcpNoDelay(true); t.connect(new InetSocketAddress(h, port), 8000);
        if (tls) { SSLSocket c = (SSLSocket) ((SSLSocketFactory) SSLSocketFactory.getDefault()).createSocket(t, h, port, true); s = c; c.setSoTimeout(8000); c.startHandshake(); if (!HttpsURLConnection.getDefaultHostnameVerifier().verify(h, c.getSession())) throw new IOException("certificate is for another address"); c.setSoTimeout(0); t = c; }
        byte[] k = new byte[16]; rnd.nextBytes(k); String key = android.util.Base64.encodeToString(k, android.util.Base64.NO_WRAP);
        final OutputStream o = t.getOutputStream(); String p = u.getRawPath() + (u.getRawQuery() == null ? "" : "?" + u.getRawQuery());
        o.write(("GET " + p + " HTTP/1.1\r\nHost: " + h + (u.getPort() > 0 ? ":" + port : "") + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + key + "\r\nSec-WebSocket-Version: 13\r\n\r\n").getBytes("UTF-8")); o.flush();
        DataInputStream in = new DataInputStream(new BufferedInputStream(t.getInputStream(), 8192)); String first = line(in); if (first.indexOf(" 101") < 0) throw new IOException("server said " + first); while (line(in).length() > 0) { /* headers */ }
        Thread w = new Thread("socket-out") { public void run() { try { while (true) { byte[] b = out.take(); if (b.length == 0) { s.close(); return; } o.write(b); o.flush(); bytes.addAndGet(-b.length); } } catch (Exception e) { try { s.close(); } catch (IOException x) { /* gone */ } } } }; w.setDaemon(true); w.start();
        if (closed) return; host.event("J_onws", id, 1, "", 0);
        byte[] part = null; int kind = 0;
        while (true) {
            int a = in.readUnsignedByte(), b = in.readUnsignedByte(), op = a & 15; long n = b & 127; if (n == 126) n = in.readUnsignedShort(); else if (n == 127) n = in.readLong(); if (n < 0 || n > 1 << 20) throw new IOException("message too large");
            byte[] mask = null; if ((b & 128) != 0) { mask = new byte[4]; in.readFully(mask); } byte[] d = new byte[(int) n]; in.readFully(d); if (mask != null) for (int i = 0; i < d.length; i++) d[i] ^= mask[i & 3];
            if (op == 8) return; if (op == 9) { send(10, d); continue; } if (op == 10) continue;
            if (op != 0) { kind = op; part = d; } else if (part != null) { byte[] j = new byte[part.length + d.length]; System.arraycopy(part, 0, j, 0, part.length); System.arraycopy(d, 0, j, part.length, d.length); part = j; if (j.length > 1 << 20) throw new IOException("message too large"); }
            if ((a & 128) != 0 && part != null && !closed) { if (kind == 1) host.event("J_onws", id, 2, new String(part, "UTF-8"), 0); else if (Adpcm.ours(part)) host.m.talk.take(part); else host.event("bytes", id, part); part = null; }
        }
    }
    private static String line(DataInputStream in) throws IOException { StringBuilder s = new StringBuilder(); int c; while ((c = in.read()) != '\n') { if (c < 0 || s.length() > 8000) throw new IOException("no answer"); if (c != '\r') s.append((char) c); } return s.toString(); }
}
