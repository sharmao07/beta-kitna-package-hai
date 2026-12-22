import { NPCS, ALL_INTENTS, INTENT_BOUNDS } from '../src/shared/npcData.js';
import {
  fallbackReply,
  normalizeAIResult,
  extractJsonObject,
  clamp,
} from '../src/shared/aiEngine.js';
import { buildAuntyPrompt } from '../src/shared/prompt.js';

export const config = { maxDuration: 15 };

const REMOTE_TIMEOUT_MS = 8500;

/* ------------------------------------------------------------------ */
/*  Provider configuration                                             */
/* ------------------------------------------------------------------ */

export function getProviderConfig(env = process.env) {
  const type = String(env.AI_PROVIDER || '').toLowerCase();
  const geminiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  const customKey = env.AI_API_KEY;
  const customBase = env.AI_BASE_URL;

  const make = (kind) => {
    if (kind === 'gemini') {
      if (!geminiKey) return null;
      return {
        type: 'gemini',
        apiKey: geminiKey,
        model: env.GEMINI_MODEL || env.AI_MODEL || 'gemini-2.5-flash',
      };
    }
    if (kind === 'custom') {
      if (!customKey || !customBase) return null;
      return {
        type: 'custom',
        apiKey: customKey,
        baseUrl: customBase.replace(/\/+$/, ''),
        model: env.AI_MODEL || 'gpt-4o-mini',
      };
    }
    if (kind === 'openai') {
      if (!env.OPENAI_API_KEY) return null;
      return {
        type: 'openai',
        apiKey: env.OPENAI_API_KEY,
        baseUrl: (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
        model: env.OPENAI_MODEL || env.AI_MODEL || 'gpt-4o-mini',
      };
    }
    if (kind === 'groq') {
      if (!env.GROQ_API_KEY) return null;
      return {
        type: 'groq',
        apiKey: env.GROQ_API_KEY,
        baseUrl: 'https://api.groq.com/openai/v1',
        model: env.GROQ_MODEL || env.AI_MODEL || 'openai/gpt-oss-120b',
      };
    }
    if (kind === 'openrouter') {
      if (!env.OPENROUTER_API_KEY) return null;
      return {
        type: 'openrouter',
        apiKey: env.OPENROUTER_API_KEY,
        baseUrl: 'https://openrouter.ai/api/v1',
        model: env.OPENROUTER_MODEL || env.AI_MODEL || 'openai/gpt-4o-mini',
      };
    }
    return null;
  };

  // Explicit provider selection wins.
  if (type) {
    const explicit = make(type);
    if (explicit) return explicit;
  }

  // Otherwise pick the first configured provider in this order.
  for (const kind of ['custom', 'gemini', 'openai', 'groq', 'openrouter']) {
    const cfg = make(kind);
    if (cfg) return cfg;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Model calls                                                        */
/* ------------------------------------------------------------------ */

function cleanModelContent(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

async function callOpenAICompatible(cfg, prompt) {
  const baseBody = {
    model: cfg.model,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
    temperature: 0.85,
    max_tokens: 700,
    ...(cfg.model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
  };
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  if (cfg.type === 'openrouter') {
    headers['HTTP-Referer'] = 'https://beta-kitna-package-hai.vercel.app/';
    headers['X-Title'] = 'Beta, Kitna Package Hai?';
  }

  const doFetch = async (withJsonMode) => {
    const body = withJsonMode
      ? { ...baseBody, response_format: { type: 'json_object' } }
      : baseBody;
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REMOTE_TIMEOUT_MS),
    });
    return res;
  };

  let res = await doFetch(true);
  // Some OpenAI-compatible hosts/models reject response_format. Retry once without it.
  if (!res.ok && [400, 404, 422].includes(res.status)) {
    res = await doFetch(false);
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`${cfg.type} HTTP ${res.status}: ${detail.slice(0, 220)}`);
  }
  const data = await res.json();
  const message = data?.choices?.[0]?.message;
  const content = cleanModelContent(message?.content);
  if (!content) throw new Error('Model returned empty content');
  return content;
}

async function callGemini(cfg, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cfg.model,
  )}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cfg.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt.system }] },
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 300,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(REMOTE_TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`gemini HTTP ${res.status}: ${detail.slice(0, 220)}`);
  }
  const data = await res.json();
  const content = (data?.candidates?.[0]?.content?.parts || [])
    .map((part) => part?.text || '')
    .join('');
  if (!content) throw new Error('Gemini returned empty content');
  return content;
}

/* ------------------------------------------------------------------ */
/*  Request sanitising                                                 */
/* ------------------------------------------------------------------ */

function sanitiseRequest(body = {}) {
  const npcId = NPCS[body.npcId] ? body.npcId : 'meera';
  const userText = String(body.userText || '').slice(0, 280);
  const action = ALL_INTENTS.includes(body.action) ? body.action : null;
  const rawState = body.state && typeof body.state === 'object' ? body.state : {};
  const npcState = rawState.npc && typeof rawState.npc === 'object' ? rawState.npc : rawState;
  const battery = clamp(Number(rawState.battery) || 0, 0, 100);
  const interest = clamp(Number(npcState.interest) || 0, 0, 100);
  const trust = clamp(Number(npcState.trust) || 0, 0, 100);

  const interests = {};
  if (rawState.interests && typeof rawState.interests === 'object') {
    for (const id of Object.keys(NPCS)) {
      if (Number.isFinite(Number(rawState.interests[id]))) {
        interests[id] = clamp(Number(rawState.interests[id]), 0, 100);
      }
    }
  }

  const recentIntents = (Array.isArray(rawState.recentIntents) ? rawState.recentIntents : [])
    .slice(-8)
    .map((entry) => {
      if (typeof entry === 'string') return { intent: entry, npcId };
      if (entry && typeof entry.intent === 'string') {
        return {
          intent: ALL_INTENTS.includes(entry.intent) ? entry.intent : 'neutral',
          npcId: NPCS[entry.npcId] ? entry.npcId : npcId,
        };
      }
      return null;
    })
    .filter(Boolean);

  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((entry) => entry && (entry.role === 'npc' || entry.role === 'player') && typeof entry.text === 'string')
    .slice(-6)
    .map((entry) => ({ role: entry.role, text: entry.text.slice(0, 220) }));

  const gossip = (Array.isArray(rawState.gossip) ? rawState.gossip : [])
    .filter((entry) => entry && typeof entry.summary === 'string')
    .slice(-4)
    .map((entry) => ({
      npcId: NPCS[entry.npcId] ? entry.npcId : null,
      kind: String(entry.kind || 'note').slice(0, 24),
      summary: String(entry.summary).slice(0, 120),
    }));

  return {
    npcId,
    userText,
    action,
    state: {
      battery,
      npc: { interest, trust },
      interests,
      recentIntents,
      gossip,
      turn: clamp(Number(rawState.turn) || 0, 0, 100),
    },
    history,
  };
}

/* ------------------------------------------------------------------ */
/*  Core handler (also used by the local server)                       */
/* ------------------------------------------------------------------ */

export async function generateAuntyResponse(body = {}, env = process.env) {
  const req = sanitiseRequest(body);
  const prompt = buildAuntyPrompt(req);
  const offline = () => ({ ...fallbackReply(req), engine: 'offline' });
  const cfg = getProviderConfig(env);

  if (!cfg) return offline();

  try {
    const content =
      cfg.type === 'gemini'
        ? await callGemini(cfg, prompt)
        : await callOpenAICompatible(cfg, prompt);
    const parsed = extractJsonObject(content);
    const recentForNpc = req.state.recentIntents
      .filter((entry) => entry.npcId === req.npcId)
      .map((entry) => entry.intent);
    const normalized = normalizeAIResult(parsed, {
      npcId: req.npcId,
      intent: prompt.intent,
      recentIntents: recentForNpc,
    });
    if (!normalized) throw new Error('Model reply was missing a usable "reply" string');
    return { ...normalized, engine: cfg.type, model: cfg.model };
  } catch (error) {
    // Never show a broken screen to a player: degrade to the offline comedy engine.
    console.warn(`[aunty] ${cfg.type} failed (${error?.message || error}); using offline engine.`);
    return {
      ...offline(),
      notice: 'The AI relative needed a chai break — local comedy engine stepped in.',
    };
  }
}

/** Vercel / Node serverless entrypoint. */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method === 'GET') {
    // Safe status probe for the UI badge (never exposes keys).
    const cfg = getProviderConfig();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      live: Boolean(cfg),
      engine: cfg ? cfg.type : 'offline',
      model: cfg ? cfg.model : null,
    });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
  }
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Missing JSON body' });
    return;
  }
  if (JSON.stringify(body).length > 24_000) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  try {
    const result = await generateAuntyResponse(body);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(result);
  } catch (error) {
    // generateAuntyResponse should never throw, but guard the function boundary anyway.
    console.error('[aunty] unexpected error', error);
    res.status(200).json({
      reply: 'Arre, lagta hai bijli chali gayi. Phir se bolo na, beta?',
      mood: 'neutral',
      batteryDelta: -2,
      interestDelta: 0,
      trustDelta: 0,
      intent: 'neutral',
      source: 'fallback',
      engine: 'offline',
    });
  }
}

export { INTENT_BOUNDS };
