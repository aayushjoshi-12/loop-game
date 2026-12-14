import type { Action } from './types';

/**
 * Friend links with no server: the room id and the sender's recorded inputs, packed into a short
 * URL-safe string. Format: `1.<mode>.<room>.<data>`
 * - mode `f` = "Finish my loop" (their loops become your ghosts), `b` = "Beat my loops".
 * - room `c12` = room-012, `d3` = daily-003 (any other id is kept as-is).
 * - data = base64url of [loop count, last loop length, 3 bits per action...].
 */
export type LinkMode = 'finish' | 'beat';

export interface FriendLink {
  readonly mode: LinkMode;
  readonly roomId: string;
  /** Recorded loops, oldest first. In 'beat' mode the last one is the solving loop. */
  readonly loops: readonly (readonly Action[])[];
}

const CODES: readonly Action[] = ['wait', 'up', 'down', 'left', 'right'];
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const MAX_LINK_LOOPS = 20;

export function roomKey(id: string): string {
  const m = /^(room|daily)-(\d+)$/.exec(id);
  if (!m) return id;
  return `${m[1] === 'room' ? 'c' : 'd'}${Number(m[2])}`;
}

export function roomFromKey(key: string): string {
  const m = /^([cd])(\d+)$/.exec(key);
  if (!m) return key;
  return `${m[1] === 'c' ? 'room' : 'daily'}-${(m[2] ?? '').padStart(3, '0')}`;
}

function toB64(bytes: readonly number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = ((bytes[i] ?? 0) << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let c = 0; c < chars; c++) out += B64[(n >> (18 - 6 * c)) & 63];
  }
  return out;
}

function fromB64(s: string): number[] | undefined {
  const bytes: number[] = [];
  for (let i = 0; i < s.length; i += 4) {
    const chunk = s.slice(i, i + 4);
    if (chunk.length < 2) return undefined;
    let n = 0;
    for (let c = 0; c < 4; c++) {
      const v = c < chunk.length ? B64.indexOf(chunk[c] ?? '') : 0;
      if (v < 0) return undefined;
      n = (n << 6) | v;
    }
    bytes.push((n >> 16) & 255);
    if (chunk.length > 2) bytes.push((n >> 8) & 255);
    if (chunk.length > 3) bytes.push(n & 255);
  }
  return bytes;
}

export function encodeLink(link: FriendLink): string {
  const loops = link.loops.slice(0, MAX_LINK_LOOPS);
  const last = loops[loops.length - 1] ?? [];
  const actions = loops.flatMap((l, i) => (i < loops.length - 1 ? l : last));
  const bytes = [loops.length, last.length];
  // Earlier loops are stored at their own length too: record each length after the first two.
  for (const l of loops.slice(0, -1)) bytes.push(l.length);
  let acc = 0;
  let bits = 0;
  for (const a of actions) {
    acc = (acc << 3) | Math.max(0, CODES.indexOf(a));
    bits += 3;
    while (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 255);
    }
  }
  if (bits > 0) bytes.push((acc << (8 - bits)) & 255);
  return `1.${link.mode === 'finish' ? 'f' : 'b'}.${roomKey(link.roomId)}.${toB64(bytes)}`;
}

/** Decode a link payload. Returns undefined for anything malformed. `maxLoopLength` caps sizes. */
export function decodeLink(s: string, maxLoopLength = 30): FriendLink | undefined {
  const parts = s.split('.');
  if (parts.length !== 4 || parts[0] !== '1') return undefined;
  const mode: LinkMode | undefined =
    parts[1] === 'f' ? 'finish' : parts[1] === 'b' ? 'beat' : undefined;
  const bytes = fromB64(parts[3] ?? '');
  if (!mode || !bytes || !parts[2]) return undefined;
  const count = bytes[0] ?? 0;
  if (count < 1 || count > MAX_LINK_LOOPS) return undefined;
  const lengths = [...bytes.slice(2, 2 + count - 1), bytes[1] ?? 0];
  if (lengths.length !== count || lengths.some((n) => n > maxLoopLength)) return undefined;
  const data = bytes.slice(2 + count - 1);
  const total = lengths.reduce((a, b) => a + b, 0);
  if (data.length < Math.ceil((total * 3) / 8)) return undefined;
  const actions: Action[] = [];
  for (let i = 0; i < total; i++) {
    const bit = i * 3;
    const word = ((data[bit >> 3] ?? 0) << 8) | (data[(bit >> 3) + 1] ?? 0);
    const code = (word >> (13 - (bit & 7))) & 7;
    const a = CODES[code];
    if (!a) return undefined;
    actions.push(a);
  }
  const loops: Action[][] = [];
  let at = 0;
  for (const n of lengths) {
    loops.push(actions.slice(at, at + n));
    at += n;
  }
  return { mode, roomId: roomFromKey(parts[2]), loops };
}
