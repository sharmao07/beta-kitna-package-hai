import * as THREE from 'three';
import {
  woodFloorTexture,
  balconyTileTexture,
  rugTexture,
  skyTexture,
  certificateTexture,
  familyPhotoTexture,
  awardTexture,
  clockFaceTexture,
  doorSignTexture,
  tvScreenTexture,
  promptPosterTexture,
} from './textures.js';

/**
 * The whole world is one warm living room + a balcony. Coordinates:
 *   +X → right, +Z → toward the camera/entrance, -Z → window/sofa.
 *   Player spawns near the entrance at (0, 4.0) looking toward -Z.
 */
export const ROOM = {
  halfWidth: 5.5,
  minZ: -4.5,
  maxZ: 4.7,
  height: 3.35,
  walk: { minX: -5.0, maxX: 5.0, minZ: -4.05, maxZ: 4.22 },
  balconyWalk: { minX: -7.68, maxX: -5.0, minZ: -1.55, maxZ: 0.85 },
};

export const NPC_POSITIONS = {
  meera: { x: 1.8, z: 1.5 },
  rajesh: { x: 0.82, z: -2.02 },
  sharma: { x: -2.82, z: -0.92 },
  sushma: { x: 3.25, z: -0.72 },
  riya: { x: -4.12, z: -2.12 },
};

export const DOG_POSITION = { x: -2.08, z: 0.64 };

export function isWalkable(x, z) {
  const inRoom = x >= ROOM.walk.minX && x <= ROOM.walk.maxX && z >= ROOM.walk.minZ && z <= ROOM.walk.maxZ;
  const inBalcony =
    x >= ROOM.balconyWalk.minX &&
    x <= ROOM.balconyWalk.maxX &&
    z >= ROOM.balconyWalk.minZ &&
    z <= ROOM.balconyWalk.maxZ;
  return inRoom || inBalcony;
}

/* ------------------------------------------------------------------ */
/*  Tiny helpers                                                       */
/* ------------------------------------------------------------------ */

function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map ?? null,
  });
}

function addMesh(parent, geometry, material, x, y, z, { rx = 0, ry = 0, rz = 0, cast = true, receive = true, sx = 1, sy = 1, sz = 1, name = '' } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function boxMesh(parent, w, h, d, material, x, y, z, opts = {}) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, opts);
}

function cylMesh(parent, rTop, rBot, h, material, x, y, z, opts = {}) {
  return addMesh(parent, new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 20), material, x, y, z, opts);
}

function sphereMesh(parent, radius, material, x, y, z, opts = {}) {
  return addMesh(parent, new THREE.SphereGeometry(radius, opts.seg || 20, opts.seg2 || 14), material, x, y, z, opts);
}

/* ------------------------------------------------------------------ */
/*  Fairy lights / marigold strings                                    */
/* ------------------------------------------------------------------ */

function addBulbString(parent, points, { radius = 0.045, colors = [0xffc55c, 0xff9b3d, 0xffe1a1], count = 28, wireColor = 0x2a1b14 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const sampled = curve.getPoints(count - 1);
  // Wire
  const wireGeo = new THREE.BufferGeometry().setFromPoints(sampled);
  const wire = new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: wireColor, transparent: true, opacity: 0.55 }));
  parent.add(wire);
  // Bulbs
  const bulbGeo = new THREE.SphereGeometry(radius, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, sampled.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < sampled.length; i += 1) {
    dummy.position.copy(sampled[i]);
    const droop = radius * 0.9 * (0.6 + 0.4 * Math.sin(i * 2.3));
    dummy.position.y -= droop;
    dummy.scale.setScalar(i % 4 === 0 ? 1.15 : 0.92);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    color.setHex(colors[i % colors.length]);
    bulbs.setColorAt(i, color);
  }
  bulbs.instanceMatrix.needsUpdate = true;
  if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  parent.add(bulbs);
  return bulbs;
}

/* ------------------------------------------------------------------ */
/*  Plants                                                             */
/* ------------------------------------------------------------------ */

function makePlant(x, z, { scale = 1, potColor = 0xb85a43, tall = true, seed = 1 } = {}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);

  const potMat = standard(potColor, { roughness: 0.9 });
  const soilMat = standard(0x2f2018, { roughness: 1 });
  const stemMat = standard(0x4d6b35, { roughness: 0.9 });
  const leafMats = [standard(0x2d6a4f, { roughness: 0.86 }), standard(0x3f8a5f, { roughness: 0.84 }), standard(0x5aa469, { roughness: 0.82 })];

  cylMesh(group, 0.27, 0.2, 0.42, potMat, 0, 0.21, 0, { seg: 24 });
  cylMesh(group, 0.3, 0.29, 0.07, standard(0x9a4635, { roughness: 0.9 }), 0, 0.415, 0, { seg: 24 });
  cylMesh(group, 0.24, 0.24, 0.025, soilMat, 0, 0.448, 0, { seg: 20 });

  const stemHeight = tall ? 1.15 : 0.6;
  cylMesh(group, 0.03, 0.045, stemHeight, stemMat, 0, 0.48 + stemHeight / 2, 0, { seg: 10 });

  const rnd = (n) => {
    const v = Math.sin(seed * 91.7 + n * 13.13) * 43758.5453;
    return v - Math.floor(v);
  };

  const leafCount = tall ? 12 : 8;
  for (let i = 0; i < leafCount; i += 1) {
    const angle = (i / leafCount) * Math.PI * 2 + rnd(i) * 0.7;
    const level = 0.62 + (i / leafCount) * stemHeight * 0.82 + rnd(i + 4) * 0.15;
    const spread = tall ? 0.32 + rnd(i + 8) * 0.24 : 0.26 + rnd(i + 8) * 0.18;
    const leaf = sphereMesh(
      group,
      0.2 + rnd(i + 12) * 0.08,
      leafMats[i % leafMats.length],
      Math.cos(angle) * spread,
      level,
      Math.sin(angle) * spread,
      { seg: 12, seg2: 8, sx: 1.35, sy: 0.32, sz: 0.7 },
    );
    leaf.rotation.y = -angle;
    leaf.rotation.z = (rnd(i) - 0.5) * 0.9;
    leaf.rotation.x = (rnd(i + 2) - 0.5) * 0.4;
  }
  // A few leaves at the crown
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const leaf = sphereMesh(group, 0.18, leafMats[(i + 1) % leafMats.length], Math.cos(angle) * 0.16, 0.56 + stemHeight + 0.05, Math.sin(angle) * 0.16, {
      seg: 12,
      seg2: 8,
      sx: 1.1,
      sy: 0.38,
      sz: 0.7,
    });
    leaf.rotation.y = -angle;
    leaf.rotation.z = 0.45;
  }
  return group;
}

/* ------------------------------------------------------------------ */
/*  Main builder                                                       */
/* ------------------------------------------------------------------ */

export function buildRoom(scene) {
  const colliders = { boxes: [], circles: [] };
  const root = new THREE.Group();
  root.name = 'room';
  scene.add(root);

  /* ----------------------------- Textures ----------------------------- */
  const floorTex = woodFloorTexture();
  const tileTex = balconyTileTexture();
  const rugTex = rugTexture();
  const skyTex = skyTexture();

  /* ----------------------------- Materials ---------------------------- */
  const wallMat = standard(0xb65d47, { roughness: 0.96 });
  const wallDarkMat = standard(0x9c4c3b, { roughness: 0.96 });
  const creamMat = standard(0xf0dfc2, { roughness: 0.9 });
  const creamLightMat = standard(0xf7ead4, { roughness: 0.88 });
  const woodMat = standard(0x4a2d1f, { roughness: 0.72 });
  const woodDarkMat = standard(0x2d1b13, { roughness: 0.74 });
  const woodLightMat = standard(0x8a5a36, { roughness: 0.7 });
  const goldMat = standard(0xe1b04e, { roughness: 0.3, metalness: 0.55 });
  const tealMat = standard(0x157d78, { roughness: 0.84 });
  const tealDarkMat = standard(0x0f5b58, { roughness: 0.86 });
  const roseMat = standard(0xc23b5a, { roughness: 0.84 });
  const marigoldMat = standard(0xf2a93b, { roughness: 0.78 });
  const creamFabricMat = standard(0xf2e3c8, { roughness: 0.9 });
  const blackIronMat = standard(0x1f1a1c, { roughness: 0.55, metalness: 0.45 });
  const terracottaMat = standard(0xb8563f, { roughness: 0.93 });

  /* ------------------------------ Floor ------------------------------- */
  const floorMat = standard(0xffffff, { roughness: 0.68, metalness: 0.02, map: floorTex });
  const floor = addMesh(root, new THREE.PlaneGeometry(11, 9.2), floorMat, 0, 0, 0.1, { rx: -Math.PI / 2, cast: false });
  floor.receiveShadow = true;

  // Balcony floor
  const balconyFloorMat = standard(0xffffff, { roughness: 0.86, map: tileTex });
  addMesh(root, new THREE.PlaneGeometry(2.65, 3.35), balconyFloorMat, -6.825, 0.012, -0.35, { rx: -Math.PI / 2, cast: false });
  // Threshold strip
  boxMesh(root, 0.16, 0.035, 2.45, woodMat, -5.42, 0.018, -0.35);

  /* ------------------------------ Ceiling ----------------------------- */
  addMesh(root, new THREE.PlaneGeometry(11, 9.2), standard(0xefdfc6, { roughness: 0.97 }), 0, ROOM.height, 0.1, { rx: Math.PI / 2, cast: false });
  // Beams
  boxMesh(root, 11, 0.16, 0.22, standard(0x42261a, { roughness: 0.8 }), 0, 3.26, -1.75);
  boxMesh(root, 11, 0.16, 0.22, standard(0x42261a, { roughness: 0.8 }), 0, 3.26, 1.65);

  /* ------------------------------- Walls ------------------------------ */
  // Back wall with a big window opening: x [-2.4, 2.4], y [0.95, 2.82]
  boxMesh(root, 3.1, 3.35, 0.18, wallMat, -3.95, 1.675, -4.5);
  boxMesh(root, 3.1, 3.35, 0.18, wallMat, 3.95, 1.675, -4.5);
  boxMesh(root, 4.8, 0.95, 0.18, wallDarkMat, 0, 0.475, -4.5);
  boxMesh(root, 4.8, 0.53, 0.18, wallMat, 0, 3.085, -4.5);

  // Left wall with balcony doorway opening: z [-1.6, 0.9], y [0, 2.56]
  boxMesh(root, 0.18, 3.35, 2.9, wallMat, -5.5, 1.675, -3.05);
  boxMesh(root, 0.18, 3.35, 3.8, wallMat, -5.5, 1.675, 2.8);
  boxMesh(root, 0.18, 0.79, 2.5, wallMat, -5.5, 2.955, -0.35);

  // Right wall
  boxMesh(root, 0.18, 3.35, 9.38, wallMat, 5.5, 1.675, 0.1);

  // Front wall (behind spawn)
  boxMesh(root, 11, 3.35, 0.18, wallMat, 0, 1.675, 4.7);

  /* --------------------------- Wainscoting ---------------------------- */
  const wainscot = (w, h, d, x, y, z) => {
    boxMesh(root, w, h, d, creamMat, x, y, z, { cast: false });
  };
  // Back wall panels (at z=-4.405 inside room)
  wainscot(3.1, 0.95, 0.05, -3.95, 0.56, -4.4);
  wainscot(3.1, 0.95, 0.05, 3.95, 0.56, -4.4);
  wainscot(4.8, 0.95, 0.05, 0, 0.56, -4.4);
  boxMesh(root, 3.1, 0.07, 0.08, creamLightMat, -3.95, 1.07, -4.39, { cast: false });
  boxMesh(root, 3.1, 0.07, 0.08, creamLightMat, 3.95, 1.07, -4.39, { cast: false });
  boxMesh(root, 4.8, 0.07, 0.08, creamLightMat, 0, 1.07, -4.39, { cast: false });
  boxMesh(root, 8.9, 0.13, 0.06, creamLightMat, 0, 0.065, -4.39, { cast: false });

  // Right wall panels (inside face around x=5.37)
  wainscot(0.05, 0.95, 9.0, 5.37, 0.56, 0.1);
  boxMesh(root, 0.08, 0.07, 9.05, creamLightMat, 5.36, 1.07, 0.1, { cast: false });
  boxMesh(root, 0.06, 0.13, 9.0, creamLightMat, 5.36, 0.065, 0.1, { cast: false });

  // Left wall panels
  wainscot(0.05, 0.95, 2.9, -5.37, 0.56, -3.05);
  wainscot(0.05, 0.95, 3.8, -5.37, 0.56, 2.8);
  boxMesh(root, 0.08, 0.07, 2.9, creamLightMat, -5.36, 1.07, -3.05, { cast: false });
  boxMesh(root, 0.08, 0.07, 3.8, creamLightMat, -5.36, 1.07, 2.8, { cast: false });

  // Front wall panels
  wainscot(10.9, 0.95, 0.05, 0, 0.56, 4.6);
  boxMesh(root, 10.95, 0.07, 0.08, creamLightMat, 0, 1.07, 4.59, { cast: false });
  boxMesh(root, 10.9, 0.13, 0.06, creamLightMat, 0, 0.065, 4.59, { cast: false });

  /* ------------------------------ Window ------------------------------ */
  // Sky + skyline behind the window
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });
  addMesh(root, new THREE.PlaneGeometry(12, 5.5), skyMat, 0, 1.8, -9.2, { cast: false, receive: false });
  // Balcony sky
  const skyMat2 = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });
  addMesh(root, new THREE.PlaneGeometry(12, 5.5), skyMat2, -9.7, 1.8, -0.35, { ry: Math.PI / 2, cast: false, receive: false });

  // Distant city silhouettes behind the window
  const skylineMat = standard(0x261c45, { roughness: 1 });
  const skyline = [
    { x: -4.7, w: 1.5, h: 1.7, d: 0.6 },
    { x: -3.25, w: 1.2, h: 2.15, d: 0.6 },
    { x: -1.9, w: 1.5, h: 1.35, d: 0.6 },
    { x: -0.45, w: 1.3, h: 2.3, d: 0.6 },
    { x: 1.0, w: 1.6, h: 1.55, d: 0.6 },
    { x: 2.5, w: 1.35, h: 2.05, d: 0.6 },
    { x: 3.95, w: 1.5, h: 1.65, d: 0.6 },
    { x: 5.2, w: 1.2, h: 2.2, d: 0.6 },
  ];
  const windowLightMat = new THREE.MeshBasicMaterial({ color: 0xffca75, toneMapped: false });
  for (const b of skyline) {
    boxMesh(root, b.w, b.h, b.d, skylineMat, b.x, b.h / 2 - 0.25, -7.6, { cast: false, receive: false });
    // lit windows
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        if ((r * 3 + c + Math.round(b.x * 10)) % 3 === 0) continue;
        const wx = b.x - b.w / 2 + 0.24 + c * (b.w - 0.48) / 2;
        const wy = 0.32 + r * 0.34;
        if (wy < b.h - 0.35) {
          addMesh(root, new THREE.PlaneGeometry(0.12, 0.17), windowLightMat, wx, wy, -7.29, { cast: false, receive: false });
        }
      }
    }
  }

  // Window frame + mullions
  boxMesh(root, 0.18, 2.05, 0.26, woodMat, -2.46, 1.89, -4.42);
  boxMesh(root, 0.18, 2.05, 0.26, woodMat, 2.46, 1.89, -4.42);
  boxMesh(root, 5.1, 0.17, 0.26, woodMat, 0, 2.86, -4.42);
  boxMesh(root, 5.22, 0.11, 0.38, woodMat, 0, 0.93, -4.3);
  boxMesh(root, 5.24, 0.1, 0.42, woodLightMat, 0, 0.985, -4.29);
  boxMesh(root, 0.07, 1.88, 0.13, woodMat, -0.82, 1.9, -4.44);
  boxMesh(root, 0.07, 1.88, 0.13, woodMat, 0.82, 1.9, -4.44);
  boxMesh(root, 4.75, 0.06, 0.13, woodMat, 0, 2.1, -4.44);
  // A hint of glass reflection
  addMesh(root, new THREE.PlaneGeometry(4.7, 1.8), new THREE.MeshBasicMaterial({ color: 0xffe4bd, transparent: true, opacity: 0.055, depthWrite: false }), 0, 1.9, -4.46, { cast: false, receive: false });

  // Curtains
  const curtainMat = standard(0x7b2430, { roughness: 0.95 });
  const curtainMat2 = standard(0x973241, { roughness: 0.95 });
  const makeCurtain = (side) => {
    const cx = side * 2.88;
    for (let i = 0; i < 5; i += 1) {
      const fold = cylMesh(root, 0.075, 0.095, 2.12, i % 2 ? curtainMat : curtainMat2, cx + side * i * 0.085, 1.84, -4.2, { seg: 10, cast: false });
      fold.scale.z = 0.72;
    }
    // curtain rod
    cylMesh(root, 0.025, 0.025, 0.22, goldMat, cx + side * 0.2, 1.18, -4.16, { rz: Math.PI / 2, seg: 10, cast: false });
  };
  makeCurtain(-1);
  makeCurtain(1);
  // Curtain rod across window
  cylMesh(root, 0.035, 0.035, 6.35, woodDarkMat, 0, 2.93, -4.28, { rz: Math.PI / 2, seg: 12, cast: false });
  sphereMesh(root, 0.085, goldMat, -3.2, 2.93, -4.28, { cast: false });
  sphereMesh(root, 0.085, goldMat, 3.2, 2.93, -4.28, { cast: false });

  /* --------------------------- Balcony doorway ------------------------ */
  // Wooden frame
  boxMesh(root, 0.24, 2.66, 0.16, woodMat, -5.42, 1.33, -1.65);
  boxMesh(root, 0.24, 2.66, 0.16, woodMat, -5.42, 1.33, 0.95);
  boxMesh(root, 0.3, 0.2, 2.78, woodMat, -5.42, 2.64, -0.35);
  // Paint a warm trim on the doorway
  boxMesh(root, 0.012, 2.58, 0.06, goldMat, -5.29, 1.32, -1.55, { cast: false });
  boxMesh(root, 0.012, 2.58, 0.06, goldMat, -5.29, 1.32, 0.85, { cast: false });

  // Marigold toran across the doorway
  addBulbString(
    root,
    [
      new THREE.Vector3(-5.28, 2.55, -1.56),
      new THREE.Vector3(-5.27, 2.36, -1.0),
      new THREE.Vector3(-5.27, 2.29, -0.35),
      new THREE.Vector3(-5.27, 2.37, 0.3),
      new THREE.Vector3(-5.28, 2.55, 0.86),
    ],
    { radius: 0.062, colors: [0xffb52e, 0xf58a1f, 0xffcf5a, 0xf2a93b], count: 27, wireColor: 0x4a5d2a },
  );
  // Toran across window top
  addBulbString(
    root,
    [
      new THREE.Vector3(-2.36, 2.93, -4.26),
      new THREE.Vector3(-1.2, 2.99, -4.24),
      new THREE.Vector3(0, 3.0, -4.23),
      new THREE.Vector3(1.2, 2.99, -4.24),
      new THREE.Vector3(2.36, 2.93, -4.26),
    ],
    { radius: 0.055, colors: [0xffb52e, 0xf58a1f, 0xffcf5a], count: 25, wireColor: 0x4a5d2a },
  );

  /* --------------------------- Balcony build -------------------------- */
  {
    // Railing
    const railZ = [-2.0, 1.3];
    for (const rz of railZ) {
      boxMesh(root, 2.7, 0.06, 0.06, blackIronMat, -6.825, 1.04, rz);
      boxMesh(root, 2.7, 0.045, 0.045, blackIronMat, -6.825, 0.18, rz);
      for (let i = 0; i <= 12; i += 1) {
        const bx = -8.1 + (i / 12) * 2.6;
        boxMesh(root, 0.028, 0.86, 0.028, blackIronMat, bx, 0.61, rz, { cast: false });
      }
    }
    // Front rail (x=-8.1)
    boxMesh(root, 0.065, 0.065, 3.36, blackIronMat, -8.1, 1.04, -0.35);
    boxMesh(root, 0.045, 0.045, 3.36, blackIronMat, -8.1, 0.18, -0.35);
    for (let i = 0; i <= 15; i += 1) {
      const bz = -2.0 + (i / 15) * 3.3;
      boxMesh(root, 0.028, 0.86, 0.028, blackIronMat, -8.1, 0.61, bz, { cast: false });
    }
    // Corner posts
    for (const [px, pz] of [
      [-8.1, -2.0],
      [-8.1, 1.3],
      [-5.5, -2.0],
      [-5.5, 1.3],
    ]) {
      boxMesh(root, 0.12, 1.18, 0.12, blackIronMat, px, 0.59, pz);
      sphereMesh(root, 0.085, blackIronMat, px, 1.21, pz, { seg: 14, seg2: 10 });
    }
    // Pergola beams overhead
    boxMesh(root, 2.85, 0.11, 0.13, woodDarkMat, -6.825, 2.92, -2.0);
    boxMesh(root, 2.85, 0.11, 0.13, woodDarkMat, -6.825, 2.92, 1.3);
    for (let i = 0; i < 5; i += 1) {
      boxMesh(root, 0.09, 0.09, 3.4, woodDarkMat, -8.0 + i * 0.55, 3.0, -0.35);
    }
    // Fairy lights along the railing
    addBulbString(
      root,
      [
        new THREE.Vector3(-8.14, 1.14, -1.95),
        new THREE.Vector3(-8.14, 0.98, -1.0),
        new THREE.Vector3(-8.14, 1.14, -0.35),
        new THREE.Vector3(-8.14, 0.98, 0.5),
        new THREE.Vector3(-8.14, 1.14, 1.25),
      ],
      { radius: 0.05, colors: [0xffcd6b, 0xffa64a, 0xffe6ad], count: 25 },
    );
    // Side string
    addBulbString(
      root,
      [
        new THREE.Vector3(-8.05, 1.0, -2.03),
        new THREE.Vector3(-7.2, 1.16, -2.03),
        new THREE.Vector3(-6.35, 1.0, -2.03),
        new THREE.Vector3(-5.58, 1.14, -2.03),
      ],
      { radius: 0.045, colors: [0xffcd6b, 0xffa64a, 0xffe6ad], count: 16 },
    );

    // Balcony skyline (left of balcony, beyond the railing)
    const balconySkyline = [
      { z: -2.6, w: 1.5, h: 1.8, x: -9.15 },
      { z: -1.35, w: 1.15, h: 2.3, x: -9.4 },
      { z: -0.1, w: 1.45, h: 1.5, x: -9.1 },
      { z: 1.0, w: 1.25, h: 2.0, x: -9.35 },
      { z: 2.1, w: 1.45, h: 1.6, x: -9.15 },
    ];
    for (const b of balconySkyline) {
      boxMesh(root, 0.65, b.h, b.w, skylineMat, b.x, b.h / 2 - 0.3, b.z, { cast: false, receive: false });
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          if ((r + c + Math.round(b.z * 10)) % 3 === 0) continue;
          const wy = 0.3 + r * 0.36;
          if (wy < b.h - 0.35) {
            addMesh(root, new THREE.PlaneGeometry(0.13, 0.18), windowLightMat, b.x + 0.331, wy, b.z - b.w / 2 + 0.28 + c * (b.w - 0.56) / 2, {
              ry: Math.PI / 2,
              cast: false,
              receive: false,
            });
          }
        }
      }
    }
    // A distant water tank + antenna for silhouette flavour
    cylMesh(root, 0.22, 0.22, 0.38, skylineMat, -9.15, 2.15, -1.35, { seg: 14, cast: false, receive: false });
    boxMesh(root, 0.3, 0.05, 0.3, skylineMat, -9.15, 2.36, -1.35, { cast: false, receive: false });
    cylMesh(root, 0.015, 0.015, 0.85, skylineMat, -9.4, 2.65, -1.35, { seg: 6, cast: false, receive: false });
    boxMesh(root, 0.025, 0.025, 0.36, skylineMat, -9.4, 2.86, -1.35, { cast: false, receive: false });

    // Balcony plants
    root.add(makePlant(-7.55, -1.58, { scale: 0.95, potColor: 0xb8563f, tall: true, seed: 2 }));
    root.add(makePlant(-7.55, 1.0, { scale: 0.82, potColor: 0x9f6a48, tall: false, seed: 5 }));
    colliders.circles.push({ x: -7.55, z: -1.58, r: 0.32 });
    colliders.circles.push({ x: -7.55, z: 1.0, r: 0.28 });

    // Tiny chai table on the balcony
    const table = new THREE.Group();
    table.position.set(-7.0, 0, -1.28);
    cylMesh(table, 0.27, 0.27, 0.045, woodMat, 0, 0.55, 0, { seg: 24 });
    cylMesh(table, 0.035, 0.05, 0.53, woodDarkMat, 0, 0.28, 0, { seg: 10 });
    cylMesh(table, 0.19, 0.21, 0.04, woodDarkMat, 0, 0.025, 0, { seg: 18 });
    // Chai glass
    cylMesh(table, 0.045, 0.034, 0.095, standard(0xf5ead8, { roughness: 0.25, transparent: true, opacity: 0.82 }), 0.05, 0.625, 0.02, { seg: 14 });
    cylMesh(table, 0.039, 0.03, 0.06, standard(0xb56c3f, { roughness: 0.35 }), 0.05, 0.615, 0.02, { seg: 14 });
    root.add(table);
    colliders.circles.push({ x: -7.0, z: -1.28, r: 0.3 });
  }

  /* ------------------------- Hanging pendant lamps -------------------- */
  const pendantLights = [];
  const makePendant = (x, z, shadeY, color = 0xf2a93b, intensity = 24) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const topY = ROOM.height;
    cylMesh(group, 0.013, 0.013, topY - (shadeY + 0.13), blackIronMat, 0, (topY + shadeY + 0.13) / 2, 0, { seg: 8, cast: false });
    // Shade (open cone)
    const shadeMat = standard(color, { roughness: 0.42, metalness: 0.28, side: THREE.DoubleSide });
    addMesh(group, new THREE.ConeGeometry(0.3, 0.28, 28, 1, true), shadeMat, 0, shadeY, 0, { cast: false });
    cylMesh(group, 0.045, 0.06, 0.07, goldMat, 0, shadeY + 0.17, 0, { seg: 14, cast: false });
    // Bulb (bright, bloom-friendly)
    const bulb = addMesh(group, new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffdfa4, toneMapped: false }), 0, shadeY - 0.1, 0, { cast: false, receive: false });
    // Small glow disc under the shade
    const glow = addMesh(
      group,
      new THREE.CircleGeometry(0.225, 28),
      new THREE.MeshBasicMaterial({ color: 0xffc06e, transparent: true, opacity: 0.75, side: THREE.DoubleSide, toneMapped: false }),
      0,
      shadeY - 0.145,
      0,
      { rx: Math.PI / 2, cast: false, receive: false },
    );
    root.add(group);
    const light = new THREE.PointLight(0xffb469, intensity, 7.5, 2);
    light.position.set(x, shadeY - 0.2, z);
    scene.add(light);
    pendantLights.push({ light, base: intensity, bulb, glow, seed: x * 1.7 + z });
  };
  makePendant(-0.7, -0.65, 2.68, 0xf2a93b, 15);
  makePendant(4.05, -1.55, 2.68, 0xe9c27a, 12);
  // Balcony hanging lantern (cooler light)
  {
    const group = new THREE.Group();
    group.position.set(-6.85, 0, -0.35);
    cylMesh(group, 0.013, 0.013, 0.55, blackIronMat, 0, 2.66, 0, { seg: 8, cast: false });
    addMesh(group, new THREE.ConeGeometry(0.26, 0.24, 8, 1, true), standard(0x2a2030, { roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), 0, 2.34, 0, { cast: false });
    addMesh(group, new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe3b0, toneMapped: false }), 0, 2.23, 0, { cast: false, receive: false });
    root.add(group);
    const light = new THREE.PointLight(0x8da8ff, 10, 5.5, 2);
    light.position.set(-6.85, 2.15, -0.35);
    scene.add(light);
    pendantLights.push({ light, base: 10, bulb: null, glow: null, seed: 7.7 });
  }

  /* ------------------------------ Ceiling fan ------------------------- */
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0, 3.34, 0.35);
  cylMesh(fanGroup, 0.05, 0.05, 0.16, blackIronMat, 0, -0.08, 0, { seg: 14 });
  cylMesh(fanGroup, 0.028, 0.028, 0.36, blackIronMat, 0, -0.32, 0, { seg: 10 });
  const fanHub = new THREE.Group();
  fanHub.position.y = -0.56;
  cylMesh(fanHub, 0.16, 0.13, 0.15, standard(0xd9c9ad, { roughness: 0.5, metalness: 0.25 }), 0, 0, 0, { seg: 24 });
  cylMesh(fanHub, 0.07, 0.1, 0.06, goldMat, 0, -0.1, 0, { seg: 18 });
  const bladeMat = standard(0x4c2e1f, { roughness: 0.55 });
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Group();
    blade.rotation.y = (i / 4) * Math.PI * 2;
    boxMesh(blade, 1.18, 0.024, 0.17, bladeMat, 0.68, 0, 0);
    boxMesh(blade, 0.16, 0.035, 0.1, goldMat, 0.24, 0, 0);
    fanHub.add(blade);
  }
  fanGroup.add(fanHub);
  root.add(fanGroup);

  /* ------------------------------- Rug -------------------------------- */
  const rugMat = standard(0xffffff, { roughness: 0.98, map: rugTex });
  addMesh(root, new THREE.PlaneGeometry(4.75, 3.3), rugMat, -0.5, 0.015, -0.75, { rx: -Math.PI / 2, cast: false });

  /* ------------------------------- Sofa ------------------------------- */
  {
    const g = new THREE.Group();
    g.position.set(-0.62, 0, -3.26);
    boxMesh(g, 3.32, 0.34, 0.96, tealDarkMat, 0, 0.29, 0);
    boxMesh(g, 3.32, 0.82, 0.25, tealDarkMat, 0, 0.86, -0.36, { rx: -0.08 });
    // rolled armrests
    for (const side of [-1, 1]) {
      boxMesh(g, 0.28, 0.6, 0.96, tealMat, side * 1.67, 0.55, 0);
      addMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.94, 18), tealMat, side * 1.67, 0.82, 0.0, { rx: Math.PI / 2 });
      // wooden feet
      for (const z of [-0.36, 0.36]) cylMesh(g, 0.035, 0.055, 0.13, woodDarkMat, side * 1.58, 0.065, z, { seg: 10 });
    }
    // seat cushions
    for (let i = -1; i <= 1; i += 1) {
      boxMesh(g, 1.02, 0.16, 0.76, standard(0x1a8a83, { roughness: 0.9 }), i * 1.04, 0.53, 0.06);
    }
    // back cushions
    const backMats = [marigoldMat, creamFabricMat, roseMat];
    for (let i = -1; i <= 1; i += 1) {
      sphereMesh(g, 0.36, backMats[i + 1], i * 1.04, 1.0, -0.22, { seg: 20, seg2: 12, sx: 1.38, sy: 1.05, sz: 0.36, rz: (i * 0.06) });
    }
    // throw pillows
    const pillow = (x, color, rz, ry = 0) => {
      const p = boxMesh(g, 0.42, 0.42, 0.15, color, x, 0.85, -0.03, { rz, ry });
      // round the pillow silhouette with a smaller front bump
      sphereMesh(g, 0.21, color, x, 0.85, 0.045, { seg: 14, seg2: 10, sx: 1.0, sy: 1.0, sz: 0.22, rz });
      return p;
    };
    pillow(-1.15, roseMat, 0.22, 0.25);
    pillow(1.16, goldMat, -0.18, -0.22);
    pillow(0.82, creamFabricMat, 0.12, -0.1);
    root.add(g);
    colliders.boxes.push({ minX: -2.45, maxX: 1.25, minZ: -3.98, maxZ: -2.68 });
  }

  /* --------------------------- Coffee table --------------------------- */
  {
    const g = new THREE.Group();
    g.position.set(-0.65, 0, -0.68);
    // top
    boxMesh(g, 1.55, 0.08, 0.84, woodMat, 0, 0.45, 0);
    boxMesh(g, 1.62, 0.035, 0.9, woodDarkMat, 0, 0.405, 0);
    // lower shelf
    boxMesh(g, 1.34, 0.045, 0.68, woodMat, 0, 0.19, 0);
    // legs carved-ish
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cylMesh(g, 0.045, 0.055, 0.42, woodDarkMat, sx * 0.68, 0.21, sz * 0.33, { seg: 12 });
        sphereMesh(g, 0.055, woodDarkMat, sx * 0.68, 0.42, sz * 0.33, { seg: 10, seg2: 8 });
      }
    }
    // Brass tray
    cylMesh(g, 0.3, 0.3, 0.028, goldMat, -0.26, 0.505, 0.02, { seg: 28 });
    cylMesh(g, 0.245, 0.245, 0.01, standard(0xc9963e, { roughness: 0.3, metalness: 0.55 }), -0.26, 0.523, 0.02, { seg: 28 });
    // Chai cups
    const cup = (x, z) => {
      cylMesh(g, 0.06, 0.048, 0.095, creamLightMat, x, 0.575, z, { seg: 18 });
      cylMesh(g, 0.052, 0.045, 0.008, standard(0x8f4a26, { roughness: 0.5 }), x, 0.624, z, { seg: 18 });
      addMesh(g, new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI), creamLightMat, x + 0.065, 0.575, z, { rz: -Math.PI / 2, ry: 0.2 });
    };
    cup(-0.42, -0.07);
    cup(-0.14, 0.09);
    // Snack bowl
    cylMesh(g, 0.18, 0.11, 0.085, tealMat, 0.38, 0.53, 0.02, { seg: 24 });
    const snackMat = standard(0xe4ad4e, { roughness: 0.8 });
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      sphereMesh(g, 0.045, snackMat, 0.38 + Math.cos(a) * 0.075, 0.59 + (i % 2) * 0.02, 0.02 + Math.sin(a) * 0.065, { seg: 10, seg2: 8, sx: 1.25, sy: 0.6, sz: 0.85 });
    }
    // Magazine
    boxMesh(g, 0.34, 0.025, 0.25, standard(0x1b5e5a, { roughness: 0.7 }), 0.38, 0.455, -0.22, { ry: 0.3 });
    boxMesh(g, 0.3, 0.02, 0.2, standard(0xf4d9a6, { roughness: 0.8 }), 0.38, 0.475, -0.22, { ry: 0.18 });
    root.add(g);
    colliders.boxes.push({ minX: -1.48, maxX: 0.18, minZ: -1.15, maxZ: -0.21 });
  }

  /* ---------------------------- Buffet table -------------------------- */
  {
    const g = new THREE.Group();
    g.position.set(4.58, 0, -1.66);
    // table
    boxMesh(g, 0.95, 0.08, 2.35, woodDarkMat, 0, 0.84, 0);
    // tablecloth
    boxMesh(g, 0.99, 0.055, 2.4, creamFabricMat, 0, 0.895, 0);
    boxMesh(g, 0.99, 0.24, 0.035, creamFabricMat, 0, 0.78, 1.2, { cast: false });
    boxMesh(g, 0.99, 0.24, 0.035, creamFabricMat, 0, 0.78, -1.2, { cast: false });
    // gold runner
    boxMesh(g, 0.3, 0.015, 2.34, standard(0x7b2430, { roughness: 0.8 }), 0, 0.93, 0);
    boxMesh(g, 0.34, 0.012, 2.34, goldMat, 0, 0.925, 0, { cast: false });
    boxMesh(g, 0.3, 0.015, 2.34, standard(0x7b2430, { roughness: 0.8 }), 0, 0.934, 0);
    // legs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxMesh(g, 0.075, 0.84, 0.075, woodDarkMat, sx * 0.39, 0.42, sz * 1.07);

    // Big brass pot (dal / biryani) with a lid and handles
    cylMesh(g, 0.25, 0.23, 0.25, standard(0xb87a2f, { roughness: 0.3, metalness: 0.62 }), 0, 1.06, -0.66, { seg: 28 });
    cylMesh(g, 0.265, 0.265, 0.035, standard(0xd5983f, { roughness: 0.28, metalness: 0.65 }), 0, 1.195, -0.66, { seg: 28 });
    sphereMesh(g, 0.055, goldMat, 0, 1.245, -0.66);
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.TorusGeometry(0.055, 0.018, 6, 14, Math.PI), goldMat, s * 0.27, 1.08, -0.66, { ry: Math.PI / 2, rz: s * 0.1 });
    }

    // Stack of plates
    for (let i = 0; i < 5; i += 1) {
      cylMesh(g, 0.16, 0.14, 0.018, standard(0xf8eedb, { roughness: 0.35 }), 0.16, 0.945 + i * 0.02, 0.42, { seg: 24 });
    }
    // Samosa plate
    cylMesh(g, 0.25, 0.21, 0.03, standard(0xf8eedb, { roughness: 0.35 }), 0.02, 0.943, 0.66, { seg: 28 });
    const samosaMat = standard(0xd89338, { roughness: 0.85 });
    for (const [sx, sz, ry, rz] of [
      [-0.06, 0.62, 0.4, 1.9],
      [0.08, 0.66, 2.2, 1.7],
      [0.02, 0.74, 4.1, 1.85],
      [-0.1, 0.72, 5.2, 1.75],
    ]) {
      addMesh(g, new THREE.ConeGeometry(0.075, 0.16, 4), samosaMat, sx, 0.995, sz, { rx: rz, ry, rz: 0.2 });
    }

    // Bowl of gulab jamun
    cylMesh(g, 0.17, 0.11, 0.085, tealMat, -0.16, 0.98, 0.15, { seg: 24 });
    const jamunMat = standard(0x7a3a1b, { roughness: 0.45 });
    for (const [jx, jz] of [
      [-0.2, 0.12],
      [-0.1, 0.1],
      [-0.17, 0.21],
      [-0.08, 0.2],
    ]) {
      sphereMesh(g, 0.045, jamunMat, jx, 1.03, jz, { seg: 12, seg2: 8 });
    }

    // Flower vase (marigolds)
    cylMesh(g, 0.06, 0.08, 0.26, tealDarkMat, 0.22, 1.04, -0.08, { seg: 18 });
    for (const [fx, fy, fz, col] of [
      [0.22, 1.27, -0.08, 0xf2a93b],
      [0.15, 1.23, -0.02, 0xffb52e],
      [0.29, 1.22, -0.13, 0xf58a1f],
      [0.2, 1.31, -0.15, 0xffcf5a],
      [0.3, 1.26, -0.03, 0xf2a93b],
    ]) {
      cylMesh(g, 0.009, 0.009, 0.26, standard(0x4d6b35, { roughness: 0.9 }), fx - 0.015, fy - 0.06, fz + 0.01, { rz: (fx - 0.22) * 2.2, seg: 6, cast: false });
      sphereMesh(g, 0.055, standard(col, { roughness: 0.8 }), fx, fy, fz, { seg: 10, seg2: 8 });
    }
    root.add(g);
    colliders.boxes.push({ minX: 4.05, maxX: 5.3, minZ: -2.95, maxZ: -0.3 });
  }

  /* --------------------------- Indoor plants -------------------------- */
  root.add(makePlant(-4.72, -3.82, { scale: 1.15, potColor: 0x9f6a48, tall: true, seed: 3 }));
  colliders.circles.push({ x: -4.72, z: -3.82, r: 0.36 });
  root.add(makePlant(-4.82, 3.82, { scale: 1.02, potColor: 0xb8563f, tall: true, seed: 8 }));
  colliders.circles.push({ x: -4.82, z: 3.82, r: 0.34 });
  // A little tulsi on the window sill
  {
    const g = new THREE.Group();
    g.position.set(2.15, 1.04, -4.22);
    cylMesh(g, 0.09, 0.07, 0.13, terracottaMat, 0, 0.065, 0, { seg: 16 });
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      sphereMesh(g, 0.07, standard(i % 2 ? 0x3f8a5f : 0x2d6a4f, { roughness: 0.85 }), Math.cos(a) * 0.07, 0.2 + (i % 2) * 0.04, Math.sin(a) * 0.07, { seg: 10, seg2: 8, sx: 1.25, sy: 0.55, sz: 0.7 });
    }
    root.add(g);
  }

  /* --------------------------- Wall frames (right) -------------------- */
  const addFramed = (texture, x, y, z, w, h, ry, frameColor = 0x3a2419, matWidth = 0.07) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const frameMat = standard(frameColor, { roughness: 0.45, metalness: 0.3 });
    boxMesh(g, w + matWidth * 2, h + matWidth * 2, 0.055, frameMat, 0, 0, 0, { cast: false });
    boxMesh(g, w + 0.07, h + 0.07, 0.05, standard(0xf6ead4, { roughness: 0.9 }), 0, 0, 0.01, { cast: false });
    addMesh(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), 0, 0, 0.04, { cast: false, receive: false });
    // tiny nail
    sphereMesh(g, 0.025, goldMat, 0, h / 2 + matWidth + 0.035, 0.01, { cast: false });
    root.add(g);
  };

  const photoLoader = new THREE.TextureLoader();
  const loadPhoto = (url, fallback) => {
    const tex = photoLoader.load(url, (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 4;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex || fallback();
  };

  addFramed(certificateTexture(), 5.35, 2.12, -3.12, 1.3, 0.94, -Math.PI / 2, 0x6b4a1f, 0.085);
  addFramed(loadPhoto('/memes/cat-sharma.jpg', familyPhotoTexture), 5.35, 2.12, -1.55, 1.2, 0.86, -Math.PI / 2, 0x2e1c14, 0.075);
  addFramed(loadPhoto('/memes/cat-package.jpg', awardTexture), 5.35, 2.1, 0.05, 1.15, 0.83, -Math.PI / 2, 0x5b3a1c, 0.075);

  // Clock on right wall
  {
    const g = new THREE.Group();
    g.position.set(5.36, 2.2, 1.55);
    g.rotation.y = -Math.PI / 2;
    const clockMat = new THREE.MeshBasicMaterial({ map: clockFaceTexture(), transparent: true, toneMapped: false });
    addMesh(g, new THREE.CircleGeometry(0.37, 44), clockMat, 0, 0, 0.02, { cast: false, receive: false });
    addMesh(g, new THREE.TorusGeometry(0.38, 0.035, 12, 48), standard(0x3a2419, { roughness: 0.4, metalness: 0.3 }), 0, 0, 0.025, { cast: false });
    root.add(g);
  }

  // Small shelf with a lucky bamboo below the clock
  boxMesh(root, 0.22, 0.04, 0.95, woodMat, 5.3, 1.33, 1.55);
  for (const z of [1.2, 1.9]) boxMesh(root, 0.14, 0.24, 0.04, woodDarkMat, 5.34, 1.2, z);
  {
    const g = new THREE.Group();
    g.position.set(5.3, 1.35, 1.5);
    cylMesh(g, 0.09, 0.075, 0.15, standard(0xf3e7d4, { roughness: 0.4 }), 0, 0.075, 0, { seg: 16 });
    for (let i = 0; i < 4; i += 1) {
      cylMesh(g, 0.016, 0.02, 0.5 + i * 0.07, standard(0x4b8a52, { roughness: 0.7 }), -0.03 + i * 0.02, 0.4, -0.045 + i * 0.03, { rz: (i - 1.5) * 0.08, rx: (i - 1.5) * 0.06, seg: 8 });
    }
    root.add(g);
  }

  /* -------------------------- Front door + console -------------------- */
  {
    // Door
    const doorG = new THREE.Group();
    doorG.position.set(1.72, 0, 4.61);
    boxMesh(doorG, 1.3, 2.38, 0.08, creamMat, 0, 1.19, -0.025, { cast: false });
    boxMesh(doorG, 1.12, 2.2, 0.07, woodMat, 0, 1.1, -0.07, { cast: false });
    boxMesh(doorG, 0.88, 0.82, 0.035, standard(0x5b3825, { roughness: 0.68 }), 0, 1.55, -0.115, { cast: false });
    boxMesh(doorG, 0.88, 0.58, 0.035, standard(0x5b3825, { roughness: 0.68 }), 0, 0.64, -0.115, { cast: false });
    sphereMesh(doorG, 0.055, goldMat, -0.43, 1.12, -0.16, { cast: false });
    // Door sign
    addMesh(doorG, new THREE.PlaneGeometry(1.25, 0.54), new THREE.MeshBasicMaterial({ map: doorSignTexture(), toneMapped: false }), 0, 2.63, -0.2, { cast: false, receive: false });
    root.add(doorG);

    // Console table on the front-left
    const g = new THREE.Group();
    g.position.set(-2.85, 0, 4.38);
    boxMesh(g, 1.55, 0.62, 0.46, woodMat, 0, 0.37, 0);
    boxMesh(g, 1.63, 0.055, 0.52, woodDarkMat, 0, 0.705, 0);
    boxMesh(g, 0.7, 0.42, 0.03, standard(0x5b3825, { roughness: 0.7 }), -0.36, 0.4, -0.24);
    boxMesh(g, 0.7, 0.42, 0.03, standard(0x5b3825, { roughness: 0.7 }), 0.36, 0.4, -0.24);
    sphereMesh(g, 0.028, goldMat, -0.05, 0.4, -0.27, { cast: false });
    sphereMesh(g, 0.028, goldMat, 0.05, 0.4, -0.27, { cast: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxMesh(g, 0.06, 0.12, 0.06, woodDarkMat, sx * 0.68, 0.06, sz * 0.17);
    // Landline phone (the fake-call prop)
    boxMesh(g, 0.3, 0.075, 0.21, standard(0x7b2430, { roughness: 0.45 }), -0.38, 0.77, 0.03, { ry: 0.16 });
    boxMesh(g, 0.32, 0.06, 0.07, standard(0x9e3343, { roughness: 0.42 }), -0.4, 0.835, 0.015, { ry: 0.16, rz: 0.03 });
    sphereMesh(g, 0.035, standard(0xf1e3cb, { roughness: 0.4 }), -0.52, 0.84, 0.04, { cast: false });
    sphereMesh(g, 0.035, standard(0xf1e3cb, { roughness: 0.4 }), -0.28, 0.84, -0.025, { cast: false });
    // Small brass diya
    cylMesh(g, 0.075, 0.055, 0.04, goldMat, 0.25, 0.755, 0.06, { seg: 18 });
    sphereMesh(g, 0.035, new THREE.MeshBasicMaterial({ color: 0xffc65c, toneMapped: false }), 0.25, 0.8, 0.06, { seg: 10, seg2: 8, sy: 1.4, cast: false });
    root.add(g);
    colliders.boxes.push({ minX: -3.68, maxX: -2.02, minZ: 4.08, maxZ: 4.65 });
  }

  // "Tonight's menu" poster on the front wall beside the door
  addFramed(promptPosterTexture(), -0.45, 2.2, 4.59, 1.2, 0.9, Math.PI, 0x2e1c14, 0.06);

  // A small barish-clock style wall hanging above console? Keep the console top clean.

  /* --------------------------- String lights -------------------------- */
  addBulbString(
    root,
    [
      new THREE.Vector3(-5.15, 3.1, -4.32),
      new THREE.Vector3(-2.5, 2.82, -4.3),
      new THREE.Vector3(0, 2.72, -4.28),
      new THREE.Vector3(2.5, 2.82, -4.3),
      new THREE.Vector3(5.15, 3.1, -4.32),
    ],
    { radius: 0.045, count: 36, colors: [0xffc55c, 0xff9b3d, 0xffe1a1, 0xffb347] },
  );
  addBulbString(
    root,
    [
      new THREE.Vector3(-5.1, 3.12, 4.45),
      new THREE.Vector3(-2.2, 2.84, 4.4),
      new THREE.Vector3(0.5, 2.74, 4.38),
      new THREE.Vector3(3.0, 2.86, 4.4),
      new THREE.Vector3(5.1, 3.12, 4.45),
    ],
    { radius: 0.042, count: 32, colors: [0xffc55c, 0xff9b3d, 0xffe1a1, 0xffb347] },
  );

  /* ------------------------- TV / sideboard (right-front) ------------- */
  {
    const g = new THREE.Group();
    g.position.set(4.95, 0, 2.85);
    boxMesh(g, 0.55, 0.62, 1.8, woodDarkMat, 0, 0.37, 0);
    boxMesh(g, 0.61, 0.055, 1.88, woodMat, 0, 0.705, 0);
    boxMesh(g, 0.03, 0.44, 0.8, standard(0x5b3825, { roughness: 0.7 }), -0.285, 0.38, -0.43);
    boxMesh(g, 0.03, 0.44, 0.8, standard(0x5b3825, { roughness: 0.7 }), -0.285, 0.38, 0.43);
    sphereMesh(g, 0.03, goldMat, -0.31, 0.38, -0.07, { cast: false });
    sphereMesh(g, 0.03, goldMat, -0.31, 0.38, 0.07, { cast: false });
    for (const z of [-0.76, 0.76]) for (const x of [-0.19, 0.19]) boxMesh(g, 0.055, 0.12, 0.055, woodMat, x, 0.06, z);
    // CRT television
    boxMesh(g, 0.42, 0.56, 0.72, standard(0x2a2424, { roughness: 0.55 }), 0.03, 1.01, 0);
    const tvMat = new THREE.MeshBasicMaterial({ map: tvScreenTexture(), toneMapped: false });
    addMesh(g, new THREE.PlaneGeometry(0.56, 0.42), tvMat, -0.185, 1.02, -0.02, { ry: -Math.PI / 2, cast: false, receive: false });
    boxMesh(g, 0.1, 0.04, 0.42, standard(0x1f1a1a), 0.03, 0.75, 0);
    // antenna
    cylMesh(g, 0.008, 0.008, 0.5, standard(0x777777, { metalness: 0.6, roughness: 0.3 }), 0.08, 1.42, -0.08, { rz: 0.5, seg: 6, cast: false });
    cylMesh(g, 0.008, 0.008, 0.5, standard(0x777777, { metalness: 0.6, roughness: 0.3 }), 0.08, 1.42, 0.08, { rz: -0.5, seg: 6, cast: false });
    root.add(g);
    colliders.boxes.push({ minX: 4.55, maxX: 5.35, minZ: 1.85, maxZ: 3.85 });
  }

  /* ------------------------- Dust motes in the light ------------------ */
  const dustCount = 170;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = -3.5 + Math.random() * 7;
    dustPositions[i * 3 + 1] = 0.6 + Math.random() * 2.5;
    dustPositions[i * 3 + 2] = -4.0 + Math.random() * 5.5;
    dustSeed[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffd8a8,
    size: 0.028,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  root.add(dust);

  /* -------------------------- Return world API ------------------------ */
  const anchors = {
    balcony: new THREE.Vector3(-7.25, 0, 0.22),
    buffet: new THREE.Vector3(3.82, 0, -1.35),
    dog: new THREE.Vector3(DOG_POSITION.x, 0, DOG_POSITION.z),
  };

  const update = (time, dt) => {
    fanHub.rotation.y += dt * 1.15;
    for (const p of pendantLights) {
      if (p.light) p.light.intensity = p.base * (0.94 + Math.sin(time * 1.7 + p.seed) * 0.035 + Math.sin(time * 4.1 + p.seed * 2.3) * 0.015);
    }
    // drifting dust
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i += 1) {
      const s = dustSeed[i];
      arr[i * 3] += Math.sin(time * 0.23 + s) * 0.0009;
      arr[i * 3 + 1] += Math.cos(time * 0.31 + s * 1.7) * 0.0008 + 0.0003;
      arr[i * 3 + 2] += Math.sin(time * 0.19 + s * 2.1) * 0.0006;
      if (arr[i * 3 + 1] > 3.2) arr[i * 3 + 1] = 0.55;
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return { root, colliders, anchors, update, fanHub };
}
