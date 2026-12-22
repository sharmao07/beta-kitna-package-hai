import {
  NPCS,
  ALL_INTENTS,
  QUICK_INTENTS,
  INTENT_BOUNDS,
  INTENT_DELTAS,
  MOODS,
} from './npcData.js';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value) {
  return Math.round(Number.isFinite(value) ? value : 0);
}

function hashText(text = '') {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function normalizeText(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/* ------------------------------------------------------------------ */
/*  Intent classification (used for free text)                         */
/* ------------------------------------------------------------------ */

const RUDE_RE =
  /\b(chup|chup kar|shut up|shutup|bakwas|bakwaas|bewakoof|stupid|idiot|nonsense|mind your own|apna kaam kar|kya problem|problem kya hai|dramebaaz|dramebaz|pagal|mental|faltu|get lost|go away|dafa ho|bhaad mein|bhad mein|i hate|hate you|hate this|old aunty|budhi|budha|stop bothering|leave me alone)\b/i;

const BOUNDARY_RE =
  /\b(abhi nahi|abhi toh nahi|abhi to nahi|not now|not right now|later|baad mein|baad me|jab time|time aayega|time aaye|apni speed|apne pace|my own pace|focus|career pe|career par|seekh raha|seekh rahi|learning|bataunga|bataungi|news ho|news aaye|pehle bata|personal|private|please stop|stop asking|mat pooch|mat pucho|mat puchiye|don't ask|no comments|no comment|bas kar|bas karo|enough|kaafi hai|kaafi h|bas itna|no more|i'll tell|when there's news|jab final|final ho|final hua|chhodo|chodo|rehne do|rehne de|not comfortable|uncomfortable|boundary|please don't|mujhe nahi batana|nahi bataunga|nahi bataungi|nahi bata sakta|no thanks|not interested|kyun chahiye|why do you need|why do you want to know|what will you do with|ek hi|sirf ek|pet bhar|pet bhar gaya|bas\b|no\b|nahi\b|na\b)\b/i;

const REDIRECT_RE =
  /\b(aapke|aapki|aapka|aapne|aap|tumhare|tumhara|tumhari|tumne|tum|rohan|beta|car|gaadi|recipe|cooking|chai|khana|paratha|samosa|cat|prep|cricket|garden|tamatar|tomato|honeymoon|advice|salah|sikhaya|experience|meera|rajesh|sharma|sushma|cousin|family|bachpan|school|college|job|kaam|hobby|pasand|favourite|favorite)\b/i;

const WARM_RE =
  /\b(thank|thanks|thank you|shukriya|dhanyavaad|dhanyawad|grateful|proud|kamaal|zabardast|best|love|pyaar|pyar|sweet|kind|care|khayal|sambhal|samajh|achha laga|accha laga|achha lagta|accha lagta|maza aaya|mazaa aaya|respect|appreciate|compliment|sundar|khubsurat|khoobsurat|beautiful|gorgeous|talented|genius|legend|favourite|favorite|dil jeet|dil khush|aapke saath|aapke bina|aapki cooking|aapka khana|aapke haath|aapki saree|aapki energy|aapki baat|aap bahut|aap toh|aap to|you are so|you are the|love your|thanks yaar|ek aur paratha|ek aur katori|aur khaunga|aur khaungi|aur khao|accept|top-class|top class|shandaar|badhiya|mast)\b/i;

const QUESTION_WORD_RE =
  /\b(kya|kaise|kaisa|kaisi|kab|kahan|kaun|kitna|kitni|kyu|kyun|batao|bataiye|batayein|tell me|what|how|when|where|who|why)\b/i;

const OVERSPARE_RE =
  /\b(\d+\s*(lpa|lakh|lakhs|lac|k|ctc|per month|pm)|package|ctc|salary|offer letter|placed|placement|job lag|job mil|company|infosys|tcs|wipro|google|microsoft|amazon|startup|internship|stipend|shaadi|shadi|marriage|rishta|girlfriend|boyfriend|gf|bf|dating|date kar|ladki|ladka|crush|propose|haan ji|haanji|haan bilkul|soch raha|soch rahi|maybe|try kar raha|try kar rahi|plan hai|plan kya hai)\b/i;

const DEFLECT_RE =
  /\b(chai|tea|coffee|samosa|pakora|mausam|weather|barish|rain|garmi|thand|cricket|match|movie|film|serial|tv|netflix|gossip|bachpan|school|college|fest|function|trip|travel|gaadi|traffic|bijli|padosi|saree|decor|lights|photo|selfie|joke|meme|reels|instagram|linkedin|garden|tamatar|tomato|hobby|music|gaana|song|dance|nach|haldi|mehendi|sangeet|food|paneer|dal|kheer|mithai|sweet dish)\b/i;

/**
 * Classify a free-text reply into a gameplay intent.
 * Quick reply buttons send an explicit action, so this is only for typed replies.
 */
export function classifyIntent(rawText = '', npcId = 'meera') {
  const text = normalizeText(rawText);
  if (!text) return 'neutral';

  // Riya is an ally, not an interviewer.
  if (npcId === 'riya') {
    if (RUDE_RE.test(text)) return 'rude';
    if (WARM_RE.test(text)) return 'warm';
    if (/\b(distract\w*|bachao|bacha|save me|help me|nikal\w*|escape|plan)\b/i.test(text)) {
      return 'ally_distract';
    }
    if (/\b(strategy|tip|plan|kaun|who|khatarnak|danger|safe|advice|what should)\b/i.test(text)) {
      return 'ally_tip';
    }
    return 'neutral';
  }

  if (RUDE_RE.test(text)) return 'rude';

  const isQuestion = text.includes('?') || QUESTION_WORD_RE.test(text);
  const aboutThem = REDIRECT_RE.test(text);
  const moneyOrRishta = OVERSPARE_RE.test(text);

  // A question about them / their life is a redirect — unless they are being
  // asked about the player's own package or marriage prospects.
  const asksAboutPlayer = /\b(aapka|aapki|mera|meri|tumhara|tumhari)\s+(package|salary|ctc|shaadi|shadi|rishta|plan|scene)\b/i.test(
    text,
  );
  if (isQuestion && aboutThem && !asksAboutPlayer) return 'redirect';

  // Warmth before overshare: "aapki cooking sabse best" should not be neutral.
  if (WARM_RE.test(text) && !asksAboutPlayer) return 'warm';

  // Explicit refusals / time-boundary statements.
  if (BOUNDARY_RE.test(text)) return 'boundary';

  // Direct questions about the player's package / marriage are "oversharing"
  // bait, even if phrased as a question. The NPC will pounce.
  if (asksAboutPlayer) return 'overshare';

  if (moneyOrRishta) return 'overshare';

  if (DEFLECT_RE.test(text)) return 'deflect';

  return 'neutral';
}

/* ------------------------------------------------------------------ */
/*  Deltas                                                             */
/* ------------------------------------------------------------------ */

const NPC_DELTA_MODS = {
  meera: { battery: -1, interest: 1, trust: 0 },
  rajesh: { battery: 0, interest: 0, trust: 1 },
  sharma: { battery: -1, interest: 1, trust: 0 },
  sushma: { battery: 4, interest: -1, trust: 2 },
  riya: { battery: 2, interest: 0, trust: 1 },
};

const DEFAULT_MOODS = {
  deflect: 'suspicious',
  boundary: 'neutral',
  redirect: 'delighted',
  warm: 'warm',
  neutral: 'neutral',
  overshare: 'delighted',
  rude: 'offended',
  ally_distract: 'delighted',
  ally_tip: 'neutral',
};

function rawFallbackDeltas(intent, npcId) {
  const base = INTENT_DELTAS[intent] || INTENT_DELTAS.neutral;
  const mods = NPC_DELTA_MODS[npcId] || { battery: 0, interest: 0, trust: 0 };
  return {
    batteryDelta: base.battery + mods.battery,
    interestDelta: base.interest + mods.interest,
    trustDelta: base.trust + mods.trust,
  };
}

/**
 * Clamp LLM/deterministic numbers into fair ranges, then apply repetition fatigue.
 */
export function finalizeDeltas(intent, npcId, raw = {}, recentIntents = []) {
  const bounds = INTENT_BOUNDS[intent] || INTENT_BOUNDS.neutral;
  let battery = Number.isFinite(Number(raw.batteryDelta))
    ? Number(raw.batteryDelta)
    : rawFallbackDeltas(intent, npcId).batteryDelta;
  let interest = Number.isFinite(Number(raw.interestDelta))
    ? Number(raw.interestDelta)
    : rawFallbackDeltas(intent, npcId).interestDelta;
  let trust = Number.isFinite(Number(raw.trustDelta))
    ? Number(raw.trustDelta)
    : rawFallbackDeltas(intent, npcId).trustDelta;

  battery = clamp(battery, bounds.battery[0], bounds.battery[1]);
  interest = clamp(interest, bounds.interest[0], bounds.interest[1]);
  trust = clamp(trust, bounds.trust[0], bounds.trust[1]);

  // Repeating the exact same tactic twice in a row gets less effective.
  const history = Array.isArray(recentIntents) ? recentIntents : [];
  const repeated = history.length >= 2 && history.at(-1) === intent && history.at(-2) === intent;
  if (repeated && intent !== 'ally_tip') {
    if (interest < 0) interest *= 0.5;
    if (trust > 0) trust *= 0.65;
  }

  if (npcId === 'riya') {
    interest = 0;
    battery = clamp(battery, 0, 8);
    trust = clamp(trust, 0, 14);
  }

  // Sushma's love language is food: accepting it should always feel good.
  if (npcId === 'sushma' && intent === 'warm') {
    battery = clamp(Math.max(battery, 7), 0, 9);
  }

  return {
    batteryDelta: round(battery),
    interestDelta: round(interest),
    trustDelta: round(trust),
  };
}

/* ------------------------------------------------------------------ */
/*  Offline comedy engine                                              */
/* ------------------------------------------------------------------ */

function allyTip(req) {
  const interests = req?.state?.interests || {};
  const ranked = Object.entries(interests)
    .filter(([id, value]) => id !== 'riya' && NPCS[id] && Number.isFinite(Number(value)))
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  const [topId, topValue] = ranked[0] || [];

  if (!topId || Number(topValue) < 30) {
    return 'Everyone is calm right now. Go talk kindly to someone — you need at least one warm bond before dinner to truly win.';
  }

  const tips = {
    meera: 'Ask her about Rohan’s CAT prep or praise her chai. The salary package question will cool right down.',
    rajesh: 'Ask about his new car or his wedding story. He will happily talk about himself for ten minutes.',
    sharma: 'Ask him for career advice or praise his son. Do not bruise that ego.',
    sushma: 'Accept her food or ask for her recipe. She is safe — and she will recharge your social battery.',
  };
  const topNpc = NPCS[topId];
  return `The biggest heat right now is ${topNpc.shortName} (${Math.round(Number(topValue))}%). ${tips[topId] || 'Change the subject fast.'}`;
}

/**
 * Deterministic, offline "comedy engine" used when no AI key is configured.
 * It returns the same shape as the LLM route so the frontend doesn't care.
 */
export function fallbackReply(req = {}) {
  const npcId = NPCS[req.npcId] ? req.npcId : 'meera';
  const npc = NPCS[npcId];
  const action = ALL_INTENTS.includes(req.action) ? req.action : null;
  const intent = action && action !== 'neutral' ? action : classifyIntent(req.userText, npcId);
  const history = Array.isArray(req?.state?.recentIntents) ? req.state.recentIntents : [];
  const recentForNpc = history.filter((entry) => !entry.npcId || entry.npcId === npcId);
  const recentIntents = recentForNpc.map((entry) => (typeof entry === 'string' ? entry : entry.intent));

  let lines = npc.fallback?.[intent];
  if (!Array.isArray(lines) || lines.length === 0) lines = npc.fallback?.neutral || ['Hmm… achha, achha.'];
  const turn = Number(req?.state?.turn) || 0;
  const sameCount = recentIntents.filter((item) => item === intent).length;
  const variant = (hashText(String(req.userText || '')) + turn + sameCount * 2) % lines.length;
  let reply = lines[variant];

  if (npcId === 'riya' && intent === 'ally_tip') {
    reply = allyTip(req);
  }

  const raw = rawFallbackDeltas(intent, npcId);
  const deltas = finalizeDeltas(intent, npcId, raw, recentIntents);

  return {
    reply,
    mood: DEFAULT_MOODS[intent] || 'neutral',
    ...deltas,
    intent,
    source: 'fallback',
  };
}

/* ------------------------------------------------------------------ */
/*  LLM output normalization                                           */
/* ------------------------------------------------------------------ */

function cleanReplyText(raw) {
  if (typeof raw !== 'string') return '';
  let text = raw
    .replace(/```(?:json)?/gi, '')
    .replace(/[*_`#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Strip a leading "Meera Aunty:" speaker label if the model adds one.
  text = text.replace(/^(meera aunty|rajesh uncle|shaadi uncle|sharma ji|sushma aunty|khana aunty|riya|cousin riya)\s*:\s*/i, '');
  text = text.replace(/^["“]|["”]$/g, '').trim();
  if (!text) return '';
  const words = text.split(/\s+/);
  if (words.length > 42) text = `${words.slice(0, 42).join(' ')}…`;
  if (text.length > 280) text = `${text.slice(0, 277).trimEnd()}…`;
  return text;
}

/**
 * Validate and clamp raw LLM JSON into a safe game action.
 * Returns null if the reply text itself is unusable (caller should use fallback).
 */
export function normalizeAIResult(raw, ctx = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const npcId = NPCS[ctx.npcId] ? ctx.npcId : 'meera';
  const intent = ALL_INTENTS.includes(ctx.intent) ? ctx.intent : 'neutral';
  const reply = cleanReplyText(raw.reply);
  if (!reply) return null;

  const mood = MOODS.includes(raw.mood) ? raw.mood : DEFAULT_MOODS[intent] || 'neutral';
  const history = Array.isArray(ctx.recentIntents) ? ctx.recentIntents : [];
  const deltas = finalizeDeltas(
    intent,
    npcId,
    {
      batteryDelta: raw.batteryDelta,
      interestDelta: raw.interestDelta,
      trustDelta: raw.trustDelta,
    },
    history,
  );

  return {
    reply,
    mood,
    ...deltas,
    intent,
    source: 'ai',
  };
}

/** Safely extract a JSON object from a model response that may be fenced or chatty. */
export function extractJsonObject(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

export { DEFAULT_MOODS, QUICK_INTENTS };
