import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readJSON, writeJSON } from '../utils/storage';
import { EXHIBITS } from '../data/exhibits';

const PROGRESS_KEY = 'motui:progress:v1';

const freshState = () => ({
  answers: {}, // exhibit id -> value the visitor entered
  completed: {}, // exhibit id -> true once "Next" was pressed with a valid value
  frustration: 0,
  rageClicks: 0,
  dodges: 0,
  failures: 0,
  giveUps: 0,
  startTime: null,
  endTime: null,
  hallSaved: false,
});

const MuseumContext = createContext(null);

export function MuseumProvider({ children }) {
  // Restore saved progress, merging over defaults so old saves never break us.
  const [state, setState] = useState(() => {
    const saved = readJSON(PROGRESS_KEY, {});
    return { ...freshState(), ...(typeof saved === 'object' ? saved : {}) };
  });

  useEffect(() => {
    writeJSON(PROGRESS_KEY, state);
  }, [state]);

  /** Add frustration; `counter` optionally bumps a stat (failures, dodges, giveUps, rageClicks). */
  const addFrustration = useCallback((amount, counter) => {
    setState((s) => {
      if (s.endTime) return s; // stats are frozen once the certificate is issued
      const next = { ...s, frustration: s.frustration + amount };
      if (counter) next[counter] = (s[counter] || 0) + 1;
      return next;
    });
  }, []);

  const setAnswer = useCallback((id, value) => {
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: value } }));
  }, []);

  const completeExhibit = useCallback((id) => {
    setState((s) => ({ ...s, completed: { ...s.completed, [id]: true } }));
  }, []);

  const startTour = useCallback(() => {
    setState((s) => (s.startTime ? s : { ...s, startTime: Date.now() }));
  }, []);

  const finishTour = useCallback((time) => {
    setState((s) => (s.endTime ? s : { ...s, endTime: time, hallSaved: true }));
  }, []);

  const resetTour = useCallback(() => setState(freshState()), []);

  // Rage-click detection: remember recent pointer presses anywhere on the page.
  // 3+ presses inside a 1 second window count as ONE rage click, then the window
  // resets so a frantic burst of 6 clicks counts as two. Controls that are meant
  // to be tapped fast opt out with a data-calm-zone attribute.
  useEffect(() => {
    let recent = [];
    const onPointerDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-calm-zone]')) return;
      const now = performance.now();
      recent = recent.filter((t) => now - t < 1000);
      recent.push(now);
      if (recent.length >= 3) {
        recent = [];
        addFrustration(5, 'rageClicks');
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [addFrustration]);

  const value = useMemo(() => {
    const allDone = EXHIBITS.every((e) => state.completed[e.id]);
    const nextUnfinished = EXHIBITS.find((e) => !state.completed[e.id]) || null;
    return {
      state,
      allDone,
      nextUnfinished,
      addFrustration,
      setAnswer,
      completeExhibit,
      startTour,
      finishTour,
      resetTour,
    };
  }, [state, addFrustration, setAnswer, completeExhibit, startTour, finishTour, resetTour]);

  return <MuseumContext.Provider value={value}>{children}</MuseumContext.Provider>;
}

export function useMuseum() {
  const ctx = useContext(MuseumContext);
  if (!ctx) throw new Error('useMuseum must be used inside <MuseumProvider>');
  return ctx;
}
