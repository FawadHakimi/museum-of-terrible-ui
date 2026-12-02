import { readJSON, writeJSON } from './storage';

const HALL_KEY = 'motui:hall-of-fame:v1';

/** Top 10 fastest finishes, fastest first. */
export function getHall() {
  const list = readJSON(HALL_KEY, []);
  return Array.isArray(list) ? list.filter((e) => e && typeof e.timeMs === 'number') : [];
}

/** Adds an entry, keeps the 10 fastest, returns the entry's id. */
export function addToHall(entry) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const list = [...getHall(), { ...entry, id }]
    .sort((a, b) => a.timeMs - b.timeMs)
    .slice(0, 10);
  writeJSON(HALL_KEY, list);
  return id;
}
