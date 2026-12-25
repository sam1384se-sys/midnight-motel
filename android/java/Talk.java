package ir.samanasekhi.midnightmotel;

import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.audiofx.AcousticEchoCanceler;
import android.media.audiofx.AutomaticGainControl;
import android.media.audiofx.NoiseSuppressor;

/** Voice chat: the microphone of this phone to the friend, and the friend's voice to the mixer. The microphone runs only between start() and quit(). */
final class Talk {
    private final Host host; private final Mixer mixer; volatile Sock line; volatile Rtc direct; private Mic mic; private volatile long heard; private int last = -1; private final float[] in = new float[Adpcm.N];
    volatile boolean speaking;
    Talk(Host h, Mixer m) { host = h; mixer = m; }
    boolean hearing() { return System.nanoTime() - heard < 260000000L && heard != 0; }

    /** from the network thread */
    void take(byte[] b) { if (!Adpcm.ours(b)) return; heard = System.nanoTime(); int q = b[1] & 255; Adpcm.unpack(b, in); mixer.voice(in, q != (last + 1 & 255)); last = q; }
    synchronized void start() { if (mic != null) return; mic = new Mic(); mic.start(); }
    synchronized void stop() { if (mic != null) mic.on = false; mic = null; speaking = false; }

    private final class Mic extends Thread {
        volatile boolean on = true; private final Adpcm code = new Adpcm(); private int seq;
        Mic() { super("microphone"); setDaemon(true); }
        private AudioRecord open(int src, int rate) {
            int min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT); if (min <= 0) return null;
            AudioRecord r = null; try { r = new AudioRecord(src, rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min * 2, rate / 5 * 2)); if (r.getState() == AudioRecord.STATE_INITIALIZED) return r; } catch (RuntimeException e) { /* this phone does not have that one */ } if (r != null) r.release(); return null;
        }
        @Override public void run() {
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO); AudioRecord r = null; int rate = 0; AcousticEchoCanceler ec = null; NoiseSuppressor ns = null; AutomaticGainControl gc = null; boolean told = false;
            try {
                for (int src : new int[] { MediaRecorder.AudioSource.VOICE_COMMUNICATION, MediaRecorder.AudioSource.MIC }) for (int k : new int[] { 48000, 44100, 16000 }) if (r == null) { r = open(src, k); rate = k; }
                if (r == null) { if (on) host.event("J_onmic", 0); return; }
                int id = r.getAudioSessionId(); try { if (AcousticEchoCanceler.isAvailable() && (ec = AcousticEchoCanceler.create(id)) != null) ec.setEnabled(true); if (NoiseSuppressor.isAvailable() && (ns = NoiseSuppressor.create(id)) != null) ns.setEnabled(true); if (AutomaticGainControl.isAvailable() && (gc = AutomaticGainControl.create(id)) != null) gc.setEnabled(true); } catch (RuntimeException e) { /* helpers only */ }
                r.startRecording(); if (r.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) { if (on) host.event("J_onmic", 0); return; } if (on) host.event("J_onmic", 1); told = true;
                short[] b = new short[rate / 50]; Ear e = new Ear(rate); while (on) { int n = r.read(b, 0, b.length); if (n < 0) { if (on) host.event("J_onmic", 0); break; } e.feed(b, n); }
            } catch (RuntimeException e) { android.util.Log.w(Host.TAG, "microphone: " + e); if (on) host.event("J_onmic", 0); }
            finally { synchronized (Talk.this) { if (mic == this) { mic = null; speaking = false; } } if (ec != null) ec.release(); if (ns != null) ns.release(); if (gc != null) gc.release(); if (r != null) { try { r.stop(); } catch (RuntimeException e) { /* never started */ } r.release(); } }
        }
        /** the same steps as Voice.feed and Voice.pack in the browser version */
        private final class Ear extends Speech { Ear(int rate) { super(rate); } @Override void out(float[] a) { if (!on) return; Rtc r = direct; Sock s = line; if (r != null && r.live()) r.send(code.pack(a, seq = seq + 1 & 255), true); else if (s != null && s.waiting() < 1500) s.send(2, code.pack(a, seq = seq + 1 & 255)); } @Override void talking(boolean y) { if (on) speaking = y; } }
    }
}
