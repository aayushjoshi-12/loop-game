/** Spoiler-free share text: a title line, one coloured square per loop, then a link. */

const LOOP_SQUARES = ['🟦', '🟧', '🟪', '🟩', '🟥', '🟨', '🟫', '⬛'];

/** One square per loop: ghosts in their colours, the solving (live) loop white. */
export function loopSquares(loops: number): string {
  let out = '';
  for (let i = 0; i < loops - 1; i++) out += LOOP_SQUARES[i % LOOP_SQUARES.length];
  return `${out}⬜`;
}

export function shareText(opts: { title: string; loops: number; link?: string }): string {
  const word = opts.loops === 1 ? 'loop' : 'loops';
  const lines = [`${opts.title} solved in ${opts.loops} ${word}`, loopSquares(opts.loops)];
  if (opts.link) lines.push(opts.link);
  return lines.join('\n');
}
