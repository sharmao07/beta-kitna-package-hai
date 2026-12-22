#!/usr/bin/env node
/**
 * Collect every built-in spoken line (openings + offline comedy-engine replies)
 * so scripts/generate_chotu_voices.py can pre-render them with Chotu-TTS.
 *
 * Usage: node scripts/export_voice_lines.mjs > scripts/voice-lines.json
 */
import { createHash } from 'node:crypto';
import { NPCS, ALL_NPC_IDS } from '../src/shared/npcData.js';

const VOICE_MAP = {
  meera: 'af_bella',
  rajesh: 'am_fenrir',
  sharma: 'bm_lewis',
  sushma: 'af_heart',
  riya: 'af_nicole',
};

const lines = [];
const seen = new Set();

function add(npcId, text) {
  if (typeof text !== 'string' || !text.trim()) return;
  const key = `${npcId}|${text}`;
  if (seen.has(key)) return;
  seen.add(key);
  const id = createHash('sha1').update(key).digest('hex').slice(0, 12);
  lines.push({ npcId, text, key, file: `${npcId}-${id}.mp3` });
}

for (const npcId of ALL_NPC_IDS) {
  const npc = NPCS[npcId];
  for (const field of ['opening', 'openingResolved', 'reengage', 'resolvedRepeat']) {
    add(npcId, npc[field]);
  }
  for (const replies of Object.values(npc.fallback || {})) {
    for (const text of replies || []) add(npcId, text);
  }
}

// Riya's "everyone is calm" strategy line is generated in aiEngine.allyTip()
// rather than stored in npcData. Keep this string in sync with allyTip().
add(
  'riya',
  'Abhi sab shant hain. Kisi ek se dil se baat kar lo — dinner tak ek warm bond chahiye, warna bas survive karke nikal jaoge.',
);

process.stdout.write(`${JSON.stringify({ voices: VOICE_MAP, lines }, null, 2)}\n`);
