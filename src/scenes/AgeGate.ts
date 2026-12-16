import { spriteUrl } from '../render/sprites/textures';

/**
 * Neutral first-launch age question: year of birth, no default, no hint about which answer
 * "unlocks" anything. Blocks game input while open.
 */
export function askBirthYear(currentYear: number): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;inset:0;background:#14161c;display:flex;align-items:center;justify-content:center;z-index:40';
    const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
    el.className = 'lp-ui';
    el.innerHTML = `
      <div class="lp-panel lp-card" style="text-align:center;width:min(92vw,440px)">
        <div class="lp-sprites"><img class="lp-pix" src="${spriteUrl('dave')}" alt=""></div>
        <p>HR needs one thing for the paperwork.</p>
        <label style="display:flex;flex-direction:column;align-items:center;gap:10px;font-size:20px">
          <span>Year of birth</span>
          <select aria-label="Year of birth" style="font:inherit;font-size:22px;padding:8px 14px;
            border-radius:6px;background:#3a4166;color:#f3f1ea;border:3px solid #0e0f18">
            <option value="" selected disabled>—</option>
            ${years.map((y) => `<option value="${y}">${y}</option>`).join('')}
          </select>
        </label>
        <div class="lp-row" style="justify-content:center;margin-top:18px">
          <button class="lp-btn primary" aria-label="Continue" disabled style="opacity:.4">Continue</button>
        </div>
      </div>`;
    const select = el.querySelector('select') as HTMLSelectElement;
    const button = el.querySelector('button') as HTMLButtonElement;
    // Keep keys away from the game while the question is open.
    const block = (e: KeyboardEvent) => {
      if (e.target !== select) e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', block, true);
    window.addEventListener('keyup', block, true);
    select.addEventListener('change', () => {
      button.disabled = select.value === '';
      button.style.opacity = button.disabled ? '.4' : '1';
    });
    button.addEventListener('click', () => {
      const year = Number(select.value);
      if (!year) return;
      window.removeEventListener('keydown', block, true);
      window.removeEventListener('keyup', block, true);
      el.remove();
      resolve(year);
    });
    document.body.appendChild(el);
  });
}
