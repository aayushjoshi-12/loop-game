import { activePlates, samePos, type GameState } from '../core';

/**
 * Step-by-step prompts for the first rooms. Pure: the message depends only on the room's
 * campaign index, the game state and whether the player uses touch.
 */
export function coachMessage(
  roomIndex: number,
  state: GameState,
  touch: boolean,
): string | undefined {
  if (state.solved) return undefined;
  const loops = state.ghosts.length;
  const move = touch
    ? 'Swipe, or tap a tile next to Dave, to move.'
    : 'Move with the arrow keys or WASD.';
  const wait = touch ? 'tap Dave' : 'press Space';
  if (roomIndex === 0) {
    const plates = activePlates(state);
    const onPlate = state.room.plates.some((p) => samePos(p.pos, state.playerPos));
    if (loops === 0) {
      if (state.step === 0) return `Get Dave to the elevator. ${move}`;
      if (onPlate)
        return `The door is open, but only while someone stands here. Stay put (${wait} to wait) until the clock runs out.`;
      if (!plates.some(Boolean))
        return 'The door is locked. Stand on the yellow button to open it.';
      return undefined;
    }
    if (loops === 1 && state.step < 4)
      return 'REWIND! That is Past Dave. He repeats your last loop exactly. Let him hold the button while you head for the elevator.';
    if (loops >= 2)
      return 'Tip: Z undoes a step and R restarts the room. Fewer loops = more stars.';
    return undefined;
  }
  if (roomIndex === 1) {
    if (loops === 0 && state.step < 3)
      return 'The bar at the top is the clock. When it empties, time rewinds and a Past Dave appears.';
    if (loops >= 1 && state.step < 3)
      return `Timing matters. ${touch ? 'Tap Dave' : 'Space'} waits one step so Past Dave can catch up.`;
    return undefined;
  }
  if (roomIndex === 2 && loops === 0 && state.step < 3) {
    return `Fewer loops = more stars. Stuck? ${touch ? 'The bulb button' : 'H (or the bulb button)'} shows a hint.`;
  }
  return undefined;
}
