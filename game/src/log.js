// The ship's log: every discovery lands here with the mission clock, newest
// first, capped so the panel never grows past the screen.

export function addLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 8) state.log.length = 8;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
