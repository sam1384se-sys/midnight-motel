package ir.samanasekhi.midnightmotel;

import android.content.Context;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;
import org.json.JSONObject;
import org.webrtc.*;

/** The direct line to the friend (WebRTC data channel, no audio or video tracks). The game script drives it like in a browser; everything here runs on one quiet thread, so a slow phone never drops a frame for it. */
final class Rtc {
    private static final ExecutorService DO = Executors.newSingleThreadExecutor(new ThreadFactory() { public Thread newThread(Runnable r) { Thread t = new Thread(r, "direct"); t.setDaemon(true); return t; } });
    private static PeerConnectionFactory factory; private static volatile int able = -1;
    private final Host host; private final int id; private PeerConnection pc; private volatile DataChannel dc; private volatile long seen; private volatile boolean closed; private final java.util.concurrent.atomic.AtomicInteger waiting = new java.util.concurrent.atomic.AtomicInteger();

    /** can this phone do it at all? (the library is missing on rare processors) */
    static boolean able() { if (able < 0) try { System.loadLibrary("jingle_peerconnection_so"); able = 1; } catch (Throwable e) { able = 0; android.util.Log.w(Host.TAG, "no direct line: " + e); } return able == 1; }
    Rtc(Host h, int i, final String urls) { host = h; id = i; run(new Job() { void go() { open(urls); } }); }
    boolean live() { DataChannel c = dc; return !closed && c != null && System.nanoTime() - seen < 1500000000L && waiting.get() < 6; }
    int waiting() { return waiting.get() * 200; }

    private abstract class Job implements Runnable { abstract void go() throws Exception; public void run() { if (closed) return; try { go(); } catch (Throwable e) { android.util.Log.w(Host.TAG, "direct: " + e); tell("state", 0, 0, "failed"); } } }
    private void run(Job j) { DO.execute(j); }
    private void tell(String k, int req, int ok, String s) { if (!closed) host.event("J_onrtc", id, k, req, ok, s == null ? "" : s); }

    private void open(String urls) {
        if (factory == null) {
            Context c = host.m.getApplicationContext();
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(c).setNativeLibraryLoader(new NativeLibraryLoader() { public boolean load(String n) { return able(); } }).createInitializationOptions());
            PeerConnectionFactory.Options o = new PeerConnectionFactory.Options(); o.disableNetworkMonitor = true; /* look at the network cards themselves: works with a VPN and on odd phones too */
            factory = PeerConnectionFactory.builder().setOptions(o).createPeerConnectionFactory();
        }
        List<PeerConnection.IceServer> ice = new ArrayList<PeerConnection.IceServer>(); for (String u : urls.split(",")) if (u.length() > 0) ice.add(PeerConnection.IceServer.builder(u).createIceServer());
        PeerConnection.RTCConfiguration r = new PeerConnection.RTCConfiguration(ice); r.sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN; r.continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY; r.tcpCandidatePolicy = PeerConnection.TcpCandidatePolicy.DISABLED;
        pc = factory.createPeerConnection(r, new Look()); if (pc == null) throw new IllegalStateException("no connection object");
    }
    private void channel(final DataChannel c) {
        dc = c; c.registerObserver(new DataChannel.Observer() {
            public void onBufferedAmountChange(long n) { }
            public void onStateChange() { if (dc == c) tell("chan", 0, 0, c.state() == DataChannel.State.OPEN ? "open" : c.state() == DataChannel.State.CONNECTING ? "connecting" : "closed"); }
            public void onMessage(DataChannel.Buffer b) {
                if (dc != c || closed) return; byte[] d = new byte[b.data.remaining()]; b.data.get(d); seen = System.nanoTime();
                if (!b.binary) tell("text", 0, 0, new String(d, java.nio.charset.Charset.forName("UTF-8"))); else if (Adpcm.ours(d)) host.m.talk.take(d); else if (d.length < 60000) host.event("rtcbytes", id, d);
            }
        });
    }
    /** one request of the script; every one is answered with the same number */
    void ask(final int req, final String k, final String v) {
        run(new Job() { void go() throws Exception {
            if (pc == null) throw new IllegalStateException("closed"); Say s = new Say(req);
            if (k.equals("chan")) { DataChannel.Init o = new DataChannel.Init(); o.ordered = false; o.maxRetransmits = 0; channel(pc.createDataChannel(v, o)); }
            else if (k.equals("offer")) pc.createOffer(s, new MediaConstraints()); else if (k.equals("answer")) pc.createAnswer(s, new MediaConstraints());
            else if (k.equals("ice")) { JSONObject c = new JSONObject(v); pc.addIceCandidate(new IceCandidate(c.optString("sdpMid", "0"), c.optInt("sdpMLineIndex", 0), c.optString("candidate"))); tell("done", req, 1, ""); }
            else { int c = v.indexOf(' '); SessionDescription d = new SessionDescription(SessionDescription.Type.fromCanonicalForm(v.substring(0, c)), v.substring(c + 1)); if (k.equals("local")) pc.setLocalDescription(s, d); else pc.setRemoteDescription(s, d); }
        } });
    }
    void send(final byte[] d, final boolean bin) { final DataChannel c = dc; if (c == null || closed) return; waiting.incrementAndGet(); DO.execute(new Runnable() { public void run() { waiting.decrementAndGet(); if (!closed && dc == c) try { c.send(new DataChannel.Buffer(ByteBuffer.wrap(d), bin)); } catch (RuntimeException e) { /* just closed */ } } }); }
    void close() { if (closed) return; closed = true; DO.execute(new Runnable() { public void run() { DataChannel c = dc; dc = null; PeerConnection p = pc; pc = null; try { if (c != null) { c.unregisterObserver(); c.close(); } if (p != null) { p.close(); p.dispose(); } if (c != null) c.dispose(); } catch (RuntimeException e) { /* gone already */ } } }); }

    private final class Say implements SdpObserver {
        private final int req; Say(int r) { req = r; }
        public void onCreateSuccess(SessionDescription d) { tell("done", req, 1, d.type.canonicalForm() + " " + d.description); } public void onSetSuccess() { tell("done", req, 1, ""); }
        public void onCreateFailure(String e) { tell("done", req, 0, e); } public void onSetFailure(String e) { tell("done", req, 0, e); }
    }
    private final class Look implements PeerConnection.Observer {
        public void onIceCandidate(IceCandidate c) { try { tell("ice", 0, 0, new JSONObject().put("candidate", c.sdp).put("sdpMid", c.sdpMid).put("sdpMLineIndex", c.sdpMLineIndex).toString()); } catch (org.json.JSONException e) { /* cannot happen */ } }
        public void onConnectionChange(PeerConnection.PeerConnectionState s) { tell("state", 0, 0, s.name().toLowerCase(java.util.Locale.US)); }
        public void onDataChannel(final DataChannel c) { tell("chan", 0, 0, "new"); channel(c); if (c.state() == DataChannel.State.OPEN) tell("chan", 0, 0, "open"); }
        public void onSignalingChange(PeerConnection.SignalingState s) { } public void onIceConnectionChange(PeerConnection.IceConnectionState s) { } public void onStandardizedIceConnectionChange(PeerConnection.IceConnectionState s) { } public void onIceConnectionReceivingChange(boolean b) { } public void onIceGatheringChange(PeerConnection.IceGatheringState s) { }
        public void onIceCandidateError(IceCandidateErrorEvent e) { } public void onIceCandidatesRemoved(IceCandidate[] c) { } public void onSelectedCandidatePairChanged(CandidatePairChangeEvent e) { } public void onAddStream(MediaStream s) { } public void onRemoveStream(MediaStream s) { } public void onRenegotiationNeeded() { }
        public void onAddTrack(RtpReceiver r, MediaStream[] s) { } public void onRemoveTrack(RtpReceiver r) { } public void onTrack(RtpTransceiver t) { }
    }
}
