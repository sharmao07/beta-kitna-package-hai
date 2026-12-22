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
