/**
 * Loop's story and jokes. Dave from Accounts is trying to leave work at 4:59 PM on a Friday, but
 * Management's broken Time Synergy Device keeps rewinding the office. Every rewind leaves a Past
 * Dave behind who repeats exactly what Dave did. Pure data: no Phaser, no DOM.
 */

export interface RoomStory {
  readonly title: string;
  /** The memo shown when the room starts. */
  readonly memo: string;
}

export const ROOM_STORY: Readonly<Record<string, RoomStory>> = {
  'room-001': {
    title: 'Hold the Door, Dave',
    memo: 'Reminder: the button says DO NOT STAND HERE. Management would like to clarify that this is a suggestion.',
  },
  'room-002': {
    title: 'Patience Is a Deliverable',
    memo: 'Sometimes the most productive thing you can do is stand still. Ask anyone in Middle Management.',
  },
  'room-003': {
    title: 'Two Doors, No Waiting',
    memo: 'Two doors. Two buttons. One Dave. Several Past Daves. Do the math. Then do it again.',
  },
  'room-004': {
    title: 'The Side Room',
    memo: 'Nobody knows what the side room is for. Facilities has been "looking into it" since 2009.',
  },
  'room-005': {
    title: 'Hot Desking',
    memo: 'Desks are shared now. So are buttons. So, apparently, are you.',
  },
  'room-006': {
    title: 'Open Door Policy',
    memo: 'Management has an open door policy. The door is open only while someone stands on the button.',
  },
  'room-007': {
    title: 'Remote Work',
    memo: 'The button is very far from the door. This is what they mean by "distributed teams".',
  },
  'room-008': {
    title: 'The Shortcut',
    memo: 'There is a shortcut. It is not short. It is not a cut. Please adjust your expectations.',
  },
  'room-009': {
    title: 'Mandatory Fun',
    memo: 'Both buttons. At the same time. Attendance is mandatory. Fun is optional.',
  },
  'room-010': {
    title: 'Delegation',
    memo: "You can't do everything yourself. But you can do everything as three different yous.",
  },
  'room-011': {
    title: "Gary's Box",
    memo: 'There is a box. It says GARY. Nobody here knows a Gary. Push it anyway.',
  },
  'room-012': {
    title: 'Dead Weight',
    memo: 'A box can hold a button down all day. It is the most reliable employee on this floor.',
  },
  'room-013': {
    title: 'Heavy Lifting',
    memo: 'Lift with your legs. Push with your whole body. Health & Safety has been notified.',
  },
  'room-014': {
    title: 'Pair Programming',
    memo: 'Two buttons, one box, and a Past Dave who refuses to make eye contact.',
  },
  'room-015': {
    title: 'Two Weights, One Dave',
    memo: "More of Gary's boxes. How much stuff does Gary have? Where IS Gary?",
  },
  'room-016': {
    title: 'The Handoff',
    memo: 'Past Dave pushes the box. Present Dave takes the credit. Just like a real job.',
  },
  'room-017': {
    title: 'Leave It There',
    memo: "Some problems solve themselves if you put a box on them. Most of Dave's problems, actually.",
  },
  'room-018': {
    title: 'Hallway Policy',
    memo: 'HR has made the hallways one-way. Walk with the arrows, never against. Appeals forms are at the other end.',
  },
  'room-019': {
    title: 'No Way Back',
    memo: "Once you're down the hallway, you can't come back. Like a career in middle management.",
  },
  'room-020': {
    title: 'The Roundabout',
    memo: 'Facilities calls this "flow optimisation". Everyone else calls it walking in circles.',
  },
  'room-021': {
    title: 'Ratchet',
    memo: "Boxes follow hallway policy too. Even Gary's boxes. ESPECIALLY Gary's boxes.",
  },
  'room-022': {
    title: 'Two Traps',
    memo: 'Two one-way hallways. Both are traps. Pick your favourite.',
  },
  'room-023': {
    title: 'The Long Way Round',
    memo: 'The scenic route. The scenery is carpet.',
  },
  'room-024': {
    title: 'Mostly for Show',
    memo: 'Security has installed lasers. They are "mostly for show". Dave would rather not learn about the rest.',
  },
  'room-025': {
    title: 'Human Shield',
    memo: "Past Dave is standing in the laser. He says he's fine. He is a Past Dave. He would say that.",
  },
  'room-026': {
    title: 'Stand in the Dark',
    memo: 'The lights are on a motion sensor. The lasers, sadly, are not.',
  },
  'room-027': {
    title: 'Into the Light',
    memo: "Don't go into the light, Dave. Push Gary's box into the light.",
  },
  'room-028': {
    title: 'Cover Me',
    memo: 'Boxes block lasers. Gary would be so proud. If Gary existed.',
  },
  'room-029': {
    title: 'The Chute',
    memo: 'A one-way hallway with a laser in it. Facilities says this is "probably fine".',
  },
  'room-030': {
    title: '4:59 PM',
    memo: "This is it, Dave. One last door between you and the weekend. Every Dave you've ever been is counting on you.",
  },
};

/** Fallback for rooms without a story entry (friend links to unknown rooms, dailies). */
export function roomStory(id: string, name?: string): RoomStory {
  return (
    ROOM_STORY[id] ?? {
      title: name ?? 'Overtime',
      memo: 'Management is watching. (They are not. They left at noon.)',
    }
  );
}

export function dailyMemo(n: number): RoomStory {
  return {
    title: `Daily Loop #${n}`,
    memo: 'Same room for everyone on Earth today. Management calls this "alignment".',
  };
}

export interface Chapter {
  /** Index of the first campaign room in this chapter. */
  readonly start: number;
  readonly title: string;
  readonly lines: readonly string[];
  /** Sprite key shown on the chapter card. */
  readonly sprite: string;
}

export const CHAPTERS: readonly Chapter[] = [
  {
    start: 0,
    title: 'Chapter 1: Clocking Out',
    sprite: 'plate_up_a',
    lines: [
      'The office is full of buttons that say DO NOT STAND HERE.',
      'Standing on them opens doors. Nobody reads the signs anyway.',
    ],
  },
  {
    start: 10,
    title: 'Chapter 2: The Box Situation',
    sprite: 'box',
    lines: [
      'Someone has left cardboard boxes everywhere. They all say GARY.',
      'Nobody knows who Gary is. The boxes are heavy enough to hold a button down. Gary would want this.',
    ],
  },
  {
    start: 17,
    title: 'Chapter 3: Hallway Policy',
    sprite: 'oneway',
    lines: [
      'HR has introduced one-way hallways "to improve flow".',
      'Walk with the arrows. Never against them. There is no going back. HR was very clear.',
    ],
  },
  {
    start: 23,
    title: 'Chapter 4: Mostly for Show',
    sprite: 'emitter',
    lines: [
      'Security has installed laser tripwires. They are "mostly for show".',
      "Dave can't walk into a beam. Boxes, doors and Past Daves block it. Past Daves have signed a waiver.",
    ],
  },
];

export function chapterStartingAt(index: number): Chapter | undefined {
  return CHAPTERS.find((c) => c.start === index);
}

export function chapterOf(index: number): Chapter {
  let found = CHAPTERS[0] as Chapter;
  for (const c of CHAPTERS) if (c.start <= index) found = c;
  return found;
}

export interface Panel {
  readonly text: string;
  /** Sprite keys to show, left to right. */
  readonly sprites: readonly string[];
}

export const INTRO: readonly Panel[] = [
  {
    text: 'Friday. 4:59 PM. Dave from Accounts is one elevator ride away from the weekend.',
    sprites: ['dave', 'elevator'],
  },
  {
    text: 'This morning, Management installed a Time Synergy Device™ to "give everyone more time".',
    sprites: ['device'],
  },
  {
    text: 'It is broken. Every few seconds, the whole office rewinds.',
    sprites: ['clock_rewind'],
  },
  {
    text: 'Each rewind leaves behind a Past Dave who repeats exactly what Dave did. With total confidence.',
    sprites: ['ghost_0', 'ghost_1', 'dave'],
  },
  {
    text: 'Dave cannot leave alone. But Dave is not alone. Dave is a team now.',
    sprites: ['ghost_0', 'dave', 'ghost_1', 'ghost_2'],
  },
];

export const ENDING: readonly Panel[] = [
  {
    text: 'The elevator doors open. Every Dave steps inside. Nobody makes eye contact.',
    sprites: ['ghost_0', 'ghost_1', 'dave', 'ghost_2', 'elevator_open'],
  },
  {
    text: 'Ding. 5:00 PM. Somewhere, a time machine sighs and finally turns itself off.',
    sprites: ['device'],
  },
  {
    text: "It's the weekend, Dave. You did it. All of you did it.",
    sprites: ['dave'],
  },
  {
    text: 'On Monday, Management fixes the Time Synergy Device. It now rewinds lunch. Nobody complains. THE END.',
    sprites: ['box', 'dave'],
  },
];

/** Cards shown the first time an element appears. */
export interface ElementCard {
  readonly id: 'box' | 'oneway' | 'laser';
  readonly room: string;
  readonly title: string;
  readonly text: string;
  readonly sprites: readonly string[];
}

export const ELEMENT_CARDS: readonly ElementCard[] = [
  {
    id: 'box',
    room: 'room-011',
    title: "New: Gary's Boxes",
    text: "Walk into a box to push it. A box holds a button down and stops a door from closing. It won't move if a wall, door, box or Dave is behind it.",
    sprites: ['dave', 'box', 'plate_down_a'],
  },
  {
    id: 'oneway',
    room: 'room-018',
    title: 'New: One-Way Hallways',
    text: "An arrow tile can only be entered moving the way it points, and you can't step off it backwards. Boxes have to obey too.",
    sprites: ['dave', 'oneway', 'oneway'],
  },
  {
    id: 'laser',
    room: 'room-024',
    title: 'New: Security Lasers',
    text: "Dave can't step into a beam. A box, a closed door or a Past Dave standing in its path blocks it. Boxes can be pushed into the beam.",
    sprites: ['emitter', 'beam', 'box'],
  },
];

/** One-liners from the newest Past Dave when a loop begins. Picked deterministically. */
export const QUIPS: readonly string[] = [
  'I have a plan.',
  'Trust the process.',
  "I've done this before. Literally.",
  'Per my last loop...',
  "Let's circle back.",
  "I'm basically you, but earlier.",
  'No regrets. Some regrets.',
  'Synergy!',
  'This is fine.',
  'Just following orders. Yours.',
  "I'm not a ghost. I'm a stakeholder.",
  "Don't look at me. I'm working.",
  'We should do lunch. We did.',
  'Let me take this offline.',
  'I know exactly what I am doing. Exactly.',
  'Running late. In a loop.',
  'Bold of you to assume I have free will.',
  "Same time tomorrow? It's always the same time.",
  'Can I put you on hold? Forever?',
  'Every Dave for himself. Kidding. We are one Dave.',
];

export function quipFor(roomIndex: number, loop: number): string {
  return QUIPS[(roomIndex * 7 + loop * 3) % QUIPS.length] as string;
}

export const BUMP_LINES: readonly string[] = ['Ow.', 'Nope.', 'Wall.', 'Ouch.', 'Hm.'];

/** Result-panel line by stars earned (3 = at par). */
export function resultLine(stars: number): string {
  if (stars >= 3) return 'Management is thrilled. Management is never thrilled.';
  if (stars === 2) return 'Adequate. Like a Tuesday.';
  if (stars === 1) return 'You got out. That is what counts. Mostly.';
  return 'The elevator was starting to worry.';
}

export const LINK_NAMES: Readonly<Record<string, string>> = {
  a: 'yellow',
  b: 'teal',
  c: 'pink',
  d: 'blue',
  e: 'orange',
  f: 'purple',
  g: 'green',
  h: 'red',
};
