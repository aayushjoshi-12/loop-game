import { describe, expect, it } from 'vitest';
import { patchWebmHead } from './webmDuration';

// Minimal WebM-like head: EBML header, Segment (unknown size), Info { TimecodeScale = 1e6 }, Tracks.
const ebml = [0x1a, 0x45, 0xdf, 0xa3, 0x84, 0x42, 0x82, 0x81, 0x77];
const segment = [0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];
const timecodeScale = [0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40];
const info = [0x15, 0x49, 0xa9, 0x66, 0x80 | timecodeScale.length, ...timecodeScale];
const tracks = [0x16, 0x54, 0xae, 0x6b, 0x81, 0x00];
const head = new Uint8Array([...ebml, ...segment, ...info, ...tracks]);

describe('patchWebmHead', () => {
  it('adds a float64 Duration to Info and keeps everything else', () => {
    const out = patchWebmHead(head, 8123.5);
    expect(out).toBeDefined();
    if (!out) return;
    const infoAt = ebml.length + segment.length;
    expect([...out.subarray(0, infoAt)]).toEqual([...ebml, ...segment]);
    // Info id, then an 8-byte size equal to old body + 11 bytes of Duration.
    expect([...out.subarray(infoAt, infoAt + 4)]).toEqual([0x15, 0x49, 0xa9, 0x66]);
    expect(out[infoAt + 4]).toBe(0x01);
    expect(out[infoAt + 11]).toBe(timecodeScale.length + 11);
    const body = out.subarray(infoAt + 12, infoAt + 12 + timecodeScale.length + 11);
    expect([...body.subarray(0, timecodeScale.length)]).toEqual(timecodeScale);
    expect([...body.subarray(timecodeScale.length, timecodeScale.length + 3)]).toEqual([
      0x44, 0x89, 0x88,
    ]);
    const dv = new DataView(body.buffer, body.byteOffset + timecodeScale.length + 3, 8);
    expect(dv.getFloat64(0)).toBe(8123.5);
    expect([...out.subarray(out.length - tracks.length)]).toEqual(tracks);
  });

  it('refuses heads without Info or that already have a Duration', () => {
    expect(patchWebmHead(new Uint8Array([...ebml, ...segment]), 1)).toBeUndefined();
    const once = patchWebmHead(head, 1);
    expect(once && patchWebmHead(once, 2)).toBeUndefined();
  });
});
