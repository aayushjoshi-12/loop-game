/**
 * Share text (and a link) with the system share sheet where available, otherwise copy it.
 * Shows a small text-free toast (a check mark) when copied.
 */
export async function shareOrCopy(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text });
      return 'shared';
    }
  } catch {
    // Cancelled or unsupported: fall back to copying.
  }
  try {
    await navigator.clipboard.writeText(text);
    toast();
    return 'copied';
  } catch {
    return 'failed';
  }
}

function toast(): void {
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Copied');
  el.style.cssText =
    'position:fixed;left:50%;top:18%;transform:translate(-50%,-50%);width:64px;height:64px;' +
    'border-radius:50%;background:#2b3040;display:grid;place-items:center;z-index:30;' +
    'transition:opacity .4s;pointer-events:none';
  el.innerHTML =
    '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 12.5l4.5 4.5L19 7.5" ' +
    'stroke="#7cffb2" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(el);
  setTimeout(() => (el.style.opacity = '0'), 900);
  setTimeout(() => el.remove(), 1400);
}
