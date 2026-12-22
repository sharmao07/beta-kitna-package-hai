export const GAME = {
  /** How long the family function lasts before dinner is announced (seconds). */
  DURATION: 210,
  BATTERY_START: 100,
  BATTERY_MAX: 100,
  WARM_TRUST: 55,
  RESOLVE_INTEREST: 12,
  SWARM_THRESHOLD: 92,
  SWARM_INTEREST_RESET: 62,
  SWARM_BACKUP_ADD: 8,
  SWARM_BATTERY_COST: 8,
  FAKE_CALL_BATTERY: 2,
  STEP_AWAY_COST: 3,
  BALCONY_BREATH_BATTERY: 18,
  SAMOSA_BATTERY: 8,
  DOG_BATTERY: 8,
  INTERACT_RANGE: 2.75,
  PLAYER_HEIGHT: 1.65,
  PLAYER_SPEED: 3.35,
  TOUCH_SPEED: 0.9,
};

/** Starting interest ("how badly they want to grill you"). */
export const INITIAL_INTERESTS = {
  meera: 52,
  rajesh: 42,
  sharma: 38,
  sushma: 16,
  riya: 0,
};

/** Starting trust. Everyone starts at zero except Riya, who already likes you a little. */
export const INITIAL_TRUST = {
  meera: 12,
  rajesh: 14,
  sharma: 8,
  sushma: 22,
  riya: 12,
};

export const AI_BADGE = {
  ai: { label: 'AI relatives: LIVE', tone: 'live' },
  connecting: { label: 'AI relatives: thinking…', tone: 'thinking' },
  offline: { label: 'AI relatives: offline comedy engine', tone: 'offline' },
};

export const MODES = {
  classic: {
    id: 'classic',
    label: 'Family Dinner',
    kicker: '3:30 · 1 BOND',
    desc: 'Classic function. Cool the room, build one warm bond, make it to dinner.',
    duration: GAME.DURATION,
    requiredBonds: 1,
    swarmThreshold: GAME.SWARM_THRESHOLD,
    heatBonus: 0,
    fakeCallAllowed: true,
    batteryStart: GAME.BATTERY_START,
  },
  chaos: {
    id: 'chaos',
    label: 'Shaadi Chaos',
    kicker: '2:30 · 2 BONDS',
    desc: 'Hotter room, faster swarms (80+), and you need two warm bonds to win.',
    duration: 150,
    requiredBonds: 2,
    swarmThreshold: 80,
    heatBonus: 12,
    fakeCallAllowed: true,
    batteryStart: 92,
  },
  daily: {
    id: 'daily',
    label: 'Daily Function',
    kicker: 'TODAY’S TWIST',
    desc: 'One seeded twist shared by everyone today. Come back tomorrow for a new one.',
    duration: 180,
    requiredBonds: 1,
    swarmThreshold: 86,
    heatBonus: 4,
    fakeCallAllowed: true,
    batteryStart: GAME.BATTERY_START,
  },
};

const DAILY_TWISTS = [
  { id: 'meera_hot', label: 'Meera Extra Sharp', desc: 'Meera starts at +22 interest.', apply: (r) => { r.npcHeat = { meera: 22 }; } },
  { id: 'no_call', label: 'No Fake Call', desc: 'Mummy ji’s phone is actually off tonight.', apply: (r) => { r.fakeCallAllowed = false; } },
  { id: 'express', label: 'Express Dinner', desc: 'Only 2:30 on the clock. Move fast.', apply: (r) => { r.duration = 150; } },
  { id: 'swarm_80', label: 'Whisper Network', desc: 'Swarm triggers at 80 interest instead of 92.', apply: (r) => { r.swarmThreshold = 80; } },
  { id: 'double_bond', label: 'High Standards', desc: 'Form two warm bonds before dinner.', apply: (r) => { r.requiredBonds = 2; } },
  { id: 'tired_start', label: 'Long Commute', desc: 'You arrived already at 84% social battery.', apply: (r) => { r.batteryStart = 84; } },
];

export function getTodayKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getModeRules(modeId = 'classic', date = new Date()) {
  const base = MODES[modeId] || MODES.classic;
  const rules = {
    ...base,
    twistLabel: null,
    twistDesc: null,
    npcHeat: {},
    dateKey: getTodayKey(date),
  };
  if (base.id === 'daily') {
    let hash = 0;
    for (let i = 0; i < rules.dateKey.length; i += 1) {
      hash = (hash * 31 + rules.dateKey.charCodeAt(i)) >>> 0;
    }
    const twist = DAILY_TWISTS[hash % DAILY_TWISTS.length];
    twist.apply(rules);
    rules.twistLabel = twist.label;
    rules.twistDesc = twist.desc;
    rules.kicker = twist.label.toUpperCase();
  }
  return rules;
}
