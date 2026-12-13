/* Optional sound feedback. Off by default; the user turns it on from the account menu.
   Tones are synthesised with the Web Audio API, so there are no audio files to download.
   Sounds play only after a deliberate action (a saved change or an error), never on page load. */
const KEY = 'reform-sound';
let ctx = null;

export const enabled = () => localStorage.getItem(KEY) === '1';
export function setEnabled(on) { localStorage.setItem(KEY, on ? '1' : '0'); if (on) play('ok'); }

function tone(freq, start, dur, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
}

// ok: two rising notes (a saved change). err: one low soft note. done: three notes (a milestone, e.g. handover or verification).
export function play(kind = 'ok') {
  if (!enabled()) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && kind === 'done') kind = 'ok';
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (kind === 'err') tone(220, 0, 0.22, 0.05, 'triangle');
    else if (kind === 'done') { tone(659, 0, 0.16, 0.05); tone(784, 0.09, 0.16, 0.05); tone(1047, 0.18, 0.3, 0.05); }
    else { tone(784, 0, 0.14, 0.045); tone(1047, 0.08, 0.22, 0.045); }
  } catch (e) { /* audio not available: stay silent */ }
}
