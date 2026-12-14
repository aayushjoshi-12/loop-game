/**
 * Chrome's MediaRecorder writes WebM files with no Duration, so players cannot seek and some
 * upload tools reject them. This inserts a Duration element into the Segment Info header.
 * Pure byte manipulation on the first part of the file; the rest is untouched.
 */

const INFO_ID = [0x15, 0x49, 0xa9, 0x66];
const DURATION_ID = [0x44, 0x89];

function indexOf(
  bytes: Uint8Array,
  pattern: readonly number[],
  from = 0,
  to = bytes.length,
): number {
  outer: for (let i = from; i <= Math.min(to, bytes.length) - pattern.length; i++) {
    for (let j = 0; j < pattern.length; j++) if (bytes[i + j] !== pattern[j]) continue outer;
    return i;
  }
  return -1;
}

/** Read an EBML variable-length size at `at`. */
function readVint(bytes: Uint8Array, at: number): { value: number; width: number } | undefined {
  const first = bytes[at];
  if (first === undefined || first === 0) return undefined;
  let width = 1;
  while (!(first & (0x80 >> (width - 1)))) width++;
  let value = first & ((0x80 >> (width - 1)) - 1);
  for (let i = 1; i < width; i++) value = value * 256 + (bytes[at + i] ?? 0);
  return { value, width };
}

/** Encode `value` as an 8-byte EBML size. */
function vint8(value: number): number[] {
  const out = [0x01];
  for (let i = 6; i >= 0; i--) out.push(Math.floor(value / 256 ** i) % 256);
  return out;
}

/** Return a copy of `head` with Duration (in ms, assuming the default 1 ms timecode scale) set. */
export function patchWebmHead(head: Uint8Array, durationMs: number): Uint8Array | undefined {
  const info = indexOf(head, INFO_ID, 0, 4096);
  if (info < 0) return undefined;
  const size = readVint(head, info + 4);
  if (!size) return undefined;
  const bodyStart = info + 4 + size.width;
  const bodyEnd = bodyStart + size.value;
  if (bodyEnd > head.length || indexOf(head, DURATION_ID, bodyStart, bodyEnd) >= 0)
    return undefined;
  const dur = new Uint8Array(8);
  new DataView(dur.buffer).setFloat64(0, durationMs);
  const durationEl = [...DURATION_ID, 0x88, ...dur];
  const body = [...head.subarray(bodyStart, bodyEnd), ...durationEl];
  const out = new Uint8Array(head.length - (bodyEnd - info) + 4 + 8 + body.length);
  out.set(head.subarray(0, info), 0);
  out.set([...INFO_ID, ...vint8(body.length), ...body], info);
  out.set(head.subarray(bodyEnd), info + 12 + body.length);
  return out;
}

/** Fix a recorded WebM blob's duration. Returns the original blob if it can't be patched. */
export async function fixWebmDuration(blob: Blob, durationMs: number): Promise<Blob> {
  const HEAD = 4096;
  const head = new Uint8Array(await blob.slice(0, HEAD).arrayBuffer());
  const patched = patchWebmHead(head, durationMs);
  if (!patched) return blob;
  return new Blob([patched as BlobPart, blob.slice(HEAD)], { type: blob.type });
}
