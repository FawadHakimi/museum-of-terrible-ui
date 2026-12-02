import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import { formatPhone } from '../../utils/score';
import './PhoneCatapult.css';

/*
 * The physics world uses a fixed size of 420 x 560 "world units". The canvas is
 * stretched with CSS to fit the screen, and pointer positions are scaled back
 * into world units. That way the physics behaves identically on a phone and a
 * desktop monitor.
 */
const W = 420;
const H = 560;
const ANCHOR = { x: 92, y: 440 }; // resting point of the slingshot pouch
const MAX_PULL = 100; // how far the band can stretch
const POWER = 0.25; // pull distance -> launch velocity
const R = 17; // digit radius
const ZONE = { x: 230, y: 54, w: 150, h: 48 }; // phone input target (centre-based)
const BIN_LEFT = 252; // the digit pile lives to the right of this wall
const BS_Y = 190; // height of the wandering backspace target
const MISS_AFTER = 4500; // ms before a launched digit counts as a miss
const STEP = 1000 / 60; // fixed physics step

const { Engine, Bodies, Body, Composite, Events } = Matter;

export default function PhoneCatapult({ exhibit }) {
  const { state, setAnswer, addFrustration } = useMuseum();
  const phone = state.answers.phone || '';
  const canvasRef = useRef(null);
  const phoneRef = useRef(phone); // source of truth inside the physics loop
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const showFlash = (text, tone) => setFlash({ text, tone, id: Math.random() });
    const savePhone = (next) => {
      phoneRef.current = next;
      setAnswer('phone', next);
    };

    // ---------- World setup ----------
    const engine = Engine.create();
    engine.gravity.y = 1;
    const world = engine.world;
    const wall = { isStatic: true, friction: 0.5, restitution: 0.2, label: 'wall' };
    Composite.add(world, [
      Bodies.rectangle(W / 2, H + 25, W * 2, 50, wall), // floor
      Bodies.rectangle(-25, H / 2 - 400, 50, H + 800, wall), // left wall (very tall so digits can't escape over it)
      Bodies.rectangle(W + 25, H / 2 - 400, 50, H + 800, wall), // right wall
      Bodies.rectangle(BIN_LEFT - 6, H - 55, 12, 110, wall), // pile divider
    ]);

    // Sensors detect overlaps but don't physically block anything.
    const zone = Bodies.rectangle(ZONE.x, ZONE.y, ZONE.w, ZONE.h, { isStatic: true, isSensor: true, label: 'zone' });
    const backspace = Bodies.circle(W / 2, BS_Y, 21, { isStatic: true, isSensor: true, label: 'backspace' });
    Composite.add(world, [zone, backspace]);

    // ---------- Digits ----------
    const digits = []; // every digit body currently in the world
    const spawnDigit = (d, x, y) => {
      const b = Bodies.circle(x, y, R, { restitution: 0.35, friction: 0.3, frictionAir: 0.004, density: 0.002, label: 'digit' });
      b.plugin = { digit: d, launched: false, done: false, launchedAt: 0 };
      digits.push(b);
      Composite.add(world, b);
      return b;
    };
    const removeDigit = (b) => {
      Composite.remove(world, b);
      const i = digits.indexOf(b);
      if (i >= 0) digits.splice(i, 1);
    };
    // Drop a digit back onto the pile from above.
    const returnToPile = (d) => spawnDigit(d, BIN_LEFT + 30 + Math.random() * (W - BIN_LEFT - 60), H - 300);

    for (let i = 0; i < 10; i++) {
      spawnDigit(i, BIN_LEFT + 28 + (i % 4) * 38, H - 180 - Math.floor(i / 4) * 42);
    }

    // ---------- Slingshot state ----------
    let loaded = null; // digit number sitting in the pouch, or null
    let dragging = false;
    let pull = { x: 0, y: 0 };
    let zoneFlashUntil = 0;
    let bsFlashUntil = 0;
    const removalQueue = []; // bodies can't be removed safely mid-collision, so we queue them

    const pileDigits = () => digits.filter((b) => !b.plugin.launched);

    const loadDigit = (body) => {
      if (loaded !== null) returnToPile(loaded); // swap: old one goes back
      loaded = body.plugin.digit;
      removeDigit(body);
    };

    const launch = () => {
      const b = spawnDigit(loaded, ANCHOR.x + pull.x, ANCHOR.y + pull.y);
      b.plugin.launched = true;
      b.plugin.launchedAt = performance.now();
      // Velocity points opposite to the pull, like a real slingshot.
      Body.setVelocity(b, { x: -pull.x * POWER, y: -pull.y * POWER });
      Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.4);
      loaded = null;
    };

    // ---------- Scoring via sensor collisions ----------
    const onCollision = (event) => {
      for (const { bodyA, bodyB } of event.pairs) {
        const digit = bodyA.label === 'digit' ? bodyA : bodyB.label === 'digit' ? bodyB : null;
        const other = digit === bodyA ? bodyB : bodyA;
        if (!digit || !digit.plugin.launched || digit.plugin.done) continue;

        if (other.label === 'zone') {
          digit.plugin.done = true;
          removalQueue.push(digit);
          zoneFlashUntil = performance.now() + 350;
          if (phoneRef.current.length < 10) {
            savePhone(phoneRef.current + digit.plugin.digit);
            showFlash(`+${digit.plugin.digit}`, 'good');
          } else {
            showFlash('The number is already full', 'bad');
          }
        } else if (other.label === 'backspace') {
          digit.plugin.done = true;
          removalQueue.push(digit);
          bsFlashUntil = performance.now() + 350;
          if (phoneRef.current.length > 0) {
            savePhone(phoneRef.current.slice(0, -1));
            showFlash('Backspace! A digit was deleted', 'bad');
            addFrustration(3, 'failures');
          }
        }
      }
    };
    Events.on(engine, 'collisionStart', onCollision);

    // ---------- Pointer input (mouse + touch through Pointer Events) ----------
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };
    const setPull = (p) => {
      let dx = p.x - ANCHOR.x;
      let dy = p.y - ANCHOR.y;
      const len = Math.hypot(dx, dy);
      if (len > MAX_PULL) {
        dx = (dx / len) * MAX_PULL;
        dy = (dy / len) * MAX_PULL;
      }
      pull = { x: dx, y: dy };
    };

    const onDown = (e) => {
      const p = toWorld(e);
      // 1) Tapping a digit on the pile loads it into the slingshot.
      const near = pileDigits()
        .map((b) => ({ b, d: Math.hypot(b.position.x - p.x, b.position.y - p.y) }))
        .filter((o) => o.d < R + 12)
        .sort((a, b) => a.d - b.d)[0];
      if (near) {
        loadDigit(near.b);
        showFlash(`Loaded ${near.b.plugin.digit}`, 'info');
        return;
      }
      // 2) Grabbing near the slingshot starts pulling the band.
      if (Math.hypot(p.x - ANCHOR.x, p.y - ANCHOR.y) < 80) {
        if (loaded === null) {
          const pile = pileDigits();
          if (!pile.length) {
            showFlash('Wait for the digits to come back', 'info');
            return;
          }
          loadDigit(pile[Math.floor(Math.random() * pile.length)]); // surprise!
        }
        dragging = true;
        try {
          canvas.setPointerCapture(e.pointerId); // keep receiving moves even if the finger leaves the canvas
        } catch {
          /* some synthetic/old pointers can't be captured; dragging still works */
        }
        setPull(p);
      }
    };
    const onMove = (e) => {
      if (dragging) setPull(toWorld(e));
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (Math.hypot(pull.x, pull.y) > 18 && loaded !== null) launch();
      pull = { x: 0, y: 0 };
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    // ---------- Canvas sizing (sharp on high-DPI screens) ----------
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ---------- Drawing ----------
    const drawDigit = (x, y, angle, d, launched) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, R);
      if (launched) {
        g.addColorStop(0, '#fff3c4');
        g.addColorStop(1, '#c8a04a');
      } else {
        g.addColorStop(0, '#fffaf0');
        g.addColorStop(1, '#d9cdb3');
      }
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#6b5428';
      ctx.stroke();
      ctx.fillStyle = '#2a2118';
      ctx.font = '700 19px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d), 0, 1);
      ctx.restore();
    };

    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const draw = (now) => {
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // input zone
      const zx = ZONE.x - ZONE.w / 2;
      const zy = ZONE.y - ZONE.h / 2;
      roundRect(zx, zy, ZONE.w, ZONE.h, 10);
      ctx.fillStyle = now < zoneFlashUntil ? 'rgba(127,207,141,0.45)' : 'rgba(230,200,119,0.1)';
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e6c877';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#e6c877';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PHONE INPUT', ZONE.x, ZONE.y);

      // backspace target: a red circle with a drawn "delete" key glyph
      const bx = backspace.position.x;
      ctx.beginPath();
      ctx.arc(bx, BS_Y, 21, 0, Math.PI * 2);
      ctx.fillStyle = now < bsFlashUntil ? '#ff9c8f' : '#b8473b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffcfc7';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 11, BS_Y);
      ctx.lineTo(bx - 5, BS_Y - 7);
      ctx.lineTo(bx + 11, BS_Y - 7);
      ctx.lineTo(bx + 11, BS_Y + 7);
      ctx.lineTo(bx - 5, BS_Y + 7);
      ctx.closePath();
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 1, BS_Y - 3);
      ctx.lineTo(bx + 6, BS_Y + 3);
      ctx.moveTo(bx + 6, BS_Y - 3);
      ctx.lineTo(bx - 1, BS_Y + 3);
      ctx.stroke();

      // pile divider + label
      ctx.fillStyle = '#8a6d33';
      ctx.fillRect(BIN_LEFT - 12, H - 110, 12, 110);
      ctx.fillStyle = 'rgba(242,233,216,0.45)';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('DIGIT PILE', BIN_LEFT + (W - BIN_LEFT) / 2, H - 150);

      // floor
      ctx.fillStyle = '#3a2f26';
      ctx.fillRect(0, H - 4, W, 4);

      // slingshot frame (back half)
      const pouch = { x: ANCHOR.x + pull.x, y: ANCHOR.y + pull.y };
      const leftTip = { x: ANCHOR.x - 24, y: ANCHOR.y - 4 };
      const rightTip = { x: ANCHOR.x + 24, y: ANCHOR.y - 4 };
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#6e4f2a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(ANCHOR.x, H - 4);
      ctx.lineTo(ANCHOR.x, ANCHOR.y + 46);
      ctx.lineTo(rightTip.x, rightTip.y);
      ctx.stroke();
      ctx.strokeStyle = '#3d2a17';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rightTip.x, rightTip.y);
      ctx.lineTo(pouch.x, pouch.y);
      ctx.stroke();

      // trajectory preview: only a few dots, because helping is not our brand
      if (dragging && loaded !== null) {
        const g = engine.gravity.y * engine.gravity.scale * STEP * STEP;
        const vx = -pull.x * POWER;
        const vy = -pull.y * POWER;
        ctx.fillStyle = 'rgba(230,200,119,0.6)';
        for (let i = 1; i <= 5; i++) {
          const t = i * 4;
          ctx.beginPath();
          ctx.arc(pouch.x + vx * t, pouch.y + vy * t + 0.5 * g * t * t, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // digits in the world
      for (const b of digits) drawDigit(b.position.x, b.position.y, b.angle, b.plugin.digit, b.plugin.launched);

      // loaded digit + front band + front prong
      if (loaded !== null) drawDigit(pouch.x, pouch.y, 0, loaded, true);
      ctx.strokeStyle = '#3d2a17';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftTip.x, leftTip.y);
      ctx.lineTo(pouch.x, pouch.y);
      ctx.stroke();
      ctx.strokeStyle = '#8a6433';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(ANCHOR.x, ANCHOR.y + 46);
      ctx.lineTo(leftTip.x, leftTip.y);
      ctx.stroke();

      if (loaded === null && !dragging) {
        ctx.fillStyle = 'rgba(242,233,216,0.5)';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillText('PULL ME', ANCHOR.x, ANCHOR.y - 30);
      }
    };

    // ---------- Main loop ----------
    // Physics runs at a fixed 60 steps/second using an accumulator, so 120Hz
    // screens don't make digits fly twice as fast.
    let raf;
    let last = performance.now();
    let acc = 0;
    const tick = (now) => {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP) {
        // the backspace target drifts slowly across the flight path
        Body.setPosition(backspace, { x: W / 2 + Math.sin(now / 1700) * (W / 2 - 40), y: BS_Y });
        Engine.update(engine, STEP);
        acc -= STEP;
      }
      // remove scored digits and catch misses
      while (removalQueue.length) {
        const b = removalQueue.pop();
        if (digits.includes(b)) {
          removeDigit(b);
          returnToPile(b.plugin.digit);
        }
      }
      for (const b of [...digits]) {
        if (!b.plugin.launched || b.plugin.done) continue;
        const out = b.position.y > H + 60 || b.position.x < -60 || b.position.x > W + 60;
        if (out || now - b.plugin.launchedAt > MISS_AFTER) {
          removeDigit(b);
          returnToPile(b.plugin.digit);
          addFrustration(1, 'failures');
        }
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      Events.off(engine, 'collisionStart', onCollision);
      Composite.clear(world, false);
      Engine.clear(engine);
    };
  }, [setAnswer, addFrustration]);

  // Hide the toast after a moment.
  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 1300);
    return () => clearTimeout(t);
  }, [flash]);

  const valid = phone.length === 10;

  return (
    <ExhibitFrame
      exhibit={exhibit}
      valid={valid}
      hint="Tap a digit in the pile to load it, then drag the slingshot back and let go."
    >
      <p className="exhibit-question">Please enter your phone number</p>
      <div className={`catapult-display ${valid ? 'is-full' : ''}`} aria-live="polite">
        <span className="catapult-display__label">Phone</span>
        <span className="catapult-display__value">{formatPhone(phone)}</span>
        <span className="catapult-display__count">{phone.length}/10</span>
      </div>
      <div className="catapult-wrap">
        <canvas
          ref={canvasRef}
          className="catapult-canvas"
          aria-label="Slingshot game. Tap a digit in the pile on the right to load it, then drag the slingshot on the left backwards and release to launch the digit into the phone input box at the top."
          role="img"
        />
        {flash && (
          <div key={flash.id} className={`catapult-flash is-${flash.tone}`}>
            {flash.text}
          </div>
        )}
      </div>
      {valid && <p className="success-banner">Ten digits. Whether they are YOUR digits is between you and the physics engine.</p>}
    </ExhibitFrame>
  );
}
