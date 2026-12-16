import { describe, expect, it } from 'vitest';
import { newGame, parseRoom, step } from '../core';
import { CAMPAIGN } from '../levels';
import { coachMessage } from './coach';
import { describeTile } from './describe';
import { CHAPTERS, ELEMENT_CARDS, ROOM_STORY, chapterOf, quipFor, roomStory } from './script';

describe('story', () => {
  it('has a title and memo for every campaign room, and nothing extra', () => {
    for (const r of CAMPAIGN) expect(ROOM_STORY[r.id]?.title).toBeTruthy();
    expect(Object.keys(ROOM_STORY).sort()).toEqual(CAMPAIGN.map((r) => r.id).sort());
    expect(roomStory('nope', 'X').title).toBe('X');
  });

  it('chapters start in order and element cards point at real rooms', () => {
    const starts = CHAPTERS.map((c) => c.start);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(chapterOf(12).start).toBe(10);
    for (const c of ELEMENT_CARDS) expect(CAMPAIGN.some((r) => r.id === c.room)).toBe(true);
  });

  it('picks quips deterministically', () => {
    expect(quipFor(3, 2)).toBe(quipFor(3, 2));
  });

  it('coaches room 1 from the first step', () => {
    const room = parseRoom(CAMPAIGN[0] as never);
    const s0 = newGame(room);
    expect(coachMessage(0, s0, false)).toMatch(/arrow keys/);
    expect(coachMessage(0, s0, true)).toMatch(/Swipe/);
    expect(coachMessage(5, s0, false)).toBeUndefined();
  });

  it('describes tiles', () => {
    const room = parseRoom(CAMPAIGN[0] as never);
    const s0 = newGame(room);
    expect(describeTile(s0, room.start)).toMatch(/Dave/);
    expect(describeTile(s0, room.exit)).toMatch(/Elevator/);
    const plate = room.plates[0];
    if (plate) expect(describeTile(s0, plate.pos)).toMatch(/yellow button/i);
    const wall = room.walls[0];
    if (wall) expect(describeTile(s0, wall)).toMatch(/Wall/);
    expect(describeTile(step(s0, 'wait'), room.exit)).toBeTruthy();
  });
});
