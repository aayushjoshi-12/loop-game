import type { Panel } from '../story/script';
import { escapeHtml, focusSoon, html, modal, spriteImgs } from './dom';

/** A click-through comic: one panel at a time, Next / Skip. Enter or Space advances. */
export function showPanels(panels: readonly Panel[], heading?: string): Promise<void> {
  let i = 0;
  const card = html(`<div class="lp-panel lp-card"></div>`);
  const ui = modal(card, {
    Enter: () => next(),
    Space: () => next(),
    ArrowRight: () => next(),
    Escape: () => ui.close(),
  });
  const render = () => {
    const p = panels[i];
    if (!p) return;
    const last = i === panels.length - 1;
    card.innerHTML = `
      ${heading ? `<h1>${escapeHtml(heading)}</h1>` : ''}
      <div class="lp-sprites">${spriteImgs(p.sprites)}</div>
      <p>${escapeHtml(p.text)}</p>
      <div class="lp-row">
        <span class="lp-dots">${i + 1} / ${panels.length}</span>
        <span class="lp-spacer"></span>
        ${last ? '' : '<button class="lp-btn ghost" data-skip>Skip</button>'}
        <button class="lp-btn primary" data-next>${last ? "Let's go" : 'Next'}</button>
      </div>`;
    card.querySelector('[data-next]')?.addEventListener('click', next);
    card.querySelector('[data-skip]')?.addEventListener('click', () => ui.close());
    focusSoon(card.querySelector<HTMLButtonElement>('[data-next]'));
  };
  function next() {
    i++;
    if (i >= panels.length) ui.close();
    else render();
  }
  render();
  return ui.done;
}

/** A single card: title, sprites, paragraphs and one button. */
export function showCard(
  title: string,
  lines: readonly string[],
  sprites: readonly string[],
  button = 'Got it',
): Promise<void> {
  const card = html(`<div class="lp-panel lp-card">
    <h1>${escapeHtml(title)}</h1>
    <div class="lp-sprites">${spriteImgs(sprites)}</div>
    ${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
    <div class="lp-row"><button class="lp-btn primary">${escapeHtml(button)}</button></div>
  </div>`);
  const ui = modal(card, {
    Enter: () => ui.close(),
    Space: () => ui.close(),
    Escape: () => ui.close(),
  });
  const btn = card.querySelector('button') as HTMLButtonElement;
  btn.addEventListener('click', () => ui.close());
  focusSoon(btn);
  return ui.done;
}

/**
 * How to play. Elements the player hasn't reached yet are shown dimmed, so nothing is spoiled
 * but nothing is hidden either.
 */
export function showHowTo(reached: {
  box: boolean;
  oneway: boolean;
  laser: boolean;
}): Promise<void> {
  const k = (s: string) => `<span class="lp-key">${s}</span>`;
  const row = (icons: string, text: string, locked = false) =>
    `<div class="ic ${locked ? 'lp-locked' : ''}">${icons}</div><p class="${locked ? 'lp-locked' : ''}">${text}</p>`;
  const card = html(`<div class="lp-panel lp-card">
    <h1>How to leave work</h1>
    <div class="lp-help">
      ${row(spriteImgs(['dave', 'elevator']), '<b>Goal:</b> get Dave into the elevator. Use as few loops as you can.')}
      ${row(`<span>${k('↑')}${k('↓')}${k('←')}${k('→')}</span>`, `<b>Move:</b> arrow keys or ${k('W')}${k('A')}${k('S')}${k('D')}. On a phone, swipe or tap a tile next to Dave.`)}
      ${row(k('Space'), '<b>Wait</b> one step (or tap Dave). Timing is everything.')}
      ${row(spriteImgs(['clock_rewind'], 'big'), '<b>The clock:</b> the bar at the top. When it runs out, time <b>rewinds</b> and everything resets.')}
      ${row(spriteImgs(['ghost_0', 'ghost_1']), "<b>Past Daves:</b> every rewind leaves a Past Dave who repeats your last loop's moves exactly. Plan with them.")}
      ${row(spriteImgs(['plate_up_a', 'door_a']), '<b>Buttons &amp; doors:</b> while someone stands on a button, the door of the same colour stays open.')}
      ${row(spriteImgs(['box']), "<b>Gary's boxes:</b> walk into one to push it. Boxes hold buttons down.", !reached.box)}
      ${row(spriteImgs(['oneway']), "<b>One-way hallways:</b> enter only in the arrow's direction; no stepping back.", !reached.oneway)}
      ${row(spriteImgs(['emitter']), "<b>Lasers:</b> Dave can't walk into a beam. Boxes, doors and Past Daves block it.", !reached.laser)}
      ${row(`${k('Z')}${k('R')}${k('H')}`, `<b>Undo</b> a step, <b>restart</b> the room, show a <b>hint</b>. ${k('Esc')} goes to the room list.`)}
    </div>
    <p style="color:var(--dim);font-size:16px">Hover over anything in a room to see what it is.</p>
    <div class="lp-row"><button class="lp-btn primary">Back to work</button></div>
  </div>`);
  const ui = modal(card, { Enter: () => ui.close(), Escape: () => ui.close() });
  const btn = card.querySelector('button') as HTMLButtonElement;
  btn.addEventListener('click', () => ui.close());
  focusSoon(btn);
  return ui.done;
}

let memoEl: HTMLElement | undefined;
let memoTimer: number | undefined;

/** The memo banner at the top when a room starts; fades on its own or via hideMemo(). */
export function showMemo(from: string, title: string, body: string): void {
  hideMemo(true);
  memoEl = html(`<div class="lp-memo lp-panel lp-ui">
    <div class="from">${escapeHtml(from)}</div>
    <div class="title">${escapeHtml(title)}</div>
    <div class="body">${escapeHtml(body)}</div>
  </div>`);
  document.body.appendChild(memoEl);
  memoTimer = window.setTimeout(() => hideMemo(), 6500);
}

export function hideMemo(now = false): void {
  window.clearTimeout(memoTimer);
  const el = memoEl;
  memoEl = undefined;
  if (!el) return;
  if (now) el.remove();
  else {
    el.classList.add('hide');
    window.setTimeout(() => el.remove(), 320);
  }
}

let coachEl: HTMLElement | undefined;

/** Tutorial bubble just above the button bar; undefined hides it. `y` is that bar's CSS-pixel top. */
export function setCoach(text: string | undefined, y: number): void {
  if (!text) {
    coachEl?.remove();
    coachEl = undefined;
    return;
  }
  if (!coachEl) {
    coachEl = html('<div class="lp-coach lp-ui"></div>');
    document.body.appendChild(coachEl);
  }
  if (coachEl.textContent !== text) coachEl.textContent = text;
  coachEl.style.top = `${Math.max(8, y - coachEl.offsetHeight - 6)}px`;
}
