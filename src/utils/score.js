export function frustrationLabel(value) {
  if (value < 25) return 'Calm';
  if (value < 50) return 'Mildly annoyed';
  if (value < 75) return 'Breathing heavily';
  return 'Fist on desk';
}

export function formatTime(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Final score: raw frustration, plus extra weight for rage clicks and slowness. */
export function frustrationScore({ frustration, rageClicks }, elapsedMs) {
  return Math.round(frustration + rageClicks * 2 + Math.floor(elapsedMs / 15000));
}

export function scoreRank(score) {
  if (score < 40) return 'Suspiciously Serene';
  if (score < 80) return 'Mildly Traumatised';
  if (score < 130) return 'Seasoned Sufferer';
  if (score < 200) return 'Certified Rage Connoisseur';
  return 'Legend of Despair';
}

export function formatPhone(digits = '') {
  const d = digits.padEnd(10, '_');
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;
}
