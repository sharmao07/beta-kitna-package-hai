import { NPCS, MAIN_NPC_IDS, ALL_NPC_IDS } from '../shared/npcData.js';

export const $ = (id) => document.getElementById(id);

export function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ------------------------------------------------------------------ */
/*  Menu guest list                                                    */
/* ------------------------------------------------------------------ */

const CAST_TAGS = {
  meera: 'PACKAGE DEPT.',
  rajesh: 'SHAADI DEPT.',
  sharma: 'COMPARISON DEPT.',
  sushma: 'FEEDING DEPT.',
  riya: 'YOUR ALLY',
};

export function setupMenuCast(container) {
  container.innerHTML = '';
  for (const id of ALL_NPC_IDS) {
    const npc = NPCS[id];
    const row = document.createElement('div');
    row.className = 'cast-row';
    row.style.setProperty('--npc', npc.color);
    row.dataset.npc = id;
    row.innerHTML = `
      <span class="cast-row__avatar" aria-hidden="true">${escapeHtml(npc.name.charAt(0))}</span>
      <div class="cast-row__body">
        <div class="cast-row__name">${escapeHtml(npc.name)}</div>
        <div class="cast-row__role">${escapeHtml(npc.role)}</div>
        <div class="cast-row__quote">“${escapeHtml(npc.bubble)}”</div>
      </div>
      <span class="cast-row__tag${id === 'riya' ? ' cast-row__tag--ally' : ''}">${escapeHtml(CAST_TAGS[id] || 'GUEST')}</span>
    `;
    container.appendChild(row);
  }
}

/* ------------------------------------------------------------------ */
/*  HUD heat rows                                                      */
/* ------------------------------------------------------------------ */

export function setupHeatList(container) {
  container.innerHTML = '';
  const rows = {};
  for (const id of MAIN_NPC_IDS) {
    const npc = NPCS[id];
    const root = document.createElement('div');
    root.className = 'heat-row';
    root.style.setProperty('--npc', npc.color);
    root.dataset.npc = id;
    root.innerHTML = `
      <div class="heat-row__name">
        <span class="heat-row__dot" aria-hidden="true"></span>
        <span class="heat-row__alias">${escapeHtml(npc.shortName)}</span>
        <span class="heat-row__bond is-hidden">♥ BOND</span>
      </div>
      <span class="heat-row__value">0</span>
      <div class="heat-row__track"><i></i></div>
    `;
    container.appendChild(root);
    rows[id] = {
      root,
      value: root.querySelector('.heat-row__value'),
      fill: root.querySelector('.heat-row__track i'),
      bond: root.querySelector('.heat-row__bond'),
      lastValue: null,
      lastBonded: null,
      pulseTimer: null,
    };
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/*  World-projected NPC name tags                                      */
/* ------------------------------------------------------------------ */

export function setupTags(layer) {
  layer.innerHTML = '';
  const tags = {};
  for (const id of ALL_NPC_IDS) {
    const npc = NPCS[id];
    const root = document.createElement('div');
    root.className = `npc-tag${id === 'riya' ? ' is-ally' : ''}`;
    root.dataset.npc = id;
    root.style.setProperty('--npc', npc.color);
    root.innerHTML = `
      <div class="npc-tag__bubble"></div>
      <div class="npc-tag__pill">
        <span class="npc-tag__dot" aria-hidden="true"></span>
        <span class="npc-tag__name"></span>
        <span class="npc-tag__bond is-hidden" aria-hidden="true">♥</span>
      </div>
      <div class="npc-tag__meter"><i></i></div>
    `;
    layer.appendChild(root);
    tags[id] = {
      root,
      bubble: root.querySelector('.npc-tag__bubble'),
      name: root.querySelector('.npc-tag__name'),
      bond: root.querySelector('.npc-tag__bond'),
      meter: root.querySelector('.npc-tag__meter'),
      fill: root.querySelector('.npc-tag__meter i'),
      lastText: null,
      lastVisible: null,
      lastBubbleVisible: null,
      lastBonded: null,
      lastHot: null,
      lastResolved: null,
      lastInterest: null,
    };
  }
  return tags;
}

/* ------------------------------------------------------------------ */
/*  Toast stack                                                        */
/* ------------------------------------------------------------------ */

const MAX_TOASTS = 4;

export function showToast(container, message, { kind = 'info', icon = '!', duration = 4200 } = {}) {
  if (!container) return;
  while (container.children.length >= MAX_TOASTS) {
    container.firstElementChild?.remove();
  }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.dataset.kind = kind;
  toast.innerHTML = `<span class="toast__icon" aria-hidden="true">${escapeHtml(icon)}</span><span class="toast__text">${message}</span>`;
  container.appendChild(toast);
  const remove = () => {
    if (!toast.isConnected) return;
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 320);
  };
  const timer = window.setTimeout(remove, duration);
  toast.addEventListener('click', () => {
    window.clearTimeout(timer);
    remove();
  });
}

/* ------------------------------------------------------------------ */
/*  End-screen marigold petals                                         */
/* ------------------------------------------------------------------ */

export function scatterPetals(container, active = true) {
  container.innerHTML = '';
  if (!active) return;
  const colors = ['#f6a93b', '#ffbe55', '#e26a81', '#ffd37d', '#f58a1f', '#8ee0ae'];
  for (let i = 0; i < 16; i += 1) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    petal.style.left = `${3 + Math.random() * 94}%`;
    petal.style.setProperty('--petal-color', colors[i % colors.length]);
    petal.style.setProperty('--petal-dur', `${4 + Math.random() * 4}s`);
    petal.style.setProperty('--petal-delay', `${Math.random() * 5}s`);
    petal.style.setProperty('--petal-drift', `${-60 + Math.random() * 120}px`);
    petal.style.width = `${7 + Math.random() * 6}px`;
    petal.style.height = `${10 + Math.random() * 7}px`;
    container.appendChild(petal);
  }
}
