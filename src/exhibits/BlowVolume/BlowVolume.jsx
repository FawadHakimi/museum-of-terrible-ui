import { useCallback, useEffect, useRef, useState } from 'react';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import { CheckIcon, MicIcon, SpeakerIcon, WindIcon } from '../../components/Icons';
import './BlowVolume.css';

const MIN = 70;
const MAX = 75;
const HOLD_SECONDS = 2;
const GRACE = 0.15; // leaving the band for less than this doesn't reset the timer

/*
 * Volume model (shared by microphone and manual mode):
 * - "push" is a short-lived upward speed. Breath (or a tap) adds to it, and it
 *   fades away quickly, which smooths out jittery input.
 * - The volume constantly drains, a bit faster the higher it is.
 * So you have to keep blowing gently and steadily to hover inside 70-75.
 */
function stepVolume(vol, push, dt) {
  const drain = 4 + vol * 0.08;
  const next = Math.max(0, Math.min(100, vol + (push - drain) * dt));
  return { vol: next, push: push * Math.exp(-5 * dt) };
}

export default function BlowVolume({ exhibit }) {
  const { state, setAnswer, addFrustration } = useMuseum();
  const savedVolume = state.answers.volume;
  const done = typeof savedVolume === 'number';

  const [mode, setMode] = useState('idle'); // idle | mic | manual
  const [micNote, setMicNote] = useState(null);
  const [volume, setVolume] = useState(done ? savedVolume : 0);
  const [hold, setHold] = useState(0);
  const [micLevel, setMicLevel] = useState(0);

  const sim = useRef({ vol: done ? savedVolume : 0, push: 0, hold: 0, outside: 0, wasHigh: false });
  const audio = useRef(null); // { stream, ctx, analyser, buf }

  const stopMic = useCallback(() => {
    const a = audio.current;
    audio.current = null;
    if (!a) return;
    try {
      a.stream.getTracks().forEach((t) => t.stop());
      a.ctx.close();
    } catch {
      /* already closed */
    }
  }, []);

  useEffect(() => stopMic, [stopMic]);

  const fallback = (note) => {
    stopMic();
    setMicNote(note);
    setMode('manual');
  };

  const startMic = async () => {
    // getUserMedia only exists on HTTPS (or localhost) in modern browsers.
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      fallback('This browser cannot lend us a microphone here, so you will have to blow manually.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser); // NOT connected to the speakers, so no feedback howl
      audio.current = { stream, ctx, analyser, buf: new Float32Array(analyser.fftSize) };
      setMicNote(null);
      setMode('mic');
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      fallback(
        denied
          ? 'Microphone permission was denied. The museum respects your privacy and punishes it with manual labour.'
          : 'No microphone was found. Please blow manually.',
      );
    }
  };

  /** How hard the visitor is blowing right now, from 0 to 1. */
  const readBreath = () => {
    const a = audio.current;
    if (!a) return 0;
    // Root-mean-square of the raw waveform = overall loudness. Blowing straight
    // into a mic produces loud broadband noise, so a simple loudness threshold
    // works well (talking loudly also works; the museum does not judge).
    let sum = 0;
    if (a.analyser.getFloatTimeDomainData) {
      a.analyser.getFloatTimeDomainData(a.buf);
      for (let i = 0; i < a.buf.length; i++) sum += a.buf[i] * a.buf[i];
    } else {
      const bytes = new Uint8Array(a.analyser.fftSize);
      a.analyser.getByteTimeDomainData(bytes);
      for (let i = 0; i < bytes.length; i++) {
        const v = (bytes[i] - 128) / 128;
        sum += v * v;
      }
    }
    const rms = Math.sqrt(sum / a.buf.length);
    return Math.max(0, Math.min(1, (rms - 0.02) / 0.22));
  };

  // Animation loop: runs while the exhibit is unfinished.
  useEffect(() => {
    if (done) return undefined;
    let raf;
    let last = performance.now();
    let frame = 0;
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const breath = readBreath();
      s.push += breath * 230 * dt;
      const r = stepVolume(s.vol, s.push, dt);
      s.vol = r.vol;
      s.push = r.push;

      const inBand = s.vol >= MIN && s.vol <= MAX;
      if (inBand) {
        s.outside = 0;
        s.hold += dt;
      } else {
        s.outside += dt;
        if (s.outside > GRACE) s.hold = 0;
      }
      // Blasting past 85 counts as a failed attempt (once per overshoot).
      if (s.vol > 85 && !s.wasHigh) {
        s.wasHigh = true;
        addFrustration(2, 'failures');
      } else if (s.vol < 78) s.wasHigh = false;

      if (s.hold >= HOLD_SECONDS) {
        const final = Math.round(Math.min(MAX, Math.max(MIN, s.vol)));
        setVolume(final);
        setHold(HOLD_SECONDS);
        setAnswer('volume', final);
        stopMic();
        return;
      }
      frame++;
      setVolume(s.vol);
      setHold(s.hold);
      if (frame % 3 === 0) setMicLevel(breath);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [done, setAnswer, addFrustration, stopMic]);

  const manualBlow = (e) => {
    e.preventDefault();
    sim.current.push += 14;
  };

  const shown = Math.round(volume);
  const inBand = shown >= MIN && shown <= MAX;
  const speakerLevel = shown < 5 ? 0 : shown < 40 ? 1 : shown < 75 ? 2 : 3;
  const holdPct = Math.min(1, hold / HOLD_SECONDS);

  return (
    <ExhibitFrame exhibit={exhibit} valid={done} hint={`Hold the volume between ${MIN} and ${MAX} for ${HOLD_SECONDS} seconds.`}>
      <p className="exhibit-question">Set your preferred museum volume</p>
      <p className="exhibit-sub">
        Blow into your microphone to raise the volume. It slowly drops back down. Hold it between {MIN} and {MAX} for{' '}
        {HOLD_SECONDS} seconds.
      </p>

      <div className={`volume ${inBand ? 'is-in-band' : ''} ${done ? 'is-done' : ''}`}>
        <div className="volume__readout">
          <SpeakerIcon level={speakerLevel} width={42} height={42} />
          <span className="volume__number">{shown}</span>
          <svg className="volume__ring" viewBox="0 0 44 44" aria-label={`Hold progress ${Math.round(holdPct * 100)}%`} role="img">
            <circle cx="22" cy="22" r="19" className="volume__ring-bg" />
            <circle
              cx="22"
              cy="22"
              r="19"
              className="volume__ring-fg"
              strokeDasharray={`${holdPct * 119.4} 119.4`}
              transform="rotate(-90 22 22)"
            />
          </svg>
        </div>

        <div
          className="volume__bar"
          role="meter"
          aria-label="Volume"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={shown}
        >
          <div className="volume__band" style={{ left: `${MIN}%`, width: `${MAX - MIN}%` }} />
          <div className="volume__fill" style={{ width: `${volume}%` }} />
          <div className="volume__ticks" aria-hidden="true">
            {[0, 25, 50, 75, 100].map((t) => (
              <span key={t} style={{ left: `${t}%` }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {done ? (
        <p className="success-banner">
          <CheckIcon /> Volume locked at {savedVolume}. The museum will now whisper at you, aggressively.
        </p>
      ) : (
        <div className="blow-controls">
          {mode === 'idle' && (
            <>
              <button type="button" className="btn btn-gold btn-lg" onClick={startMic}>
                <MicIcon /> Enable microphone
              </button>
              <button type="button" className="link-btn" onClick={() => fallback(null)}>
                No microphone? Blow manually instead
              </button>
            </>
          )}

          {mode === 'mic' && (
            <>
              <div className="mic-level" aria-hidden="true">
                <MicIcon width={18} height={18} />
                <div className="mic-level__track">
                  <div className="mic-level__fill" style={{ width: `${micLevel * 100}%` }} />
                </div>
              </div>
              <p className="blow-tip">Listening. Blow gently and steadily into the microphone.</p>
              <button type="button" className="link-btn" onClick={() => fallback(null)}>
                Mic not cooperating? Blow manually
              </button>
            </>
          )}

          {mode === 'manual' && (
            <>
              {micNote && <p className="blow-note">{micNote}</p>}
              {/* data-calm-zone: fast tapping here is the point, so it doesn't count as rage clicking */}
              <button
                type="button"
                className="blow-btn"
                data-calm-zone
                onPointerDown={manualBlow}
                onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && manualBlow(e)}
              >
                <WindIcon width={34} height={34} />
                <span>Blow manually</span>
                <small>tap very fast</small>
              </button>
            </>
          )}
        </div>
      )}
    </ExhibitFrame>
  );
}
