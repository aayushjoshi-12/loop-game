/**
 * Neutral first-launch age question: year of birth, no default, no hint about which answer
 * "unlocks" anything. Blocks game input while open.
 */
export function askBirthYear(currentYear: number): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;inset:0;background:#14161c;display:flex;flex-direction:column;align-items:center;' +
      'justify-content:center;gap:22px;z-index:40;font-family:system-ui,sans-serif;color:#e8ecf4';
    const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
    el.innerHTML = `
      <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="#c8d0e0" stroke-width="2"/>
        <rect x="3" y="5" width="18" height="5" fill="#c8d0e0"/>
        <rect x="7" y="2" width="2" height="5" fill="#c8d0e0"/><rect x="15" y="2" width="2" height="5" fill="#c8d0e0"/>
      </svg>
      <label style="display:flex;flex-direction:column;align-items:center;gap:10px;font-size:18px">
        <span>Year of birth</span>
        <select aria-label="Year of birth" style="font-size:22px;padding:8px 14px;border-radius:10px;
          background:#2b3040;color:#e8ecf4;border:0">
          <option value="" selected disabled>—</option>
          ${years.map((y) => `<option value="${y}">${y}</option>`).join('')}
        </select>
      </label>
      <button aria-label="Continue" disabled style="width:64px;height:64px;border-radius:50%;border:0;
        background:#2b3040;display:grid;place-items:center;cursor:pointer;opacity:.35">
        <svg viewBox="0 0 24 24" width="32" height="32"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#7cffb2"
          stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`;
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
      button.style.opacity = button.disabled ? '.35' : '1';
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
