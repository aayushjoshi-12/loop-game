import { spriteUrl } from '../render/sprites/textures';
import { sfx } from '../render/sfx';

/** Build an element from an HTML string (trusted, our own text only). */
export function html<T extends HTMLElement = HTMLElement>(markup: string): T {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as T;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function spriteImgs(keys: readonly string[], cls = ''): string {
  return keys
    .map((k) => `<img class="lp-pix ${cls}" src="${spriteUrl(k)}" alt="" draggable="false">`)
    .join('');
}

/**
 * Show a modal overlay; game keys are blocked while it is open. Resolves when closed.
 * `keys` maps KeyboardEvent.code to a handler.
 */
export function modal(
  el: HTMLElement,
  keys: Record<string, () => void> = {},
): { close: () => void; done: Promise<void> } {
  const overlay = html('<div class="lp-overlay lp-ui"></div>');
  overlay.appendChild(el);
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  const onKey = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    const fn = keys[e.code];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  // Stop clicks reaching the game canvas underneath.
  overlay.addEventListener('pointerdown', (e) => e.stopPropagation());
  overlay.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('button')) sfx.click();
  });
  document.body.appendChild(overlay);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKey, true);
    overlay.remove();
    resolve();
  };
  return { close, done };
}

/** True while any modal overlay is open (game input should pause). */
export function modalOpen(): boolean {
  return document.querySelector('.lp-overlay') !== null;
}

/**
 * Focus after the current key event finishes. Focusing during a keydown lets the browser's default
 * action for that key (Enter = click) land on the new button.
 */
export function focusSoon(el: HTMLElement | null | undefined): void {
  window.setTimeout(() => el?.focus(), 0);
}
