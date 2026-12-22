import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GAME, INITIAL_INTERESTS, INITIAL_TRUST, AI_BADGE, getModeRules, getTodayKey } from './config.js';
import { ROOM, NPC_POSITIONS, DOG_POSITION, buildRoom, isWalkable } from './room.js';
import {
  createRelative,
  setRelativeMood,
  setRelativeTalking,
  updateRelative,
  createDog,
  updateDog,
} from './characterModels.js';
import { AudioEngine } from './audio.js';
import { NPCS, MAIN_NPC_IDS, ALL_NPC_IDS, ALL_INTENTS, MOODS } from '../shared/npcData.js';
import { fallbackReply, classifyIntent } from '../shared/aiEngine.js';
import * as UI from './ui.js';

const $ = UI.$;
const clamp = UI.clamp;

const PREFS_KEY = 'bkp-prefs-v1';
const BEST_KEY = 'bkp-best-v1';
const BADGES_KEY = 'bkp-badges-v1';
const DAILY_KEY = 'bkp-daily-v1';
const START_MOODS = { meera: 'suspicious', rajesh: 'delighted', sharma: 'delighted', sushma: 'warm', riya: 'warm' };
const TURN_MOODS = {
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
const SPAWN = { x: 0, z: 3.95, yaw: 0, pitch: -0.04 };
const PLAYER_RADIUS = 0.28;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode / quota — never break the game for a preference */
  }
}

function shortestAngle(from, to) {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

async function fetchJsonWithTimeout(url, options = {}, ms = 11000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export class Game {
  constructor() {
    this.isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lowPower = this.isTouch || (navigator.hardwareConcurrency || 8) <= 4;
    this.audio = new AudioEngine();

    const prefs = readJson(PREFS_KEY, {});
    this.muted = Boolean(prefs.muted);
    this.voiceOn = prefs.voice !== false;
    this.audio.muted = this.muted;

    this.dom = {};
    this.phase = 'loading';
    this.paused = false;
    this.pausedFrom = 'playing';
    this.pointerLocked = false;
    this.ignoreUnlockUntil = 0;
    this.prefersPointerLock = false;
    this.lastLockAttempt = 0;
    this.keys = new Set();
    this.drag = { active: false, id: null, x: 0, y: 0, moved: false };
    this.touch = { moveId: null, cx: 0, cy: 0, dx: 0, dy: 0, lookId: null, lx: 0, ly: 0 };
    this.cameraShake = 0;
    this.bobPhase = 0;
    this.time = 0;
    this.elapsed = 0;
    this.lastFrame = 0;
    this.aiStatus = 'offline';
    this.aiInfo = { live: false, engine: 'offline', model: null };
    this.menuCamPos = new THREE.Vector3(0.9, 1.78, 3.65);
    this.menuCamLook = new THREE.Vector3(0.3, 1.3, -1.4);
    this.camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.05, 60);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(SPAWN.x, GAME.PLAYER_HEIGHT, SPAWN.z);
    this.player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: SPAWN.pitch };
    this.tmpVec = new THREE.Vector3();
    this.candidate = null;
    this.pendingEndTimer = null;
    this.busyFrame = false;

    this.mode = 'classic';
    this.activeRules = getModeRules(this.mode);
    this.roomGossip = [];
    this.resetRun();
  }

  /* ================================================================== */
  /*  Boot + world                                                       */
  /* ================================================================== */

  init() {
    this.cacheDom();
    this.setupRenderer();
    this.setupWorld();
    this.setupPost();
    this.cacheUiRefs();
    this.bindEvents();
    this.applyPrefsToUi();
    this.showMenu();
    this.resize();
    this.probeAi();
    this.lastFrame = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
    this.hideLoading();
    window.__game = this;
  }

  cacheDom() {
    const ids = [
      'game-canvas', 'tag-layer', 'hud', 'timer-card', 'timer-text', 'timer-fill', 'hud-ai-badge',
      'fake-call-btn', 'fake-call-count', 'voice-btn', 'mute-btn', 'pause-btn', 'battery-panel',
      'battery-status', 'battery-value', 'battery-fill', 'battery-hint', 'objective-list', 'resolved-count',
      'heat-list', 'toast-stack', 'interact-prompt', 'interact-key', 'interact-prompt-text', 'look-hint',
      'crosshair', 'dialogue', 'dialogue-panel', 'dlg-avatar', 'dlg-name', 'dlg-role', 'dlg-interest-fill',
      'dlg-interest-value', 'dlg-trust-fill', 'dlg-trust-value', 'dlg-source', 'dlg-player-line', 'dlg-reply',
      'dlg-thinking', 'dlg-thinking-text', 'dlg-deltas', 'quick-replies', 'dialogue-form', 'dialogue-input',
      'dialogue-send', 'step-away-btn', 'fake-call', 'fake-call-time', 'pause-overlay', 'resume-btn',
      'pause-restart-btn', 'pause-menu-btn', 'end-screen', 'end-petals', 'end-eyebrow', 'end-stamp', 'end-title',
      'end-subtitle', 'end-desc', 'end-last-words', 'end-stats', 'replay-btn', 'share-btn', 'end-menu-btn',
      'end-foot', 'menu', 'start-btn', 'menu-cast', 'menu-ai-badge', 'menu-sound-btn', 'menu-best',
      'touch-controls', 'touch-stick', 'touch-knob', 'touch-look', 'touch-interact', 'touch-interact-text',
      'loading', 'loading-text',
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) console.warn(`[game] missing element #${id}`);
      this.dom[id] = el;
    }
  }

  setupRenderer() {
    const canvas = this.dom['game-canvas'];
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.lowPower,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupWorld() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x201314);
    this.scene.fog = new THREE.Fog(0x2b1917, 15, 38);

    const hemi = new THREE.HemisphereLight(0xffe2bd, 0x3d211b, 0.85);
    this.scene.add(hemi);
    this.scene.add(new THREE.AmbientLight(0x5a3328, 0.45));

    const key = new THREE.DirectionalLight(0xffc58f, 1.55);
    key.position.set(-5.5, 6.2, 4.2);
    key.target.position.set(0.5, 0.8, -1.2);
    key.castShadow = true;
    const shadowSize = this.lowPower ? 512 : 1536;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.0012;
    key.shadow.normalBias = 0.025;
    this.scene.add(key, key.target);

    // Cool rim from the balcony side so the room has some depth.
    const rim = new THREE.DirectionalLight(0x8aa4ff, 0.55);
    rim.position.set(-8, 4, -2);
    rim.target.position.set(0, 1.2, 0.5);
    this.scene.add(rim, rim.target);

    this.room = buildRoom(this.scene);

    this.models = {};
    this.npcColliders = [];
    for (const id of ALL_NPC_IDS) {
      const def = NPCS[id];
      const pos = NPC_POSITIONS[id];
      const model = createRelative(def);
      const group = model.group;
      group.position.set(pos.x, 0, pos.z);
      group.rotation.y = Math.atan2(SPAWN.x - pos.x, SPAWN.z - pos.z);
      this.scene.add(group);
      this.models[id] = model;
      this.npcColliders.push({ id, x: pos.x, z: pos.z, r: 0.44 });
    }

    this.dog = createDog();
    this.dog.group.position.set(DOG_POSITION.x, 0, DOG_POSITION.z);
    this.dog.group.rotation.y = 0.9;
    this.scene.add(this.dog.group);

    this.camera.position.set(SPAWN.x, GAME.PLAYER_HEIGHT, SPAWN.z);
    this.camera.rotation.set(SPAWN.pitch, SPAWN.yaw, 0, 'YXZ');
  }

  setupPost() {
    const useBloom = !this.reducedMotion && !this.isTouch && (navigator.hardwareConcurrency || 8) > 4;
    this.bloomEnabled = useBloom;
    if (!useBloom) return;
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.3,
      0.48,
      1.02,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  cacheUiRefs() {
    this.dom.menuCast = this.dom['menu-cast'];
    UI.setupMenuCast(this.dom.menuCast);
    this.heatRows = UI.setupHeatList(this.dom['heat-list']);
    this.tags = UI.setupTags(this.dom['tag-layer']);
    this.bubbleUntil = {};
    this.bubbleText = {};
  }

  hideLoading() {
    const el = this.dom.loading;
    if (!el) return;
    el.classList.add('is-done');
    window.setTimeout(() => el.classList.add('is-hidden'), 650);
  }

  bodyClass(...names) {
    const all = ['is-menu', 'is-playing', 'is-dialog', 'is-ended', 'is-touch', 'is-paused'];
    for (const name of all) document.body.classList.toggle(name, names.includes(name));
  }

  /* ================================================================== */
  /*  Preferences + AI probe                                             */
  /* ================================================================== */

  savePrefs() {
    writeJson(PREFS_KEY, { muted: this.muted, voice: this.voiceOn });
  }

  applyPrefsToUi() {
    this.audio.setMuted?.(this.muted);
    if (this.dom['menu-sound-btn']) this.dom['menu-sound-btn'].textContent = `Sound: ${this.muted ? 'off' : 'on'}`;
    if (this.dom['mute-btn']) this.dom['mute-btn'].setAttribute('aria-pressed', String(!this.muted));
    if (this.dom['voice-btn']) this.dom['voice-btn'].setAttribute('aria-pressed', String(this.voiceOn));
  }

  toggleSound(force) {
    this.muted = typeof force === 'boolean' ? force : !this.muted;
    this.audio.setMuted(this.muted);
    this.applyPrefsToUi();
    this.savePrefs();
    if (!this.muted) {
      this.audio.unlock?.();
      if (!this.audio.ambientStarted) this.audio.startAmbient?.();
      this.audio.click?.();
    }
  }

  toggleVoice() {
    this.voiceOn = !this.voiceOn;
    if (!this.voiceOn) this.audio.stopSpeaking?.();
    this.applyPrefsToUi();
    this.savePrefs();
    this.audio.click?.();
    UI.showToast(this.dom['toast-stack'], this.voiceOn ? 'Voice-over <b>on</b> · Chotu-TTS' : 'Voice-over <b>off</b>', {
      kind: 'teal', icon: '♪', duration: 2000,
    });
  }

  setAiBadge(status, engine = 'offline', model = null) {
    const live = status === 'live';
    const badge = live ? AI_BADGE.ai : AI_BADGE.offline;
    const label = live ? `AI relatives: LIVE · ${engine}` : badge.label;
    for (const key of ['menu-ai-badge', 'hud-ai-badge']) {
      const el = this.dom[key];
      if (!el) continue;
      el.dataset.tone = badge.tone;
      const text = el.querySelector('.ai-badge__text');
      if (text) text.textContent = label;
      el.title = live
        ? `Live LLM replies via ${engine}${model ? ` (${model})` : ''}. Keys stay on the server.`
        : 'No AI key is configured on the server, so relatives use the built-in offline comedy engine. Replies and meters still work!';
    }
  }

  async probeAi() {
    try {
      const info = await fetchJsonWithTimeout('/api/aunty', { headers: { Accept: 'application/json' } }, 5000);
      if (info && info.ok) {
        this.aiInfo = info;
        this.setAiBadge(info.live ? 'live' : 'offline', info.engine || 'offline', info.model);
        return;
      }
    } catch {
      /* static hosting or offline: the client-side comedy engine takes over */
    }
    this.aiInfo = { live: false, engine: 'offline', model: null };
    this.setAiBadge('offline');
  }

  /* ================================================================== */
  /*  Run state                                                          */
  /* ================================================================== */

  resetRun() {
    this.activeRules = getModeRules(this.mode || 'classic');
    const r = this.activeRules;
    this.battery = r.batteryStart ?? GAME.BATTERY_START;
    this.interests = { ...INITIAL_INTERESTS };
    for (const id of MAIN_NPC_IDS) {
      const extra = (r.heatBonus || 0) + (r.npcHeat?.[id] || 0);
      if (extra) this.interests[id] = clamp(this.interests[id] + extra, 0, Math.max(20, (r.swarmThreshold || GAME.SWARM_THRESHOLD) - 6));
    }
    this.trust = { ...INITIAL_TRUST };
    this.bonded = Object.fromEntries(ALL_NPC_IDS.map((id) => [id, false]));
    this.timeLeft = r.duration || GAME.DURATION;
    this.elapsed = 0;
    this.fakeCallUsed = r.fakeCallAllowed === false;
    this.fakeCall = { active: false, endsAt: 0 };
    this.balconyUsed = false;
    this.samosaUsed = false;
    this.dogUsed = false;
    this.distractUsed = false;
    this.history = Object.fromEntries(ALL_NPC_IDS.map((id) => [id, []]));
    this.recentIntents = [];
    this.roomGossip = [];
    this.turnByNpc = Object.fromEntries(ALL_NPC_IDS.map((id) => [id, 0]));
    this.dialogueNpc = null;
    this.dialogueBusy = false;
    this.dialogueSeq = 0;
    this.runId = (this.runId || 0) + 1;
    this.swarmLockUntil = 0;
    this.lastReply = null;
    this.result = null;
    this.noticeShown = false;
    this.stats = { talks: 0, swarms: 0, distractions: 0, recharges: 0, stepAways: 0, aiTurns: 0, fallbackTurns: 0 };
    this.player = { ...SPAWN };
    this.candidate = null;
    this.cameraShake = 0;
    this.bobPhase = 0;
    this.movingAmount = 0;
    this.viewEase = null;
    this.bubbleUntil = {};
    this.bubbleText = {};
    this.keys?.clear?.();
    this.touch.dx = 0;
    this.touch.dy = 0;
    if (this.pendingEndTimer) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }
    if (this.models) {
      for (const id of ALL_NPC_IDS) {
        const model = this.models[id];
        setRelativeMood(model, START_MOODS[id] || 'neutral');
        model.talkTime = 0;
      }
    }
  }

  /* ================================================================== */
  /*  Phase transitions                                                  */
  /* ================================================================== */

  startRun() {
    this.audio.unlock?.();
    this.audio.startAmbient?.();
    this.audio.setBalconyMode?.(false);
    this.audio.duckMusic?.(false);
    this.resetRun();
    this.phase = 'playing';
    this.paused = false;

    this.dom.menu?.classList.add('is-hidden');
    this.dom['end-screen']?.classList.add('is-hidden');
    this.dom['pause-overlay']?.classList.add('is-hidden');
    this.dom['fake-call']?.classList.add('is-hidden');
    this.dom['fake-call']?.classList.remove('is-leaving');
    this.dom.dialogue?.classList.add('is-hidden');
    this.dom.hud?.classList.remove('is-hidden');
    this.dom.crosshair?.classList.remove('is-hidden');
    this.dom['dialogue-panel']?.classList.remove('is-thinking');
    UI.scatterPetals(this.dom['end-petals'], false);
    this.bodyClass('is-playing', ...(this.isTouch ? ['is-touch'] : []));
    if (this.isTouch) this.dom['touch-controls']?.classList.remove('is-hidden');

    this.applyCameraFromPlayer();
    this.lastFrame = performance.now();
    this.renderHud(true);
    this.updatePromptAndCrosshair();

    const now = performance.now();
    for (const id of ALL_NPC_IDS) this.setBubble(id, NPCS[id].bubble, 5600, now);
    UI.showToast(
      this.dom['toast-stack'],
      '<b>Dinner bell in 3½ minutes.</b> Survive the questions.',
      { kind: 'info', icon: '✦', duration: 5200 },
    );
    window.setTimeout(() => {
      if (this.phase === 'playing' && this.elapsed < 9) {
        UI.showToast(
          this.dom['toast-stack'],
          'Build <b>one warm bond</b> (trust 55+) — or at least cool everyone down.',
          { kind: 'teal', icon: '♥', duration: 5600 },
        );
      }
    }, 2400);

    if (!this.isTouch) this.requestLock(true);
  }

  showMenu() {
    this.phase = 'menu';
    this.paused = false;
    this.runId = (this.runId || 0) + 1;
    this.dialogueSeq += 1;
    this.audio.stopSpeaking?.();
    this.audio.setBalconyMode?.(false);
    this.audio.duckMusic?.(false);
    this.resetRun();
    UI.scatterPetals(this.dom['end-petals'], false);

    for (const key of ['hud', 'dialogue', 'fake-call', 'pause-overlay', 'end-screen', 'touch-controls', 'crosshair', 'interact-prompt', 'look-hint']) {
      this.dom[key]?.classList.add('is-hidden');
    }
    this.dom['fake-call']?.classList.remove('is-leaving');
    this.dom['end-petals'].innerHTML = '';
    this.dom.menu?.classList.remove('is-hidden');
    this.dom.menu?.scrollTo?.(0, 0);
    this.bodyClass('is-menu', ...(this.isTouch ? ['is-touch'] : []));
    this.dom['tag-layer']?.classList.add('is-hidden');
    this.updateMenuBest();
    this.applyPrefsToUi();
    if (document.pointerLockElement === this.dom['game-canvas']) document.exitPointerLock?.();
    this.pointerLocked = false;
  }

  updateMenuBest() {
    const best = readJson(BEST_KEY, null);
    const badges = readJson(BADGES_KEY, []);
    const daily = readJson(DAILY_KEY, { streak: 0 });
    const el = this.dom['menu-best'];
    if (!el) return;
    if (!best && !badges.length && !daily.streak) {
      el.classList.add('is-hidden');
      return;
    }
    const parts = [];
    if (best) parts.push(`Best: <b>${UI.escapeHtml(best.title || 'Survived')}</b> (${Number(best.battery) || 0}% · ${Number(best.bonds) || 0} bond${best.bonds === 1 ? '' : 's'})`);
    parts.push(`Badges: <b>${badges.length}/6</b>`);
    if (daily.streak) parts.push(`Daily streak: <b>${daily.streak}</b>`);
    el.innerHTML = `<span aria-hidden="true">★</span> ${parts.join(' · ')}`;
    el.classList.remove('is-hidden');
  }

  pauseGame() {
    if (this.paused || !['playing', 'dialogue'].includes(this.phase)) return;
    this.paused = true;
    this.pausedFrom = this.phase;
    this.phase = 'paused';
    this.audio.duckMusic?.(true);
    this.audio.stopSpeaking?.();
    this.keys.clear();
    this.touch.dx = 0;
    this.touch.dy = 0;
    this.setKnob(0, 0);
    document.body.classList.add('is-paused');
    this.dom['pause-overlay']?.classList.remove('is-hidden');
    this.dom['interact-prompt']?.classList.add('is-hidden');
    this.dom['look-hint']?.classList.add('is-hidden');
    if (document.pointerLockElement === this.dom['game-canvas']) document.exitPointerLock?.();
  }

  resumeGame() {
    if (!this.paused) return;
    this.paused = false;
    this.phase = this.pausedFrom || 'playing';
    document.body.classList.remove('is-paused');
    this.dom['pause-overlay']?.classList.add('is-hidden');
    this.audio.duckMusic?.(this.phase === 'dialogue');
    this.lastFrame = performance.now();
    this.keys.clear();
    if (this.phase === 'playing' && !this.fakeCall.active && !this.isTouch) this.requestLock(true);
    this.audio.click?.();
  }

  /* ================================================================== */
  /*  HUD rendering                                                      */
  /* ================================================================== */

  renderHud(force = false) {
    this.renderBattery();
    this.renderTimer();
    this.renderHeat(force);
    this.renderObjectives();
    if (this.dom['fake-call-btn']) {
      this.dom['fake-call-btn'].disabled = this.fakeCallUsed;
      this.dom['fake-call-btn'].classList.toggle('is-used', this.fakeCallUsed);
    }
    if (this.dom['fake-call-count']) this.dom['fake-call-count'].textContent = this.fakeCallUsed ? '0' : '1';
    if (this.phase === 'dialogue' && this.dialogueNpc) this.renderDialogueMeters();
  }

  renderBattery() {
    const b = clamp(Math.round(this.battery), 0, 100);
    if (this.dom['battery-value']) this.dom['battery-value'].textContent = String(b);
    if (this.dom['battery-fill']) this.dom['battery-fill'].style.width = `${b}%`;
    const panel = this.dom['battery-panel'];
    if (panel) {
      panel.classList.toggle('is-low', b < 25);
      panel.classList.toggle('is-mid', b >= 25 && b < 60);
    }
    const status = b >= 75 ? 'Charged & civil' : b >= 50 ? 'Warm, slightly wary' : b >= 25 ? 'Running on chai' : b >= 10 ? 'One question from tears' : 'Send help. Immediately.';
    if (this.dom['battery-status']) this.dom['battery-status'].textContent = status;
    if (this.dom['battery-hint']) {
      this.dom['battery-hint'].innerHTML = b < 30
        ? 'Low! Grab a samosa, pet Brownie, or sneak to the balcony.'
        : 'Hit 0 and you’re hiding in the bathroom till Diwali.';
    }
  }

  renderTimer() {
    const dur = this.activeRules?.duration || GAME.DURATION;
    if (this.dom['timer-text']) this.dom['timer-text'].textContent = UI.formatTime(this.timeLeft);
    if (this.dom['timer-fill']) this.dom['timer-fill'].style.transform = `scaleX(${clamp(this.timeLeft / dur, 0, 1)})`;
    const modeLabel = document.getElementById('hud-mode-label');
    if (modeLabel) {
      modeLabel.textContent = this.mode === 'chaos'
        ? 'CHAOS · 2 BONDS'
        : this.mode === 'daily' && this.activeRules?.twistLabel
          ? `DAILY · ${this.activeRules.twistLabel.toUpperCase()}`
          : 'DINNER BELL IN';
    }
    const card = this.dom['timer-card'];
    if (card) {
      card.classList.toggle('is-warn', this.timeLeft <= 45 && this.timeLeft > 15);
      card.classList.toggle('is-danger', this.timeLeft <= 15);
    }
  }

  renderHeat(force = false) {
    for (const id of MAIN_NPC_IDS) {
      const row = this.heatRows?.[id];
      if (!row) continue;
      const interest = clamp(Math.round(this.interests[id]), 0, 100);
      const resolved = interest < GAME.RESOLVE_INTEREST;
      const hot = interest >= 85;
      const bond = Boolean(this.bonded[id]);
      if (row.value) row.value.textContent = String(interest);
      if (row.fill) row.fill.style.width = `${interest}%`;
      if (row.root) {
        row.root.classList.toggle('is-resolved', resolved);
        row.root.classList.toggle('is-hot', hot);
        row.root.classList.toggle('is-pulse', !force && row.lastValue !== null && row.lastValue !== interest);
        if (row.pulseTimer) window.clearTimeout(row.pulseTimer);
        row.pulseTimer = window.setTimeout(() => row.root.classList.remove('is-pulse'), 480);
      }
      if (row.bond) row.bond.classList.toggle('is-hidden', !bond);
      row.lastValue = interest;
    }
  }

  renderObjectives() {
    const list = this.dom['objective-list'];
    if (!list) return;
    const reqBonds = this.activeRules?.requiredBonds || 1;
    const bondCount = MAIN_NPC_IDS.filter((id) => this.bonded[id]).length;
    const anyBond = bondCount >= reqBonds;
    const calm = MAIN_NPC_IDS.filter((id) => this.interests[id] < GAME.RESOLVE_INTEREST).length;
    const onBalcony = this.player.x < -5.0;
    const set = (key, { done = false, warn = false, fail = false } = {}) => {
      const li = list.querySelector(`[data-objective="${key}"]`);
      if (!li) return;
      li.classList.toggle('is-done', done);
      li.classList.toggle('is-warn', warn && !done && !fail);
      li.classList.toggle('is-fail', fail);
    };
    set('survive', { warn: this.timeLeft <= 30 && this.timeLeft > 0 });
    set('bond', { done: anyBond });
    set('battery', { warn: this.battery > 0 && this.battery <= 25, fail: this.battery <= 0 });
    set('balcony', { warn: onBalcony });
    if (this.dom['resolved-count']) this.dom['resolved-count'].textContent = `${calm} / ${MAIN_NPC_IDS.length}`;
  }

  pulseBattery() {
    const panel = this.dom['battery-panel'];
    if (!panel) return;
    panel.classList.remove('is-pulse');
    void panel.offsetWidth;
    panel.classList.add('is-pulse');
    window.setTimeout(() => panel.classList.remove('is-pulse'), 600);
  }

  setBubble(npcId, text, ms = 3600, now = performance.now()) {
    if (!text) return;
    this.bubbleText[npcId] = text;
    this.bubbleUntil[npcId] = now + ms;
  }

  addTrauma(amount) {
    if (this.reducedMotion) return;
    this.cameraShake = Math.min(1, this.cameraShake + amount);
  }

  /* ================================================================== */
  /*  Input                                                              */
  /* ================================================================== */

  bindEvents() {
    const d = this.dom;
    d['start-btn']?.addEventListener('click', () => {
      this.audio.unlock?.();
      this.audio.click?.();
      this.startRun();
    });
    const modePicker = document.getElementById('mode-picker');
    if (modePicker) {
      const dailyRules = getModeRules('daily');
      const dailyKicker = document.getElementById('daily-mode-kicker');
      if (dailyKicker && dailyRules.twistLabel) dailyKicker.textContent = dailyRules.twistLabel.toUpperCase();
      modePicker.addEventListener('click', (event) => {
        const card = event.target.closest('button[data-mode]');
        if (!card) return;
        this.mode = card.dataset.mode;
        this.activeRules = getModeRules(this.mode);
        for (const el of modePicker.querySelectorAll('button[data-mode]')) {
          const active = el.dataset.mode === this.mode;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-checked', String(active));
        }
        const note = document.getElementById('mode-note');
        if (note) {
          note.textContent = this.mode === 'daily' && this.activeRules.twistDesc
            ? `Today (${this.activeRules.dateKey}): ${this.activeRules.twistLabel} — ${this.activeRules.twistDesc}`
            : this.activeRules.desc;
        }
        this.audio.click?.();
      });
    }
    d['menu-sound-btn']?.addEventListener('click', () => {
      this.audio.unlock?.();
      this.toggleSound();
    });
    d['mute-btn']?.addEventListener('click', () => this.toggleSound());
    d['voice-btn']?.addEventListener('click', () => this.toggleVoice());
    d['pause-btn']?.addEventListener('click', () => this.pauseGame());
    d['resume-btn']?.addEventListener('click', () => this.resumeGame());
    d['pause-restart-btn']?.addEventListener('click', () => {
      this.audio.click?.();
      this.startRun();
    });
    d['pause-menu-btn']?.addEventListener('click', () => {
      this.audio.click?.();
      this.showMenu();
    });
    d['replay-btn']?.addEventListener('click', () => {
      this.audio.click?.();
      this.startRun();
    });
    d['end-menu-btn']?.addEventListener('click', () => {
      this.audio.click?.();
      this.showMenu();
    });
    d['share-btn']?.addEventListener('click', () => this.copyResult());
    d['fake-call-btn']?.addEventListener('click', () => this.triggerFakeCall());
    d['step-away-btn']?.addEventListener('click', () => this.stepAway());
    d['touch-interact']?.addEventListener('click', () => this.interact());

    d['quick-replies']?.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-index]');
      if (btn && !btn.disabled) this.chooseQuickReply(Number(btn.dataset.index));
    });
    d['dialogue-form']?.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitFreeText();
    });

    document.addEventListener('keydown', (event) => this.onKeyDown(event));
    document.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.drag.active = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && ['playing', 'dialogue'].includes(this.phase) && !this.paused) this.pauseGame();
    });

    document.addEventListener('pointerlockchange', () => this.onPointerLockChange());
    document.addEventListener('pointerlockerror', () => {
      this.pointerLocked = false;
      this.lastLockAttempt = performance.now();
    });
    d['game-canvas']?.addEventListener('mousedown', (event) => this.onCanvasMouseDown(event));
    window.addEventListener('mousemove', (event) => this.onMouseMove(event));
    window.addEventListener('mouseup', (event) => this.onMouseUp(event));
    d['game-canvas']?.addEventListener('contextmenu', (event) => event.preventDefault());

    this.bindTouch();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => window.setTimeout(() => this.resize(), 120));
  }

  bindTouch() {
    const stick = this.dom['touch-stick'];
    const look = this.dom['touch-look'];
    const knob = this.dom['touch-knob'];
    if (!stick || !look) return;
    const maxR = () => Math.max(24, stick.getBoundingClientRect().width / 2 - 25);

    const resetStick = () => {
      this.touch.moveId = null;
      this.touch.dx = 0;
      this.touch.dy = 0;
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    };
    const updateStick = (touch) => {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = touch.clientX - cx;
      let dy = touch.clientY - cy;
      const r = maxR();
      const len = Math.hypot(dx, dy);
      if (len > r) {
        dx = (dx / len) * r;
        dy = (dy / len) * r;
      }
      this.touch.dx = dx / r;
      this.touch.dy = dy / r;
      if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    };

    stick.addEventListener('touchstart', (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      this.touch.moveId = touch.identifier;
      updateStick(touch);
    }, { passive: false });
    stick.addEventListener('touchmove', (event) => {
      event.preventDefault();
      for (const touch of event.changedTouches) {
        if (touch.identifier === this.touch.moveId) updateStick(touch);
      }
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel']) {
      stick.addEventListener(type, (event) => {
        for (const touch of event.changedTouches) {
          if (touch.identifier === this.touch.moveId) resetStick();
        }
      });
    }

    look.addEventListener('touchstart', (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      this.touch.lookId = touch.identifier;
      this.touch.lx = touch.clientX;
      this.touch.ly = touch.clientY;
    }, { passive: false });
    look.addEventListener('touchmove', (event) => {
      event.preventDefault();
      if (this.phase !== 'playing' || this.paused || this.fakeCall.active) return;
      for (const touch of event.changedTouches) {
        if (touch.identifier !== this.touch.lookId) continue;
        const dx = touch.clientX - this.touch.lx;
        const dy = touch.clientY - this.touch.ly;
        this.touch.lx = touch.clientX;
        this.touch.ly = touch.clientY;
        this.look(-dx * 0.0052, -dy * 0.0044);
      }
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel']) {
      look.addEventListener(type, (event) => {
        for (const touch of event.changedTouches) {
          if (touch.identifier === this.touch.lookId) this.touch.lookId = null;
        }
      });
    }
  }

  setKnob(dx, dy) {
    const knob = this.dom['touch-knob'];
    if (knob) knob.style.transform = `translate(${(dx * 34).toFixed(1)}px, ${(dy * 34).toFixed(1)}px)`;
  }

  requestLock() {
    if (this.isTouch) return;
    const canvas = this.dom['game-canvas'];
    if (!canvas?.requestPointerLock) return;
    const now = performance.now();
    if (now - this.lastLockAttempt < 320) return;
    this.lastLockAttempt = now;
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch {
      /* pointer lock is optional; drag-to-look still works */
    }
  }

  releaseLockForDialogue() {
    if (document.pointerLockElement === this.dom['game-canvas']) {
      this.ignoreUnlockUntil = performance.now() + 600;
      document.exitPointerLock?.();
    }
    this.pointerLocked = false;
  }

  onPointerLockChange() {
    const locked = document.pointerLockElement === this.dom['game-canvas'];
    const was = this.pointerLocked;
    this.pointerLocked = locked;
    if (locked) {
      this.drag.active = false;
      this.hasLooked = true;
      this.dom['look-hint']?.classList.add('is-hidden');
      return;
    }
    if (!was) return;
    if (performance.now() < this.ignoreUnlockUntil) return;
    if (this.phase === 'playing' && !this.paused && !this.fakeCall.active) this.pauseGame();
  }

  onCanvasMouseDown(event) {
    if (this.isTouch || event.button !== 0) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.pointerLocked) {
      this.interact();
      return;
    }
    this.drag.active = true;
    this.drag.id = event.pointerId ?? null;
    this.drag.x = event.clientX;
    this.drag.y = event.clientY;
    this.drag.moved = false;
    this.requestLock();
  }

  onMouseMove(event) {
    if (this.isTouch || this.paused) return;
    if (this.pointerLocked) {
      if (this.phase !== 'playing' || this.fakeCall.active) return;
      const dx = event.movementX || 0;
      const dy = event.movementY || 0;
      if (Math.abs(dx) > 240 || Math.abs(dy) > 240) return;
      this.look(-dx * 0.0022, -dy * 0.0019);
      return;
    }
    if (!this.drag.active) return;
    if (this.drag.id !== null && event.pointerId !== undefined && event.pointerId !== this.drag.id) return;
    const dx = event.clientX - this.drag.x;
    const dy = event.clientY - this.drag.y;
    this.drag.x = event.clientX;
    this.drag.y = event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) this.drag.moved = true;
    if (this.phase === 'playing' && !this.fakeCall.active) this.look(-dx * 0.0044, -dy * 0.0038);
  }

  onMouseUp() {
    const wasTap = this.drag.active && !this.drag.moved;
    this.drag.active = false;
    if (wasTap && !this.isTouch && this.phase === 'playing' && !this.paused && !this.fakeCall.active && !this.pointerLocked) {
      if (this.candidate) this.interact();
    }
  }

  look(dYaw, dPitch) {
    if (!['playing'].includes(this.phase) || this.paused || this.fakeCall.active) return;
    const p = this.player;
    let yaw = p.yaw + dYaw;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    p.yaw = yaw;
    p.pitch = clamp(p.pitch + dPitch, -1.0, 0.95);
    if (Math.abs(dYaw) + Math.abs(dPitch) > 0.002) this.hasLooked = true;
  }

  onKeyDown(event) {
    const code = event.code || '';
    const key = (event.key || '').toLowerCase();
    const input = this.dom['dialogue-input'];
    const inInput = event.target === input || event.target?.tagName === 'INPUT' || event.target?.tagName === 'TEXTAREA';

    if (this.phase === 'menu') {
      if (event.key === 'Enter' && !event.target.closest?.('a, button')) {
        event.preventDefault();
        this.audio.unlock?.();
        this.startRun();
      }
      return;
    }
    if (this.phase === 'ended') return;

    if (code === 'Escape' || key === 'Escape') {
      if (this.phase === 'paused') {
        event.preventDefault();
        this.resumeGame();
        return;
      }
      if (this.phase === 'dialogue') {
        event.preventDefault();
        if (inInput) input.blur();
        this.stepAway();
        return;
      }
      if (this.phase === 'playing' && !this.paused) {
        event.preventDefault();
        this.pauseGame();
      }
      return;
    }

    if (this.phase === 'paused') {
      if (code === 'KeyP') this.resumeGame();
      return;
    }

    if (this.phase === 'dialogue') {
      if (inInput) return;
      if (code === 'KeyP') {
        event.preventDefault();
        this.pauseGame();
        return;
      }
      if (code === 'KeyT') {
        event.preventDefault();
        input?.focus();
        return;
      }
      if (code === 'KeyF') {
        event.preventDefault();
        this.triggerFakeCall();
        return;
      }
      const digit = /^(Digit|Numpad)([1-4])$/.exec(code);
      if (digit) {
        event.preventDefault();
        this.chooseQuickReply(Number(digit[2]) - 1);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'KeyP') {
      event.preventDefault();
      this.pauseGame();
      return;
    }
    if (code === 'KeyF') {
      event.preventDefault();
      this.triggerFakeCall();
      return;
    }
    if (code === 'KeyE' || code === 'Space') {
      event.preventDefault();
      this.interact();
      return;
    }
    const moveCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
    if (moveCodes.includes(code)) {
      this.keys.add(code);
      if (code.startsWith('Arrow') || code === 'Space') event.preventDefault();
    }
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    const ratio = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(ratio);
      this.composer.setSize(w, h);
    }
  }

  /* ================================================================== */
  /*  Main loop                                                          */
  /* ================================================================== */

  frame(now) {
    const rawDt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0.016, 0.001, 0.05);
    this.time += dt;

    this.room.update(this.time, dt);
    for (const id of ALL_NPC_IDS) updateRelative(this.models[id], dt, this.time);
    updateDog(this.dog, this.time);

    if (this.phase === 'menu') {
      this.updateMenuCamera(dt);
    } else if (this.phase === 'playing' || this.phase === 'dialogue') {
      if (!this.paused) {
        this.elapsed += dt;
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        for (const id of ALL_NPC_IDS) this.faceNpcTowardPlayer(id, dt);
        this.faceDogTowardPlayer(dt);
        if (this.fakeCall.active) this.updateFakeCall();
        else if (this.phase === 'playing') this.updateMovement(dt);
        if (this.timeLeft <= 0) this.endGame('dinner');
      }
      if (!this.paused && (this.phase === 'playing' || this.phase === 'dialogue')) {
        this.audio.setBalconyMode?.(this.player.x < -5.0);
        this.renderTimer();
        if (this.phase === 'dialogue' && this.viewEase) this.easeDialogueView(dt);
        else this.applyCameraFromPlayer(dt);
      }
    }

    this.updateTags(now);
    this.updatePromptAndCrosshair();

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  updateMenuCamera(dt) {
    const t = this.time;
    this.tmpVec.set(
      0.65 + Math.sin(t * 0.11) * 1.3,
      1.74 + Math.sin(t * 0.19) * 0.07,
      3.55 + Math.cos(t * 0.09) * 0.32,
    );
    this.camera.position.lerp(this.tmpVec, 1 - Math.exp(-dt * 1.8));
    this.menuCamLook.set(0.3 + Math.sin(t * 0.07) * 0.9, 1.3, -1.25);
    this.camera.lookAt(this.menuCamLook);
  }

  applyCameraFromPlayer(dt = 0) {
    const p = this.player;
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const moving = this.movingAmount > 0.05 && this.phase === 'playing' && !this.fakeCall.active && !this.paused;
    if (moving) this.bobPhase += dt * (sprint ? 12 : 9.4);
    if (this.cameraShake > 0.001) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    const s = this.cameraShake * this.cameraShake;
    const t = this.time * 46;
    const shX = Math.sin(t * 1.13) * 0.03 * s;
    const shY = Math.cos(t * 1.67) * 0.03 * s;
    const shR = Math.sin(t * 2.1 + 1.3) * 0.018 * s;
    const bobY = moving ? Math.sin(this.bobPhase) * 0.024 : 0;
    const bobX = moving ? Math.cos(this.bobPhase * 0.5) * 0.012 : 0;
    this.camera.position.set(p.x + bobX + shX, GAME.PLAYER_HEIGHT + bobY + shY, p.z);
    this.camera.rotation.set(p.pitch + shX * 0.8, p.yaw + shY * 0.8, shR, 'YXZ');
  }

  easeDialogueView(dt) {
    const ease = this.viewEase;
    if (!ease) return;
    const p = this.player;
    const k = 1 - Math.exp(-dt * 8.5);
    // Glide into a flattering conversation framing, then gently keep the relative
    // centred so their face sits in the clear space above the dialogue panel.
    p.yaw += shortestAngle(p.yaw, ease.yaw) * k;
    p.pitch += (ease.pitch - p.pitch) * k;
    const cam = this.camera;
    cam.position.x += (ease.camX - cam.position.x) * k;
    cam.position.y += (ease.camY - cam.position.y) * k;
    cam.position.z += (ease.camZ - cam.position.z) * k;
    cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  }

  faceNpcTowardPlayer(id, dt) {
    const pos = NPC_POSITIONS[id];
    const dx = this.player.x - pos.x;
    const dz = this.player.z - pos.z;
    if (dx * dx + dz * dz > 130) return;
    const target = Math.atan2(dx, dz);
    const g = this.models[id].group;
    const rate = this.phase === 'dialogue' && this.dialogueNpc === id ? 7 : 2.4;
    g.rotation.y += shortestAngle(g.rotation.y, target) * (1 - Math.exp(-rate * dt));
  }

  faceDogTowardPlayer(dt) {
    const dx = this.player.x - DOG_POSITION.x;
    const dz = this.player.z - DOG_POSITION.z;
    if (dx * dx + dz * dz > 40) return;
    const target = Math.atan2(-dz, dx);
    const g = this.dog.group;
    g.rotation.y += shortestAngle(g.rotation.y, target) * (1 - Math.exp(-2.2 * dt));
  }

  /* ================================================================== */
  /*  Movement + collision                                               */
  /* ================================================================== */

  canStand(x, z) {
    if (!isWalkable(x, z)) return false;
    const { boxes, circles } = this.room.colliders;
    for (const b of boxes) {
      if (
        x > b.minX - PLAYER_RADIUS && x < b.maxX + PLAYER_RADIUS &&
        z > b.minZ - PLAYER_RADIUS && z < b.maxZ + PLAYER_RADIUS
      ) return false;
    }
    for (const c of circles) {
      const dx = x - c.x;
      const dz = z - c.z;
      const rr = c.r + PLAYER_RADIUS;
      if (dx * dx + dz * dz < rr * rr) return false;
    }
    for (const c of this.npcColliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const rr = c.r + PLAYER_RADIUS;
      if (dx * dx + dz * dz < rr * rr) return false;
    }
    return true;
  }

  moveWithCollision(dx, dz) {
    const p = this.player;
    if (dx !== 0 && this.canStand(p.x + dx, p.z)) p.x += dx;
    if (dz !== 0 && this.canStand(p.x, p.z + dz)) p.z += dz;
  }

  updateMovement(dt) {
    const k = this.keys;
    let strafe = 0;
    let forward = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) forward += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) forward -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) strafe += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) strafe -= 1;
    if (this.isTouch) {
      strafe += this.touch.dx;
      forward += -this.touch.dy;
    }
    const len = Math.hypot(strafe, forward);
    if (len < 0.02) {
      this.movingAmount = 0;
      return;
    }
    if (len > 1) {
      strafe /= len;
      forward /= len;
    }
    this.movingAmount = Math.min(1, len);
    const p = this.player;
    const sprint = (k.has('ShiftLeft') || k.has('ShiftRight')) && !this.isTouch;
    const speed = GAME.PLAYER_SPEED * (sprint ? 1.42 : 1);
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    const dx = (fx * forward + rx * strafe) * speed * dt;
    const dz = (fz * forward + rz * strafe) * speed * dt;
    this.moveWithCollision(dx, dz);
  }

  /* ================================================================== */
  /*  Proximity interaction                                              */
  /* ================================================================== */

  findCandidate() {
    if (this.phase !== 'playing' || this.paused || this.fakeCall.active) return null;
    const p = this.player;
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    let best = null;
    const consider = (c) => {
      if (!best || c.score < best.score) best = c;
    };

    for (const id of ALL_NPC_IDS) {
      const pos = NPC_POSITIONS[id];
      const dx = pos.x - p.x;
      const dz = pos.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > GAME.INTERACT_RANGE) continue;
      const dot = dist > 0.001 ? (dx * fx + dz * fz) / dist : 1;
      if (dot < 0.05 && dist > 1.35) continue;
      const npc = NPCS[id];
      const resolved = id !== 'riya' && this.interests[id] < GAME.RESOLVE_INTEREST;
      consider({
        type: 'npc',
        id,
        dist,
        score: dist - dot * 0.9,
        label: `${resolved ? 'Check on' : 'Talk to'} ${npc.name}`,
        short: id === 'riya' ? 'ASK RIYA' : resolved ? 'CHECK IN' : 'TALK',
      });
    }

    const anchors = [];
    if (!this.balconyUsed) {
      anchors.push({
        type: 'balcony', x: this.room.anchors.balcony.x, z: this.room.anchors.balcony.z,
        range: 1.85, label: 'Take a breather on the balcony', short: 'BREATHE',
      });
    }
    if (!this.samosaUsed) {
      anchors.push({
        type: 'buffet', x: this.room.anchors.buffet.x, z: this.room.anchors.buffet.z,
        range: 1.95, label: 'Grab a samosa', short: 'EAT',
      });
    }
    if (!this.dogUsed) {
      anchors.push({
        type: 'dog', x: DOG_POSITION.x, z: DOG_POSITION.z,
        range: 1.95, label: 'Pet Brownie', short: 'PET',
      });
    }
    for (const a of anchors) {
      const dx = a.x - p.x;
      const dz = a.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > a.range) continue;
      // Restoratives score like NPCs (facing matters). A small bonus makes them
      // win when the player clearly aims at the samosa instead of Sushma Aunty.
      const dot = dist > 0.001 ? (dx * fx + dz * fz) / dist : 1;
      consider({ type: a.type, dist, score: dist - dot * 0.9 - 0.3, label: a.label, short: a.short });
    }
    return best;
  }

  updatePromptAndCrosshair() {
    const prompt = this.dom['interact-prompt'];
    const cross = this.dom.crosshair;
    const hint = this.dom['look-hint'];
    const touchBtn = this.dom['touch-interact'];
    const active = this.phase === 'playing' && !this.paused && !this.fakeCall.active;

    if (!active) {
      this.candidate = null;
      prompt?.classList.add('is-hidden');
      cross?.classList.remove('is-near');
      hint?.classList.add('is-hidden');
      if (touchBtn) touchBtn.disabled = true;
      return;
    }

    const c = this.findCandidate();
    this.candidate = c;
    if (c) {
      prompt?.classList.remove('is-hidden');
      if (this.dom['interact-prompt-text']?.textContent !== c.label) {
        this.dom['interact-prompt-text'].textContent = c.label;
      }
      if (this.dom['interact-key']) this.dom['interact-key'].textContent = this.isTouch ? 'TAP' : 'E';
      cross?.classList.add('is-near');
    } else {
      prompt?.classList.add('is-hidden');
      cross?.classList.remove('is-near');
    }
    if (touchBtn) {
      touchBtn.disabled = !c;
      const label = c ? c.short : 'WALK CLOSER';
      if (this.dom['touch-interact-text']?.textContent !== label) {
        this.dom['touch-interact-text'].textContent = label;
      }
    }
    const showHint = !this.isTouch && !this.pointerLocked && !this.hasLooked;
    hint?.classList.toggle('is-hidden', !showHint);
  }

  interact() {
    if (this.phase !== 'playing' || this.paused || this.fakeCall.active) return;
    const c = this.findCandidate();
    this.candidate = c;
    if (!c) return;
    if (c.type === 'npc') this.openDialogue(c.id);
    else if (c.type === 'balcony') this.useBalcony();
    else if (c.type === 'buffet') this.useBuffet();
    else if (c.type === 'dog') this.useDog();
  }

  /* ================================================================== */
  /*  World-projected name tags                                          */
  /* ================================================================== */

  updateTags(now) {
    const layer = this.dom['tag-layer'];
    if (!layer || !this.tags) return;
    const visiblePhase = this.phase === 'playing' || this.phase === 'dialogue' || this.phase === 'paused';
    if (!visiblePhase) {
      layer.classList.add('is-hidden');
      return;
    }
    layer.classList.remove('is-hidden');
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const id of ALL_NPC_IDS) {
      const tag = this.tags[id];
      const model = this.models[id];
      if (!tag || !model) continue;
      const isActive = this.phase === 'dialogue' && this.dialogueNpc === id;
      const pos = NPC_POSITIONS[id];
      const dist = Math.hypot(pos.x - this.camera.position.x, pos.z - this.camera.position.z);
      this.tmpVec.set(pos.x, 2.08, pos.z).project(this.camera);
      const behind = this.tmpVec.z > 1 || this.tmpVec.z < -1;
      const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
      const visible = !isActive && !behind && dist < 13.5 && sx > -90 && sx < w + 90 && sy > -50 && sy < h + 80;
      if (tag.lastVisible !== visible) {
        tag.root.classList.toggle('is-visible', visible);
        tag.lastVisible = visible;
      }
      if (!visible) continue;
      tag.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;

      // Keep speech bubbles out of the HUD's glass panels so the two never fight.
      const wide = w >= 1100;
      const underHud =
        (wide && sx < 335 && sy < 520) ||
        (wide && sx > w - 335 && sy < 520) ||
        (sy < 134 && sx > w * 0.28 && sx < w * 0.72) ||
        (sy < 132 && sx > w - 590) ||
        (!wide && (sy < 90 || sy > h - 200)) ||
        (sy > h - 150 && sx > w - 450);
      const showBubble = !underHud && now < (this.bubbleUntil[id] || 0) && Boolean(this.bubbleText[id]);
      if (tag.lastBubbleVisible !== showBubble) {
        tag.root.classList.toggle('has-bubble', showBubble);
        tag.lastBubbleVisible = showBubble;
      }
      if (showBubble && tag.lastText !== this.bubbleText[id]) {
        tag.bubble.textContent = this.bubbleText[id];
        tag.lastText = this.bubbleText[id];
      }
      const npc = NPCS[id];
      if (tag.lastName !== npc.shortName) {
        tag.name.textContent = npc.shortName;
        tag.lastName = npc.shortName;
      }
      const resolved = id !== 'riya' && this.interests[id] < GAME.RESOLVE_INTEREST;
      const hot = id !== 'riya' && this.interests[id] >= 85;
      tag.root.classList.toggle('is-hot', hot);
      tag.root.classList.toggle('is-resolved', resolved);
      const bonded = Boolean(this.bonded[id]);
      if (tag.lastBonded !== bonded) {
        tag.bond.classList.toggle('is-hidden', !bonded);
        tag.lastBonded = bonded;
      }
      const meterVal = id === 'riya' ? this.trust[id] : this.interests[id];
      if (tag.lastInterest !== meterVal) {
        tag.fill.style.width = `${clamp(meterVal, 0, 100)}%`;
        tag.lastInterest = meterVal;
      }
    }
  }

  /* ================================================================== */
  /*  One-time restoratives                                              */
  /* ================================================================== */

  spendRecharge(flag, amount, message, { icon = '✦', kind = 'good', sound = null } = {}) {
    const before = this.battery;
    this.battery = clamp(before + amount, 0, GAME.BATTERY_MAX);
    const gained = Math.round(this.battery - before);
    this[flag] = true;
    this.stats.recharges += 1;
    sound?.();
    this.pulseBattery();
    this.renderHud();
    UI.showToast(this.dom['toast-stack'], message.replace('{n}', String(gained)), { kind, icon, duration: 4400 });
    this.updatePromptAndCrosshair();
    if (this.isTouch) navigator.vibrate?.(12);
  }

  useBalcony() {
    if (this.balconyUsed) return;
    this.spendRecharge(
      'balconyUsed',
      GAME.BALCONY_BREATH_BATTERY,
      '<b>Deep breath.</b> The night air is free therapy. Battery +{n}.',
      { icon: '☾', kind: 'teal', sound: () => { this.audio.breath?.(); this.audio.good?.(); } },
    );
  }

  useBuffet() {
    if (this.samosaUsed) return;
    this.spendRecharge(
      'samosaUsed',
      GAME.SAMOSA_BATTERY,
      '<b>Samosa acquired.</b> Crispy, warm and politically neutral. Battery +{n}.',
      { icon: '◉', kind: 'good', sound: () => { this.audio.pop?.(); this.audio.good?.(); } },
    );
  }

  useDog() {
    if (this.dogUsed) return;
    this.spendRecharge(
      'dogUsed',
      GAME.DOG_BATTERY,
      '<b>Brownie’s tail is going brrr.</b> Dogs are the best relatives. Battery +{n}.',
      { icon: '♥', kind: 'good', sound: () => { this.audio.pop?.(); this.audio.good?.(); } },
    );
  }

  /* ================================================================== */
  /*  Fake call                                                          */
  /* ================================================================== */

  triggerFakeCall() {
    if (this.phase === 'paused' || this.phase === 'ended' || this.phase === 'menu') return;
    if (this.fakeCallUsed) {
      this.audio.pop?.();
      UI.showToast(this.dom['toast-stack'], 'Fake call already used. Mummy ji won’t buy it twice.', {
        kind: 'info', icon: '☎', duration: 2600,
      });
      return;
    }
    if (this.fakeCall.active) return;
    if (this.phase === 'dialogue') this.closeDialogue({ relock: false, silent: true });

    this.fakeCallUsed = true;
    this.fakeCall.active = true;
    this.fakeCall.endsAt = this.elapsed + 5;
    this.keys.clear();
    this.movingAmount = 0;

    // The cost is real, but a fake call never kills you on its own.
    this.battery = clamp(this.battery - GAME.FAKE_CALL_BATTERY, 1, GAME.BATTERY_MAX);
    const cooled = [];
    for (const id of MAIN_NPC_IDS) {
      const was = this.interests[id];
      this.interests[id] = clamp(was - 6, 0, 100);
      if (was >= GAME.RESOLVE_INTEREST && this.interests[id] < GAME.RESOLVE_INTEREST) cooled.push(NPCS[id].shortName);
    }

    this.audio.ring?.();
    this.audio.duckMusic?.(true);
    const overlay = this.dom['fake-call'];
    overlay?.classList.remove('is-hidden', 'is-leaving');
    if (this.dom['fake-call-time']) this.dom['fake-call-time'].textContent = '00:05';
    this.pulseBattery();
    this.renderHud();
    this.updatePromptAndCrosshair();
    UI.showToast(
      this.dom['toast-stack'],
      `<b>Fake call!</b> Everyone’s interest −6${cooled.length ? ` · cooled: ${cooled.join(', ')}` : ''}.`,
      { kind: 'teal', icon: '☎', duration: 4400 },
    );
    if (this.isTouch) navigator.vibrate?.(20);
  }

  updateFakeCall() {
    if (!this.fakeCall.active) return;
    const remaining = Math.max(0, this.fakeCall.endsAt - this.elapsed);
    if (remaining > 0) {
      if (this.dom['fake-call-time']) this.dom['fake-call-time'].textContent = UI.formatTime(remaining);
      return;
    }
    this.fakeCall.active = false;
    this.audio.duckMusic?.(false);
    this.audio.pop?.();
    const overlay = this.dom['fake-call'];
    if (overlay) {
      overlay.classList.add('is-leaving');
      window.setTimeout(() => {
        if (!this.fakeCall.active) overlay.classList.add('is-hidden');
      }, 320);
    }
    UI.showToast(this.dom['toast-stack'], '<b>Call over.</b> “Haan Mummy, aa raha hoon!” You’re off the hook — for now.', {
      kind: 'info', icon: '☎', duration: 3800,
    });
  }

  /* ================================================================== */
  /*  Dialogue                                                           */
  /* ================================================================== */

  currentQuickReplies() {
    const npc = this.dialogueNpc ? NPCS[this.dialogueNpc] : null;
    return npc?.quickReplies || [];
  }

  isQuickReplyDisabled(qr) {
    return this.dialogueBusy || !qr || (qr.intent === 'ally_distract' && this.distractUsed);
  }

  renderQuickReplies() {
    const wrap = this.dom['quick-replies'];
    if (!wrap) return;
    wrap.innerHTML = '';
    this.currentQuickReplies().forEach((qr, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qr';
      btn.dataset.intent = qr.intent;
      btn.dataset.index = String(index);
      btn.disabled = this.isQuickReplyDisabled(qr);
      btn.title = qr.text;
      const used = qr.intent === 'ally_distract' && this.distractUsed;
      if (used) btn.classList.add('is-used-badge');
      btn.innerHTML =
        `<span class="qr__key">${index + 1}</span>` +
        `<span class="qr__body"><span class="qr__label">${UI.escapeHtml(qr.label)}</span>` +
        `<span class="qr__text">${UI.escapeHtml(qr.text)}</span></span>`;
      wrap.appendChild(btn);
    });
  }

  renderDialogueMeters() {
    const id = this.dialogueNpc;
    if (!id) return;
    const isRiya = id === 'riya';
    const interest = isRiya ? 0 : clamp(Math.round(this.interests[id]), 0, 100);
    const trust = clamp(Math.round(this.trust[id]), 0, 100);
    const heat = document.querySelector('.mini-meter--heat');
    heat?.classList.toggle('is-hidden', isRiya);
    if (this.dom['dlg-interest-fill']) this.dom['dlg-interest-fill'].style.width = `${interest}%`;
    if (this.dom['dlg-interest-value']) this.dom['dlg-interest-value'].textContent = String(interest);
    if (this.dom['dlg-trust-fill']) this.dom['dlg-trust-fill'].style.width = `${trust}%`;
    if (this.dom['dlg-trust-value']) this.dom['dlg-trust-value'].textContent = String(trust);
    const pulse = (el) => {
      const wrap = el?.closest('.mini-meter');
      if (!wrap) return;
      wrap.classList.remove('is-pulse');
      void wrap.offsetWidth;
      wrap.classList.add('is-pulse');
    };
    pulse(this.dom['dlg-interest-value']);
    pulse(this.dom['dlg-trust-value']);
  }

  setDialogueReply(text, fresh = true) {
    const reply = this.dom['dlg-reply'];
    if (!reply) return;
    reply.textContent = text;
    reply.classList.remove('is-fresh');
    if (fresh) {
      void reply.offsetWidth;
      reply.classList.add('is-fresh');
    }
    const thread = reply.closest('.dialogue__thread');
    if (thread) thread.scrollTop = thread.scrollHeight;
  }

  openDialogue(npcId) {
    const npc = NPCS[npcId];
    if (!npc || this.phase !== 'playing' || this.paused || this.fakeCall.active) return;
    this.phase = 'dialogue';
    this.dialogueNpc = npcId;
    this.dialogueBusy = false;
    this.dialogueSeq += 1;
    this.keys.clear();
    this.movingAmount = 0;
    this.touch.dx = 0;
    this.touch.dy = 0;
    this.setKnob(0, 0);

    const pos = NPC_POSITIONS[npcId];
    // Glide into a conversation shot: close enough to read their face, angled
    // slightly down so the relative sits above the dialogue panel.
    let dirX = this.player.x - pos.x;
    let dirZ = this.player.z - pos.z;
    let dirLen = Math.hypot(dirX, dirZ);
    if (dirLen < 0.05) {
      dirX = 0;
      dirZ = 1;
      dirLen = 1;
    }
    dirX /= dirLen;
    dirZ /= dirLen;
    const isRiya = npcId === 'riya';
    // On tall phone screens the horizontal field of view is narrow, so pull the
    // conversation camera back a little to keep the relative's whole face in frame.
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const portraitBoost = aspect < 0.9 ? Math.min(0.9, (0.9 - aspect) * 1.7) : 0;
    const back = isRiya
      ? clamp(dirLen - 0.1 + portraitBoost, 1.7 + portraitBoost, 2.05 + portraitBoost)
      : clamp(dirLen - 0.2 + portraitBoost, 1.4 + portraitBoost, 1.85 + portraitBoost);
    const camX = pos.x + dirX * back;
    const camZ = pos.z + dirZ * back;
    const camY = isRiya ? 1.38 : 1.46;
    const targetY = 1.02;
    this.viewEase = {
      camX,
      camY,
      camZ,
      yaw: Math.atan2(-(pos.x - camX), -(pos.z - camZ)),
      pitch: Math.atan2(targetY - camY, back),
    };
    this.releaseLockForDialogue();
    document.body.classList.add('is-dialog');
    this.audio.duckMusic?.(true);
    this.audio.pop?.();

    const panel = this.dom['dialogue-panel'];
    panel?.style.setProperty('--npc', npc.color);
    const avatar = this.dom['dlg-avatar'];
    if (avatar) {
      avatar.style.background = npc.color;
      avatar.textContent = npc.name.charAt(0).toUpperCase();
    }
    if (this.dom['dlg-name']) this.dom['dlg-name'].textContent = npc.name;
    if (this.dom['dlg-role']) this.dom['dlg-role'].textContent = npc.role;
    this.dom['dlg-source']?.classList.add('is-hidden');
    this.dom['dlg-player-line']?.classList.add('is-hidden');
    const gossipEl = document.getElementById('dlg-gossip');
    if (gossipEl) {
      const heard = this.roomGossip.slice().reverse().find((g) => g.npcId && g.npcId !== npcId);
      if (heard) {
        gossipEl.innerHTML = `<span aria-hidden="true">👂</span> <span><b>Overheard:</b> ${UI.escapeHtml(heard.summary)}</span>`;
        gossipEl.classList.remove('is-hidden');
      } else {
        gossipEl.classList.add('is-hidden');
      }
    }
    if (this.dom['dlg-deltas']) this.dom['dlg-deltas'].innerHTML = '';
    this.dom['dlg-thinking']?.classList.add('is-hidden');
    panel?.classList.remove('is-thinking');
    if (this.dom['dialogue-input']) {
      this.dom['dialogue-input'].value = '';
      this.dom['dialogue-input'].disabled = false;
    }
    if (this.dom['dialogue-send']) this.dom['dialogue-send'].disabled = false;

    const history = this.history[npcId] || (this.history[npcId] = []);
    const resolved = npcId !== 'riya' && this.interests[npcId] < GAME.RESOLVE_INTEREST;
    let opening;
    if (history.length === 0) opening = resolved ? npc.openingResolved : npc.opening;
    else opening = resolved ? npc.resolvedRepeat : npc.reengage;
    this.setDialogueReply(opening, true);
    if (!history.some((entry) => entry.role === 'npc')) history.push({ role: 'npc', text: opening });

    const model = this.models[npcId];
    const mood = npcId === 'riya' ? 'warm' : resolved ? 'warm' : START_MOODS[npcId] || 'neutral';
    setRelativeMood(model, mood);
    setRelativeTalking(model, 2.0 + opening.length * 0.012);
    this.audio.prefetchVoice?.(npcId);
    const openingRun = this.runId;
    const openingSeq = this.dialogueSeq;
    Promise.resolve(this.audio.speak?.(opening, npc, this.voiceOn && !this.muted))
      .then((duration) => {
        if (!duration) return;
        if (this.phase !== 'dialogue' || this.dialogueNpc !== npcId || this.runId !== openingRun || this.dialogueSeq !== openingSeq) return;
        setRelativeTalking(model, duration);
      })
      .catch(() => {});
    this.setBubble(npcId, opening, 4200);

    this.dom.dialogue?.classList.remove('is-hidden');
    this.renderQuickReplies();
    this.renderDialogueMeters();
    this.updatePromptAndCrosshair();
    if (this.isTouch) navigator.vibrate?.(8);
  }

  closeDialogue({ relock = true, silent = false } = {}) {
    const npcId = this.dialogueNpc;
    if (!npcId) return;
    this.dialogueSeq += 1;
    this.dialogueBusy = false;
    this.dialogueNpc = null;
    this.viewEase = null;
    this.ignoreUnlockUntil = performance.now() + 900;
    if (this.phase === 'dialogue') this.phase = 'playing';
    document.body.classList.remove('is-dialog');
    this.dom.dialogue?.classList.add('is-hidden');
    this.dom['dialogue-panel']?.classList.remove('is-thinking');
    this.dom['dlg-thinking']?.classList.add('is-hidden');
    if (this.dom['dialogue-input']) {
      this.dom['dialogue-input'].disabled = false;
      this.dom['dialogue-input'].value = '';
      this.dom['dialogue-input'].blur();
    }
    if (this.dom['dialogue-send']) this.dom['dialogue-send'].disabled = false;
    this.audio.stopSpeaking?.();
    if (this.bubbleText[npcId]) this.bubbleUntil[npcId] = performance.now() + 3200;
    if (!this.fakeCall.active) this.audio.duckMusic?.(false);
    if (relock && !silent && !this.isTouch && this.phase === 'playing' && !this.fakeCall.active && !this.paused) {
      this.requestLock();
    }
    this.candidate = this.findCandidate?.() || this.candidate;
    this.updatePromptAndCrosshair();
  }

  stepAway() {
    if (this.phase !== 'dialogue' || !this.dialogueNpc) return;
    const npcId = this.dialogueNpc;
    const npc = NPCS[npcId];
    const charged = npcId !== 'riya' && this.interests[npcId] >= 25;
    this.closeDialogue({ relock: true });
    this.audio.pop?.();
    if (charged) {
      this.battery = clamp(this.battery - GAME.STEP_AWAY_COST, 0, GAME.BATTERY_MAX);
      this.stats.stepAways += 1;
      this.pulseBattery();
      UI.showToast(
        this.dom['toast-stack'],
        `<b>Stepped away mid-question.</b> ${npc.shortName} noticed. Battery −${GAME.STEP_AWAY_COST}.`,
        { kind: 'bad', icon: '↩', duration: 3600 },
      );
      this.checkBurnout();
    }
    this.renderHud();
  }

  chooseQuickReply(index) {
    if (this.phase !== 'dialogue' || this.dialogueBusy) return;
    const qr = this.currentQuickReplies()[index];
    if (!qr || this.isQuickReplyDisabled(qr)) return;
    this.submitReply({ action: qr.intent, text: qr.text });
  }

  submitFreeText() {
    if (this.phase !== 'dialogue' || this.dialogueBusy) return;
    const input = this.dom['dialogue-input'];
    const text = (input?.value || '').trim().slice(0, 240);
    if (!text) {
      input?.focus();
      return;
    }
    input.value = '';
    this.submitReply({ action: null, text });
  }

  async submitReply({ action, text }) {
    if (this.phase !== 'dialogue' || this.dialogueBusy || !this.dialogueNpc) return;
    const npcId = this.dialogueNpc;
    const npc = NPCS[npcId];
    this.dialogueBusy = true;
    const seq = this.dialogueSeq;
    const runId = this.runId;

    const cleanText = String(text || '').trim().slice(0, 280);
    const playerLine = this.dom['dlg-player-line'];
    if (playerLine) {
      playerLine.textContent = cleanText;
      playerLine.classList.remove('is-hidden');
    }
    if (this.dom['dlg-deltas']) this.dom['dlg-deltas'].innerHTML = '';
    this.dom['dlg-source']?.classList.add('is-hidden');
    this.dom['dialogue-panel']?.classList.add('is-thinking');
    this.dom['dlg-thinking']?.classList.remove('is-hidden');
    if (this.dom['dlg-thinking-text']) this.dom['dlg-thinking-text'].textContent = `${npc.name} is thinking…`;
    if (this.dom['dialogue-input']) this.dom['dialogue-input'].disabled = true;
    if (this.dom['dialogue-send']) this.dom['dialogue-send'].disabled = true;
    this.renderQuickReplies();
    const thread = this.dom['dlg-reply']?.closest('.dialogue__thread');
    if (thread) thread.scrollTop = thread.scrollHeight;
    this.audio.click?.();

    const history = this.history[npcId] || (this.history[npcId] = []);
    const priorHistory = history.slice(-6).map((entry) => ({ ...entry }));
    const actionIntent = action && action !== 'neutral' ? action : null;
    const req = {
      npcId,
      userText: cleanText,
      action: actionIntent,
      state: {
        battery: Math.round(this.battery),
        npc: { interest: Math.round(this.interests[npcId]), trust: Math.round(this.trust[npcId]) },
        interests: Object.fromEntries(ALL_NPC_IDS.map((id) => [id, Math.round(this.interests[id])])),
        recentIntents: this.recentIntents.slice(-8).map((entry) => ({ ...entry })),
        gossip: this.roomGossip.slice(-4).map((entry) => ({ ...entry })),
        turn: this.turnByNpc[npcId] || 0,
      },
      history: priorHistory,
    };
    history.push({ role: 'player', text: cleanText });
    if (history.length > 16) history.splice(0, history.length - 16);

    let result = null;
    try {
      const remote = await fetchJsonWithTimeout(
        '/api/aunty',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(req),
        },
        10500,
      );
      result = this.sanitiseReply(remote, req);
    } catch {
      result = null;
    }
    if (!result) {
      try {
        result = this.sanitiseReply({ ...fallbackReply(req), engine: 'offline' }, req);
      } catch {
        result = null;
      }
    }
    if (!result) {
      result = {
        reply: 'Arre, kuch toh bolo beta!', mood: 'neutral', batteryDelta: -2, interestDelta: 1, trustDelta: 0,
        intent: actionIntent || 'neutral', source: 'fallback', engine: 'offline', model: null, notice: null,
      };
    }

    // The player may have stepped away, been called away, paused into a restart, or time ran out.
    if (seq !== this.dialogueSeq || runId !== this.runId) return;
    if (this.phase !== 'dialogue' || this.dialogueNpc !== npcId) return;
    this.dialogueBusy = false;
    this.applyTurn(npcId, actionIntent, cleanText, result, req);
  }

  sanitiseReply(raw, req) {
    if (!raw || typeof raw !== 'object' || typeof raw.reply !== 'string' || !raw.reply.trim()) return null;
    const npcId = req.npcId;
    const reply = raw.reply.trim().slice(0, 460);
    let intent = req.action;
    if (!intent) {
      intent = ALL_INTENTS.includes(raw.intent) ? raw.intent : null;
      if (!intent) {
        try {
          intent = classifyIntent(req.userText, npcId);
        } catch {
          intent = 'neutral';
        }
      }
    }
    if (npcId === 'riya' && intent === 'ally_distract' && this.distractUsed) intent = 'ally_tip';
    if (npcId !== 'riya' && (intent === 'ally_distract' || intent === 'ally_tip')) intent = 'neutral';
    if (!ALL_INTENTS.includes(intent)) intent = 'neutral';

    let fb = null;
    try {
      fb = fallbackReply({ ...req, action: intent });
    } catch {
      fb = null;
    }
    const num = (value, fallbackValue) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.round(n) : fallbackValue;
    };
    const source = raw.source === 'ai' ? 'ai' : 'fallback';
    return {
      reply,
      mood: MOODS.includes(raw.mood) ? raw.mood : TURN_MOODS[intent] || 'neutral',
      batteryDelta: clamp(num(raw.batteryDelta, fb?.batteryDelta ?? 0), -20, 20),
      interestDelta: clamp(num(raw.interestDelta, fb?.interestDelta ?? 0), -25, 25),
      trustDelta: clamp(num(raw.trustDelta, fb?.trustDelta ?? 0), -20, 25),
      intent,
      source,
      engine: typeof raw.engine === 'string' ? raw.engine : source === 'ai' ? 'ai' : 'offline',
      model: typeof raw.model === 'string' ? raw.model : null,
      notice: typeof raw.notice === 'string' ? raw.notice.slice(0, 160) : null,
    };
  }

  /* ================================================================== */
  /*  Turn resolution                                                    */
  /* ================================================================== */

  applyDistraction() {
    const ranked = MAIN_NPC_IDS.map((id) => ({ id, value: this.interests[id] })).sort((a, b) => b.value - a.value);
    const top = ranked[0];
    const topBefore = top.value;
    for (const id of MAIN_NPC_IDS) {
      this.interests[id] = clamp(this.interests[id] - (id === top.id ? 18 : 6), 0, 100);
    }
    this.distractUsed = true;
    this.stats.distractions += 1;
    return {
      topId: top.id,
      topName: NPCS[top.id].shortName,
      topDrop: Math.round(topBefore - this.interests[top.id]),
    };
  }

  buildDeltaBadges({ batteryDelta, interestDelta, trustDelta, isRiya, swarm, newBond, distraction }) {
    const parts = [];
    const sign = (n) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n)}`;
    const toneClass = (n, invert = false) => {
      if (n === 0) return 'delta delta--neutral';
      const good = invert ? n < 0 : n > 0;
      return good ? 'delta delta--good' : 'delta delta--bad';
    };
    if (batteryDelta !== 0) parts.push(`<span class="${toneClass(batteryDelta)}">Battery ${sign(batteryDelta)}%</span>`);
    if (!isRiya && interestDelta !== 0) parts.push(`<span class="${toneClass(interestDelta, true)}">Interest ${sign(interestDelta)}</span>`);
    if (trustDelta !== 0) parts.push(`<span class="${toneClass(trustDelta)}">Trust ${sign(trustDelta)}</span>`);
    if (distraction) {
      parts.push(`<span class="delta delta--good">Distraction! ${UI.escapeHtml(distraction.topName)} −${distraction.topDrop}, others −6</span>`);
    }
    if (newBond) parts.push('<span class="delta delta--good">♥ Warm bond formed</span>');
    if (swarm) parts.push(`<span class="delta delta--bad">SWARM! Battery −${GAME.SWARM_BATTERY_COST}</span>`);
    if (!parts.length) parts.push('<span class="delta delta--neutral">No change</span>');
    return parts.join('');
  }

  applyTurn(npcId, actionIntent, text, result, req) {
    const npc = NPCS[npcId];
    const model = this.models[npcId];
    const intent = result.intent;
    const isRiya = npcId === 'riya';
    const isMain = MAIN_NPC_IDS.includes(npcId);

    this.dialogueBusy = false;
    this.turnByNpc[npcId] = (this.turnByNpc[npcId] || 0) + 1;
    this.recentIntents.push({ intent, npcId });
    if (this.recentIntents.length > 10) this.recentIntents.splice(0, this.recentIntents.length - 10);

    const before = {
      battery: this.battery,
      interest: this.interests[npcId],
      trust: this.trust[npcId],
      resolved: isMain && this.interests[npcId] < GAME.RESOLVE_INTEREST,
      others: Object.fromEntries(MAIN_NPC_IDS.map((id) => [id, this.interests[id] < GAME.RESOLVE_INTEREST])),
    };

    /* 1 — per-turn deltas */
    this.battery = clamp(this.battery + result.batteryDelta, 0, GAME.BATTERY_MAX);
    let turnInterestDelta = 0;
    if (!isRiya) {
      this.interests[npcId] = clamp(this.interests[npcId] + result.interestDelta, 0, 100);
      turnInterestDelta = Math.round(this.interests[npcId] - before.interest);
    }
    this.trust[npcId] = clamp(this.trust[npcId] + result.trustDelta, 0, 100);
    const turnBatteryDelta = Math.round(this.battery - before.battery);
    const turnTrustDelta = Math.round(this.trust[npcId] - before.trust);

    /* 2 — Riya's one-time distraction */
    let distraction = null;
    if (isRiya && intent === 'ally_distract' && !this.distractUsed) {
      distraction = this.applyDistraction();
      this.recordGossip('riya', 'distract', 'Riya just pulled off a sudden distraction in the living room.');
    }

    /* 3 — warm bond latches for the rest of the evening */
    let newBond = false;
    if (isMain && !this.bonded[npcId] && this.trust[npcId] >= GAME.WARM_TRUST) {
      this.bonded[npcId] = true;
      newBond = true;
      this.stats.bonds = (this.stats.bonds || 0) + 1;
      this.recordGossip(npcId, 'bond', `The player just won over ${npc.shortName} warmly.`);
    }

    /* 4 — swarm penalty */
    const swarmAt = this.activeRules?.swarmThreshold || GAME.SWARM_THRESHOLD;
    let swarm = false;
    if (isMain && this.interests[npcId] >= swarmAt && this.elapsed >= this.swarmLockUntil) {
      swarm = true;
      this.swarmLockUntil = this.elapsed + 1.8;
      this.stats.swarms += 1;
      this.interests[npcId] = GAME.SWARM_INTEREST_RESET;
      for (const id of MAIN_NPC_IDS) {
        if (id === npcId) continue;
        this.interests[id] = Math.min(swarmAt - 1, this.interests[id] + GAME.SWARM_BACKUP_ADD);
      }
      this.battery = clamp(this.battery - GAME.SWARM_BATTERY_COST, 0, GAME.BATTERY_MAX);
      this.recordGossip(npcId, 'swarm', `${npc.shortName} called the whole khandaan over to grill the player.`);
    }

    /* 4b — record juicy cross-relative gossip */
    if (isMain && intent === 'overshare') {
      this.recordGossip(npcId, 'overshare', `The player overshared about their package/future to ${npc.shortName}: "${text.slice(0, 60)}"`);
      this.pulsePanel('is-shake');
    } else if (isMain && intent === 'rude') {
      this.recordGossip(npcId, 'rude', `The player snapped rudely at ${npc.shortName}.`);
      this.pulsePanel('is-shake');
    } else if (isMain && intent === 'boundary' && !newBond) {
      this.recordGossip(npcId, 'boundary', `The player politely shut down ${npc.shortName}'s questioning.`);
    }
    if (newBond) this.pulsePanel('is-bond-glow');
    if (swarm) this.pulsePanel('is-shake');

    /* 5 — performance + dialogue UI */
    const reply = result.reply;
    const batteryNow = Math.round(this.battery);
    const interestNow = Math.round(this.interests[npcId]);
    const trustNow = Math.round(this.trust[npcId]);
    this.stats.talks += 1;
    if (result.source === 'ai') this.stats.aiTurns += 1;
    else this.stats.fallbackTurns += 1;
    this.lastReply = { npcId, name: npc.name, text: reply };

    const wasResolved = before.resolved;
    const nowResolved = isMain && this.interests[npcId] < GAME.RESOLVE_INTEREST;
    const finalMood = newBond
      ? 'warm'
      : swarm
        ? 'delighted'
        : isRiya
          ? result.mood
          : nowResolved && !wasResolved
            ? 'warm'
            : result.mood;
    setRelativeMood(model, finalMood);
    setRelativeTalking(model, 2.0 + reply.length * 0.014);

    const playerLine = this.dom['dlg-player-line'];
    if (playerLine) {
      playerLine.textContent = text;
      playerLine.classList.remove('is-hidden');
    }
    this.dom['dialogue-panel']?.classList.remove('is-thinking');
    this.dom['dlg-thinking']?.classList.add('is-hidden');
    this.setDialogueReply(reply, true);
    const sourceEl = this.dom['dlg-source'];
    if (sourceEl) {
      sourceEl.classList.remove('is-hidden');
      sourceEl.dataset.tone = result.source === 'ai' ? 'ai' : 'fallback';
      sourceEl.textContent = result.source === 'ai' ? `AI · ${result.engine || 'live'}` : 'offline comedy engine';
    }
    if (this.dom['dlg-deltas']) {
      this.dom['dlg-deltas'].innerHTML = this.buildDeltaBadges({
        batteryDelta: turnBatteryDelta,
        interestDelta: turnInterestDelta,
        trustDelta: turnTrustDelta,
        isRiya,
        swarm,
        newBond,
        distraction,
      });
    }
    if (this.dom['dialogue-input']) this.dom['dialogue-input'].disabled = this.battery <= 0;
    if (this.dom['dialogue-send']) this.dom['dialogue-send'].disabled = this.battery <= 0;
    this.renderQuickReplies();
    this.renderDialogueMeters();
    this.renderHud();

    const history = this.history[npcId];
    history.push({ role: 'npc', text: reply });
    if (history.length > 16) history.splice(0, history.length - 16);
    this.setBubble(npcId, reply, 4600);
    if (turnBatteryDelta !== 0 || swarm) this.pulseBattery();

    /* 6 — feel: sounds, shake, toasts */
    if (swarm) {
      this.audio.alert?.();
      this.addTrauma(0.7);
    } else if (newBond) {
      this.audio.chime?.();
      this.addTrauma(0.1);
    } else if (distraction) {
      this.audio.good?.();
    } else if (turnBatteryDelta <= -6 || turnTrustDelta < 0 || turnInterestDelta >= 6) {
      this.audio.bad?.();
    } else if (turnTrustDelta > 0 || turnInterestDelta < 0 || turnBatteryDelta > 0) {
      this.audio.good?.();
    } else {
      this.audio.pop?.();
    }
    this.audio.prefetchVoice?.(npcId);
    const replyRun = this.runId;
    const replySeq = this.dialogueSeq;
    Promise.resolve(this.audio.speak?.(reply, npc, this.voiceOn && !this.muted))
      .then((duration) => {
        if (!duration) return;
        if (this.phase !== 'dialogue' || this.dialogueNpc !== npcId || this.runId !== replyRun || this.dialogueSeq !== replySeq) return;
        setRelativeTalking(model, duration);
      })
      .catch(() => {});

    if (swarm) {
      UI.showToast(
        this.dom['toast-stack'],
        `<b>SWARM!</b> ${npc.shortName} called the whole khandaan. ${npc.shortName} backs off to ${GAME.SWARM_INTEREST_RESET}, everyone else +${GAME.SWARM_BACKUP_ADD} interest, battery −${GAME.SWARM_BATTERY_COST}.`,
        { kind: 'bad', icon: '!', duration: 5600 },
      );
      this.addTrauma(0.25);
    }
    if (newBond) {
      UI.showToast(
        this.dom['toast-stack'],
        `<b>Warm bond locked in!</b> ${npc.shortName} trusts you now (trust ${trustNow}). Whatever happens at dinner, you’ve got someone in your corner.`,
        { kind: 'good', icon: '♥', duration: 5600 },
      );
    }
    if (distraction) {
      const cooledOthers = MAIN_NPC_IDS.filter((id) => !before.others[id] && this.interests[id] < GAME.RESOLVE_INTEREST).map((id) => NPCS[id].shortName);
      UI.showToast(
        this.dom['toast-stack'],
        `<b>Riya delivers chaos!</b> ${distraction.topName} −18 interest, everyone else −6.${cooledOthers.length ? ` Cooled: ${cooledOthers.join(', ')}.` : ''}`,
        { kind: 'teal', icon: '✦', duration: 5200 },
      );
    }
    if (isMain && !wasResolved && nowResolved) {
      UI.showToast(
        this.dom['toast-stack'],
        `<b>${npc.shortName} cooled down.</b> “Chalo beta, jaane do.” They’ll let you breathe now.`,
        { kind: 'good', icon: '✓', duration: 4200 },
      );
      if (!swarm && !newBond && !distraction) this.audio.good?.();
    } else if (isMain && wasResolved && !nowResolved) {
      UI.showToast(
        this.dom['toast-stack'],
        `Heads up: <b>${npc.shortName}</b> is back to asking questions (interest ${interestNow}).`,
        { kind: 'info', icon: '!', duration: 3600 },
      );
    }
    if (result.notice && !this.noticeShown) {
      this.noticeShown = true;
      UI.showToast(
        this.dom['toast-stack'],
        'The AI relative needed a chai break — the offline comedy engine stepped in for that reply.',
        { kind: 'teal', icon: 'i', duration: 5000 },
      );
    }

    /* 7 — end conditions */
    if (this.battery <= 0) {
      this.updatePromptAndCrosshair();
      this.checkBurnout(1700);
    } else if (this.timeLeft <= 0) {
      this.endGame('dinner');
    }
  }

  checkBurnout(delay = 1600) {
    if (this.battery > 0 || this.phase === 'ended' || this.phase === 'menu') return;
    if (this.pendingEndTimer) return;
    this.pendingEndTimer = window.setTimeout(() => {
      this.pendingEndTimer = null;
      if (this.battery > 0 || this.phase === 'ended' || this.phase === 'menu') return;
      if (this.paused) {
        this.checkBurnout(500);
        return;
      }
      this.endGame('burnout');
    }, delay);
  }

  /* ================================================================== */
  /*  Ending                                                             */
  /* ================================================================== */

  endGame(reason = 'dinner') {
    if (this.phase === 'ended' || this.phase === 'menu') return;
    if (this.pendingEndTimer) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }
    this.runId += 1;
    this.fakeCall.active = false;
    this.dialogueBusy = false;
    if (this.dialogueNpc) this.closeDialogue({ relock: false, silent: true });
    this.paused = false;
    document.body.classList.remove('is-paused');
    this.phase = 'ended';
    this.keys.clear();
    this.movingAmount = 0;
    this.audio.stopSpeaking?.();
    this.audio.duckMusic?.(false);
    this.audio.setBalconyMode?.(false);
    this.audio.stopAmbient?.();
    if (document.pointerLockElement === this.dom['game-canvas']) {
      this.ignoreUnlockUntil = performance.now() + 600;
      document.exitPointerLock?.();
    }
    this.pointerLocked = false;

    for (const key of ['hud', 'dialogue', 'fake-call', 'pause-overlay', 'touch-controls', 'crosshair', 'interact-prompt', 'look-hint', 'tag-layer']) {
      this.dom[key]?.classList.add('is-hidden');
    }
    this.dom['fake-call']?.classList.remove('is-leaving');
    this.bodyClass('is-ended', ...(this.isTouch ? ['is-touch'] : []));
    this.buildEndScreen(reason);
    this.dom['end-screen']?.classList.remove('is-hidden');
    this.dom['end-screen']?.scrollTo?.(0, 0);

    if (reason === 'burnout') {
      this.audio.bad?.();
    } else {
      this.audio.bell?.();
      window.setTimeout(() => {
        if (this.phase === 'ended') this.audio.chime?.();
      }, 520);
    }
  }

  buildEndScreen(reason) {
    const bondedIds = MAIN_NPC_IDS.filter((id) => this.bonded[id]);
    const calmIds = MAIN_NPC_IDS.filter((id) => this.interests[id] < GAME.RESOLVE_INTEREST);
    const onBalcony = this.player.x < -5.0;
    const strongestId = MAIN_NPC_IDS.slice().sort((a, b) => this.trust[b] - this.trust[a])[0];
    const strongest = NPCS[strongestId];
    const bondNames = bondedIds.map((id) => NPCS[id].shortName);
    const joinNames = (list) => (list.length <= 1 ? list[0] || '' : `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`);
    const battery = Math.round(this.battery);

    let tone = 'neutral';
    let stamp = 'SURVIVED';
    let eyebrow = 'DINNER HAS BEEN SERVED';
    let title = 'You Survived.';
    let subtitle = '';
    let desc = '';

    const reqBonds = this.activeRules?.requiredBonds || 1;
    const metBondGoal = bondedIds.length >= reqBonds;
    if (reason === 'burnout') {
      tone = 'lose';
      stamp = 'BURNT';
      eyebrow = 'THE SOCIAL BATTERY HAS LEFT THE CHAT';
      title = 'Social Battery Dead.';
      subtitle = 'You’re hiding in the bathroom till Diwali.';
      desc = 'The questions kept coming and your battery hit zero. You’re not tired — you’re emotionally unplugged. Next time, step away with a polite boundary before you hit 0, call Mummy ji once, or find Brownie.';
    } else if (onBalcony) {
      tone = 'neutral';
      stamp = 'ESCAPED';
      title = 'Balcony Escape.';
      subtitle = 'You survived dinner… from a safe distance.';
      desc = bondedIds.length
        ? `You had a warm bond waiting inside with ${joinNames(bondNames)} — and you chose the railing. The parathas were finished without you. So were the questions.`
        : 'The parathas were finished without you. So were the questions. The night air is great — but nobody at the table will remember who you are.';
    } else if (metBondGoal) {
      tone = 'win';
      stamp = this.mode === 'chaos' ? 'CHAOS WON' : this.mode === 'daily' ? 'DAILY WON' : 'SURVIVED';
      title = this.mode === 'chaos' ? 'You Conquered Chaos.' : 'You Survived Dinner.';
      subtitle = `Warm bond secured with ${joinNames(bondNames)}.`;
      desc = `You didn’t just dodge the questions — you actually connected. ${joinNames(bondNames)} will defend you at the next function. Somewhere between the chai and the taunts, a relative became family for real.`;
    } else {
      tone = 'neutral';
      stamp = 'ALMOST';
      title = 'You Survived. Barely.';
      subtitle = reqBonds > 1
        ? `You made it to dinner, but ${this.activeRules.label} needs ${reqBonds} warm bonds (${bondedIds.length}/${reqBonds}).`
        : 'You made it to dinner in one piece — but nobody inside is your ride-or-die yet.';
      desc = `You deflected, dodged and survived until the dinner bell, but you never hit the bond target. Next time, try a genuine compliment or two — trust ${GAME.WARM_TRUST} is the magic number.`;
    }

    const set = (id, text) => {
      const el = this.dom[id];
      if (el) el.textContent = text;
    };
    set('end-eyebrow', eyebrow);
    set('end-title', title);
    set('end-subtitle', subtitle);
    set('end-desc', desc);
    const stampEl = this.dom['end-stamp'];
    if (stampEl) {
      stampEl.textContent = stamp;
      stampEl.dataset.tone = tone;
    }
    const last = this.dom['end-last-words'];
    if (last) {
      if (this.lastReply) {
        last.innerHTML = `<b>LAST WORDS · ${UI.escapeHtml(this.lastReply.name)}</b>“${UI.escapeHtml(this.lastReply.text)}”`;
        last.classList.remove('is-hidden');
      } else {
        last.classList.add('is-hidden');
      }
    }

    const stats = [
      { label: 'BATTERY LEFT', value: `${battery}%`, sub: battery > 0 ? 'still standing' : 'completely drained' },
      { label: 'WARM BONDS', value: `${bondedIds.length}/4`, sub: bondedIds.length ? 'trust 55+' : 'none yet — say something nice!' },
      { label: 'COOLED DOWN', value: `${calmIds.length}/4`, sub: 'interest under 12' },
      { label: 'STRONGEST TRUST', value: `${Math.round(this.trust[strongestId])}%`, sub: strongest.shortName },
    ];
    if (this.dom['end-stats']) {
      this.dom['end-stats'].innerHTML = stats
        .map((s) => `<div class="end-stat"><span class="end-stat__label">${s.label}</span><span class="end-stat__value">${s.value}</span><span class="end-stat__sub">${UI.escapeHtml(s.sub)}</span></div>`)
        .join('');
    }

    const score = (tone === 'win' ? 1000 : tone === 'neutral' ? 500 : 100) + battery + bondedIds.length * 60 + calmIds.length * 25 + (this.mode === 'chaos' ? 150 : 0);
    const prevBest = readJson(BEST_KEY, null);
    const isBest = !prevBest || score > (Number(prevBest.score) || 0);
    if (isBest) {
      writeJson(BEST_KEY, { score, tone, title, stamp, battery, bonds: bondedIds.length, calm: calmIds.length, mode: this.mode, at: Date.now() });
    }
    const badges = readJson(BADGES_KEY, []);
    const unlock = (id) => { if (!badges.includes(id)) badges.push(id); };
    if (tone === 'win') unlock('survived');
    if (bondedIds.length === 4) unlock('diplomat');
    if (tone === 'win' && this.mode === 'chaos') unlock('chaos_win');
    if (tone === 'win' && this.mode === 'daily') unlock('daily_win');
    if (onBalcony && reason !== 'burnout') unlock('balcony');
    if (reason === 'burnout') unlock('burnt');
    writeJson(BADGES_KEY, badges);
    let streakNote = '';
    if (this.mode === 'daily' && tone === 'win') {
      const today = getTodayKey();
      const daily = readJson(DAILY_KEY, { lastDate: null, streak: 0 });
      const nextStreak = daily.lastDate === today ? daily.streak : (daily.streak || 0) + 1;
      writeJson(DAILY_KEY, { lastDate: today, streak: nextStreak });
      streakNote = ` · Daily streak: ${nextStreak}`;
    }
    const grid = MAIN_NPC_IDS.map((id) => {
      if (this.bonded[id]) return '💚';
      if (this.interests[id] < GAME.RESOLVE_INTEREST) return '🍵';
      if (this.interests[id] >= 75) return '🔥';
      return '🟡';
    }).join('');
    set('end-foot', `${grid}  ·  Badges: ${badges.length}/6${streakNote}${isBest ? ' · ★ New best!' : ' · One more try?'}`);
    UI.scatterPetals(this.dom['end-petals'], reason !== 'burnout');
    this.result = {
      reason, tone, stamp, title, subtitle, battery,
      bonds: bondedIds.length, calm: calmIds.length, onBalcony, score, isBest,
      modeLabel: this.activeRules?.label || 'Family Dinner',
      grid,
      badgesCount: badges.length,
    };
  }

  pulsePanel(cls) {
    const panel = this.dom['dialogue-panel'];
    if (!panel) return;
    panel.classList.remove(cls);
    void panel.offsetWidth;
    panel.classList.add(cls);
    window.setTimeout(() => panel.classList.remove(cls), cls === 'is-bond-glow' ? 1200 : 380);
  }

  recordGossip(npcId, kind, summary) {
    if (!summary) return;
    this.roomGossip.push({ npcId, kind, summary: String(summary).slice(0, 120) });
    if (this.roomGossip.length > 5) this.roomGossip.splice(0, this.roomGossip.length - 5);
    if (kind === 'overshare' || kind === 'rude') {
      UI.showToast(
        this.dom['toast-stack'],
        `<b>Gossip spread!</b> Other relatives may bring that up.`,
        { kind: 'warn', icon: '👂', duration: 2800 },
      );
    }
  }

  async copyResult() {
    const r = this.result;
    if (!r) return;
    const text = `Beta, Kitna Package Hai? (${r.modeLabel})\n${r.grid} · ${r.title} (${r.stamp})\n⚡ ${r.battery}% · ♥ ${r.bonds}/4 bonds · 🍵 ${r.calm}/4 cooled · 🏅 ${r.badgesCount}/6\nhttps://beta-kitna-package-hai.vercel.app`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch {
        copied = false;
      }
    }
    const btn = this.dom['share-btn'];
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = copied ? 'Copied! ✓' : 'Copy failed';
      window.setTimeout(() => {
        btn.textContent = prev;
      }, 2000);
    }
    this.audio.click?.();
    if (copied) this.audio.good?.();
  }
}
