/** One shared hover tooltip that follows the mouse. Touch devices never show it. */
let el: HTMLDivElement | undefined;
let owner: unknown;

function ensure(): HTMLDivElement {
  if (!el) {
    el = document.createElement('div');
    el.className = 'lp-tip lp-ui';
    document.body.appendChild(el);
  }
  return el;
}

/** Show `text` near the given CSS-pixel point. `who` identifies the caller for hideTip. */
export function showTip(text: string, x: number, y: number, who: unknown = 'any'): void {
  const t = ensure();
  owner = who;
  if (t.dataset['text'] !== text) {
    t.dataset['text'] = text;
    // **bold** lead-in support for "Name. Description" tips.
    const dot = text.indexOf('. ');
    t.innerHTML =
      dot > 0 && dot < 40
        ? `<b>${esc(text.slice(0, dot + 1))}</b> ${esc(text.slice(dot + 2))}`
        : esc(text);
  }
  const pad = 16;
  const w = t.offsetWidth;
  const h = t.offsetHeight;
  let left = x + pad;
  let top = y + pad;
  if (left + w > window.innerWidth - 8) left = x - w - pad;
  if (top + h > window.innerHeight - 8) top = y - h - pad;
  t.style.left = `${Math.max(8, left)}px`;
  t.style.top = `${Math.max(8, top)}px`;
  t.classList.add('show');
}

export function hideTip(who: unknown = 'any'): void {
  if (el && (who === 'any' || who === owner)) el.classList.remove('show');
}

const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
