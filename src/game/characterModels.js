import * as THREE from 'three';

/**
 * Procedural low-poly relatives. No external assets: everything is primitives,
 * so the repo stays tiny and the game loads instantly.
 *
 * Local character faces +Z. Caller rotates the group toward the player.
 */

const MOOD_POSES = {
  neutral: {
    browY: 0,
    browL: 0.02,
    browR: -0.02,
    eyeY: 1,
    mouth: 'smileSoft',
    headTilt: 0,
  },
  warm: {
    browY: 0.022,
    browL: 0.04,
    browR: -0.04,
    eyeY: 0.82,
    mouth: 'smile',
    headTilt: 0.07,
  },
  delighted: {
    browY: 0.032,
    browL: 0.01,
    browR: -0.01,
    eyeY: 1.04,
    mouth: 'smileBig',
    headTilt: -0.05,
  },
  suspicious: {
    browY: 0.004,
    browL: 0.3,
    browR: 0.3,
    eyeY: 0.82,
    mouth: 'flat',
    headTilt: 0.11,
  },
  offended: {
    browY: -0.012,
    browL: -0.36,
    browR: 0.36,
    eyeY: 0.95,
    mouth: 'frown',
    headTilt: -0.06,
  },
};

function mat(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.72,
    metalness: options.metalness ?? 0.02,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  });
}

function add(parent, mesh, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function limb(radius, length, material, radialSegments = 12) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, radialSegments), material);
}

function sphere(radius, material, widthSegments = 24, heightSegments = 16) {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, widthSegments, heightSegments), material);
}

function cylinder(top, bottom, height, material, segments = 20) {
  return new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments), material);
}

function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function makeMouth(material) {
  const group = new THREE.Group();
  const arc = (rotationZ, scaleX = 1, scaleY = 1) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 6, 22, Math.PI), material);
    m.rotation.z = rotationZ;
    m.scale.set(scaleX, scaleY, 1);
    return m;
  };
  const smileSoft = arc(Math.PI, 0.82, 0.5);
  const smile = arc(Math.PI, 1, 0.86);
  const smileBig = arc(Math.PI, 1.08, 1.12);
  const frown = arc(0, 0.95, 0.86);
  const flat = box(0.095, 0.016, 0.024, material);
  const open = sphere(0.055, mat(0x2b1214, { roughness: 0.8 }), 16, 10);
  open.scale.set(0.86, 0.58, 0.4);
  open.position.z = -0.012;
  group.add(smileSoft, smile, smileBig, frown, flat, open);
  group.position.set(0, 1.565, 0.238);
  return { group, smileSoft, smile, smileBig, frown, flat, open };
}

function makeHead(look) {
  const head = new THREE.Group();

  const skin = mat(look.skin, { roughness: 0.62 });
  const skinShade = mat(new THREE.Color(look.skin).multiplyScalar(0.86).getHex(), { roughness: 0.7 });
  const hairMat = mat(look.hair, { roughness: 0.58 });
  const hairLight = mat(new THREE.Color(look.hair).lerp(new THREE.Color(0xffffff), 0.18).getHex(), { roughness: 0.6 });
  const eyeWhite = mat(0xfff8ec, { roughness: 0.35 });
  const pupil = mat(0x1b1310, { roughness: 0.25 });
  const lipMat = mat(look.moustache ? 0x5b2a22 : 0x7a2e37, { roughness: 0.6 });
  const browMat = mat(look.hair === 0x9a9a96 ? 0x777772 : 0x241815, { roughness: 0.6 });

  // Head + ears
  const skull = add(head, sphere(0.248, skin, 32, 24), [0, 1.68, 0], [0, 0, 0], [1, 1.04, 0.96]);
  add(head, sphere(0.057, skin, 16, 12), [-0.243, 1.67, 0], [0, 0, 0], [0.55, 1.05, 0.8]);
  add(head, sphere(0.057, skin, 16, 12), [0.243, 1.67, 0], [0, 0, 0], [0.55, 1.05, 0.8]);

  // Neck
  add(head, cylinder(0.09, 0.105, 0.14, skinShade, 16), [0, 1.475, -0.005]);

  // Nose
  add(head, sphere(0.052, skinShade, 16, 12), [0, 1.642, 0.243], [0, 0, 0], [0.82, 1.05, 0.86]);

  // Cheeks (subtle warm blush for the aunties)
  if (look.style === 'saree' || look.style === 'hoodie') {
    const blush = mat(0xd66a62, { roughness: 0.9, transparent: true, opacity: 0.22 });
    add(head, sphere(0.055, blush, 12, 8), [-0.155, 1.61, 0.2], [0, 0, 0], [1, 0.55, 0.14]);
    add(head, sphere(0.055, blush, 12, 8), [0.155, 1.61, 0.2], [0, 0, 0], [1, 0.55, 0.14]);
  }

  // Eyes
  const makeEye = (x) => {
    const g = new THREE.Group();
    g.position.set(x, 1.705, 0.217);
    const white = sphere(0.043, eyeWhite, 20, 14);
    white.scale.set(1, 1.05, 0.5);
    const iris = sphere(0.0225, pupil, 16, 12);
    iris.position.set(0, 0, 0.019);
    iris.scale.set(1, 1, 0.55);
    const glint = sphere(0.0065, mat(0xffffff, { roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.35 }), 8, 6);
    glint.position.set(-0.007, 0.008, 0.03);
    g.add(white, iris, glint);
    head.add(g);
    return g;
  };
  const eyeL = makeEye(-0.092);
  const eyeR = makeEye(0.092);

  // Eyelids (thin skin strips that close when blinking / unimpressed)
  const lidMat = mat(new THREE.Color(look.skin).multiplyScalar(0.9).getHex(), { roughness: 0.8 });
  const lidL = add(head, box(0.098, 0.018, 0.04, lidMat), [-0.092, 1.745, 0.226], [0, 0, 0.02]);
  const lidR = add(head, box(0.098, 0.018, 0.04, lidMat), [0.092, 1.745, 0.226], [0, 0, -0.02]);

  // Eyebrows
  const browL = add(head, box(0.105, 0.026, 0.036, browMat), [-0.095, 1.792, 0.228]);
  const browR = add(head, box(0.105, 0.026, 0.036, browMat), [0.095, 1.792, 0.228]);

  // Mouth
  const mouth = makeMouth(lipMat);
  head.add(mouth.group);

  // Moustache
  if (look.moustache) {
    const mMat = mat(look.hair, { roughness: 0.6 });
    add(head, sphere(0.06, mMat, 16, 10), [-0.062, 1.612, 0.245], [0, 0, 0.25], [1.1, 0.42, 0.45]);
    add(head, sphere(0.06, mMat, 16, 10), [0.062, 1.612, 0.245], [0, 0, -0.25], [1.1, 0.42, 0.45]);
  }

  // Hair
  if (look.balding) {
    // Side tufts + a little back hair for the jolly uncle.
    add(head, sphere(0.105, hairMat, 16, 12), [-0.208, 1.73, -0.035], [0, 0, 0.15], [0.55, 0.9, 1.05]);
    add(head, sphere(0.105, hairMat, 16, 12), [0.208, 1.73, -0.035], [0, 0, -0.15], [0.55, 0.9, 1.05]);
    add(head, sphere(0.12, hairMat, 16, 12), [0, 1.66, -0.18], [0, 0, 0], [1.4, 0.8, 0.55]);
  } else {
    const capGeo = new THREE.SphereGeometry(0.267, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, hairMat);
    add(head, cap, [0, 1.696, -0.018], [-0.19, 0, 0], [1.0, 1.04, 1.0]);
    // A soft side-swept fringe.
    add(head, sphere(0.13, hairMat, 18, 12), [-0.085, 1.84, 0.15], [0.25, 0, -0.35], [1.25, 0.5, 0.62]);
    add(head, sphere(0.1, hairLight, 16, 10), [0.105, 1.855, 0.12], [0.2, 0, 0.45], [1.1, 0.45, 0.55]);
  }

  if (look.bun) {
    add(head, sphere(0.115, hairMat, 20, 14), [0, 1.9, -0.14], [0, 0, 0], [1.05, 0.95, 1.0]);
    // A marigold-gold hair clip.
    add(head, sphere(0.036, mat(0xf2a93b, { roughness: 0.35, metalness: 0.35 }), 12, 8), [0.08, 1.9, -0.165], [0, 0, 0], [1, 0.7, 0.7]);
    add(head, sphere(0.03, mat(0xd9533b, { roughness: 0.45 }), 10, 8), [0.11, 1.93, -0.14]);
  }

  if (look.ponytail) {
    add(head, sphere(0.095, hairMat, 18, 12), [0, 1.77, -0.235], [0.35, 0, 0], [0.9, 0.9, 1.0]);
    add(head, limb(0.068, 0.3, hairMat, 14), [0.045, 1.53, -0.275], [0.28, 0, -0.16], [1, 1, 0.92]);
    add(head, sphere(0.045, mat(0xf2a93b, { roughness: 0.6 }), 12, 8), [0, 1.735, -0.25], [0, 0, 0], [1.25, 0.65, 0.9]);
  }

  // Bindi + earrings
  if (look.bindi) {
    add(head, sphere(0.02, mat(0xb52236, { roughness: 0.4 }), 12, 8), [0, 1.832, 0.21], [0.18, 0, 0], [1, 1, 0.36]);
  }
  if (look.earrings) {
    const gold = mat(0xe6b450, { roughness: 0.28, metalness: 0.55 });
    add(head, new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 6, 18), gold), [-0.263, 1.61, 0.0], [0, 0.25, 0], [1, 1.15, 1]);
    add(head, new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 6, 18), gold), [0.263, 1.61, 0.0], [0, -0.25, 0], [1, 1.15, 1]);
    add(head, sphere(0.02, gold, 10, 8), [-0.263, 1.645, 0.0]);
    add(head, sphere(0.02, gold, 10, 8), [0.263, 1.645, 0.0]);
  }

  // Glasses
  if (look.glasses) {
    const frameMat = mat(look.style === 'saree' ? 0x3d2418 : 0x26221f, { roughness: 0.35, metalness: 0.3 });
    const ringGeo = new THREE.TorusGeometry(0.07, 0.0105, 8, 28);
    add(head, new THREE.Mesh(ringGeo, frameMat), [-0.098, 1.705, 0.255], [0, 0, 0], [1.08, 0.94, 1]);
    add(head, new THREE.Mesh(ringGeo, frameMat), [0.098, 1.705, 0.255], [0, 0, 0], [1.08, 0.94, 1]);
    add(head, box(0.072, 0.014, 0.018, frameMat), [0, 1.72, 0.252]);
    add(head, box(0.012, 0.012, 0.27, frameMat), [-0.173, 1.72, 0.125]);
    add(head, box(0.012, 0.012, 0.27, frameMat), [0.173, 1.72, 0.125]);
  }

  return {
    head,
    eyeL,
    eyeR,
    browL,
    browR,
    lidL,
    lidR,
    mouth,
  };
}

function makeBody(group, look) {
  const outfit = mat(look.outfit, { roughness: 0.82 });
  const accent = mat(look.accent, { roughness: 0.74 });
  const bottom = mat(look.bottom, { roughness: 0.84 });
  const dark = mat(0x2a2220, { roughness: 0.82 });
  const skin = mat(look.skin, { roughness: 0.65 });
  const gold = mat(0xe6b450, { roughness: 0.32, metalness: 0.45 });

  // Legs + feet
  const legMat = look.style === 'saree' ? bottom : bottom;
  for (const side of [-1, 1]) {
    add(group, cylinder(0.085, 0.078, 0.55, legMat, 14), [side * 0.135, 0.37, 0]);
    const shoe = add(group, sphere(0.105, look.style === 'saree' ? accent : dark, 16, 10), [side * 0.135, 0.065, 0.055], [0, 0, 0], [0.95, 0.55, 1.5]);
    shoe.castShadow = true;
  }

  // Lower garment
  if (look.style === 'saree') {
    add(group, cylinder(0.29, 0.43, 0.84, outfit, 24), [0, 0.5, 0]);
    // Gold saree border
    add(group, cylinder(0.436, 0.445, 0.055, gold, 24), [0, 0.095, 0]);
    add(group, cylinder(0.295, 0.3, 0.045, gold, 24), [0, 0.9, 0]);
    // Pleats at the front
    add(group, box(0.23, 0.62, 0.035, mat(new THREE.Color(look.outfit).multiplyScalar(0.82).getHex(), { roughness: 0.84 })), [-0.045, 0.47, 0.292], [0.08, 0, 0.07]);
    add(group, box(0.035, 0.7, 0.04, gold), [-0.125, 0.46, 0.305], [0.08, 0, 0.07]);
  } else if (look.style === 'kurta') {
    add(group, cylinder(0.285, 0.355, 0.78, outfit, 20), [0, 0.47, 0]);
    add(group, cylinder(0.36, 0.362, 0.04, accent, 20), [0, 0.095, 0]);
  } else if (look.style === 'vest') {
    add(group, cylinder(0.27, 0.3, 0.3, bottom, 18), [0, 0.7, 0]);
  } else if (look.style === 'hoodie') {
    add(group, cylinder(0.29, 0.31, 0.22, outfit, 18), [0, 0.66, 0]);
    add(group, box(0.33, 0.13, 0.04, mat(new THREE.Color(look.outfit).multiplyScalar(0.8).getHex())), [0, 0.67, 0.275]);
  }

  // Torso
  if (look.style === 'saree') {
    add(group, limb(0.25, 0.27, bottom, 18), [0, 1.075, 0], [0, 0, 0], [1, 1, 0.82]);
    // Saree pallu: a diagonal drape from left hip to right shoulder.
    const pallu = add(group, box(0.24, 0.95, 0.035, outfit), [0.02, 1.06, 0.232], [0.02, 0, 0.58]);
    pallu.castShadow = true;
    add(group, box(0.05, 0.95, 0.042, gold), [0.145, 1.06, 0.238], [0.02, 0, 0.58]);
    add(group, box(0.05, 0.95, 0.042, gold), [-0.105, 1.06, 0.238], [0.02, 0, 0.58]);
    // Neckline
    add(group, sphere(0.085, skin, 14, 10), [0, 1.4, 0.155], [0, 0, 0], [1.0, 0.75, 0.45]);
    // Mangalsutra / necklace
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 22, Math.PI), gold);
    add(group, necklace, [0, 1.39, 0.21], [0.12, 0, Math.PI], [1, 0.9, 1]);
    add(group, sphere(0.022, mat(0x9e1d2f, { roughness: 0.35 }), 10, 8), [0, 1.295, 0.235], [0, 0, 0], [1, 1.2, 0.6]);
  } else if (look.style === 'kurta') {
    add(group, limb(0.255, 0.26, accent, 18), [0, 1.06, 0], [0, 0, 0], [1, 1, 0.8]);
    // Kurta collar + buttons
    add(group, box(0.2, 0.045, 0.05, outfit), [0, 1.345, 0.195]);
    for (let i = 0; i < 4; i += 1) {
      add(group, sphere(0.016, gold, 10, 6), [0, 1.27 - i * 0.085, 0.224 - i * 0.004]);
    }
    // Maroon pocket square / stole on the shoulder
    add(group, box(0.085, 0.4, 0.035, mat(0x5e1f2e, { roughness: 0.8 })), [0.15, 1.23, 0.2], [0, 0, 0.08]);
  } else if (look.style === 'vest') {
    add(group, limb(0.255, 0.26, outfit, 18), [0, 1.06, 0], [0, 0, 0], [1, 1, 0.82]);
    add(group, limb(0.24, 0.24, accent, 18), [0, 1.055, 0.036], [0, 0, 0], [1, 1, 0.8]);
    // Sweater vest V-neck in shirt colour
    add(group, new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.25, 3), outfit), [0, 1.28, 0.225], [0, 0, Math.PI], [1, 1, 0.25]);
    add(group, box(0.03, 0.045, 0.03, mat(0x9e2a3b, { roughness: 0.7 })), [0, 1.35, 0.19]);
    for (let i = 0; i < 3; i += 1) add(group, sphere(0.014, dark, 8, 6), [0, 1.19 - i * 0.1, 0.231]);
  } else if (look.style === 'hoodie') {
    add(group, limb(0.255, 0.25, outfit, 18), [0, 1.06, 0], [0, 0, 0], [1, 1, 0.82]);
    // Hood collar + drawstrings
    add(group, new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.065, 10, 22, Math.PI), mat(new THREE.Color(look.outfit).multiplyScalar(0.86).getHex(), { roughness: 0.85 })), [0, 1.33, -0.03], [Math.PI / 2, 0, 0], [1.15, 1.0, 1.0]);
    add(group, cylinder(0.009, 0.009, 0.2, mat(0xfff5df), 8), [-0.055, 1.2, 0.238], [0.05, 0, 0.02]);
    add(group, cylinder(0.009, 0.009, 0.18, mat(0xfff5df), 8), [0.055, 1.21, 0.238], [0.05, 0, -0.02]);
    // Front hoodie pocket
    add(group, box(0.25, 0.12, 0.03, mat(new THREE.Color(look.outfit).multiplyScalar(0.8).getHex())), [0, 0.875, 0.226]);
    // Tiny AC/DC-esque badge (just a dot)
    add(group, sphere(0.026, accent, 12, 8), [0.15, 1.23, 0.223], [0, 0, 0], [1, 1, 0.25]);
  }

  // Arms (pivot groups) — built at the shoulders so they can gesture.
  const arms = {};
  for (const side of [-1, 1]) {
    const sleeveMat = look.style === 'saree' ? bottom : outfit;
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.305, 1.32, 0);
    const sleeve = limb(0.072, 0.32, sleeveMat, 14);
    sleeve.position.y = -0.23;
    pivot.add(sleeve);
    if (look.style === 'saree') {
      // Short blouse sleeve + bangles + forearm.
      sleeve.scale.y = 0.72;
      sleeve.position.y = -0.175;
      const forearm = cylinder(0.052, 0.06, 0.26, skin, 14);
      add(pivot, forearm, [0, -0.4, 0]);
      const bangleMat = side === -1 ? gold : mat(0xc23b5a, { roughness: 0.35 });
      add(pivot, new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.014, 6, 18), gold), [0, -0.5, 0], [Math.PI / 2, 0, 0]);
      add(pivot, new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.012, 6, 18), bangleMat), [0, -0.45, 0], [Math.PI / 2, 0, 0]);
    }
    // Hand
    add(pivot, sphere(0.072, skin, 16, 12), [0, -0.555, 0], [0, 0, 0], [0.92, 1.08, 0.95]);
    pivot.rotation.z = side * 0.13;
    group.add(pivot);
    arms[side === -1 ? 'left' : 'right'] = pivot;
  }

  // Sushma's ladle — held like a queen's sceptre.
  if (look.ladle) {
    const right = arms.right;
    const steel = mat(0xcfd4d8, { roughness: 0.25, metalness: 0.75 });
    add(right, cylinder(0.012, 0.012, 0.4, steel, 10), [0.01, -0.66, 0.13], [0.95, 0, 0.1]);
    add(right, sphere(0.06, steel, 14, 10), [0.03, -0.76, 0.32], [0, 0, 0], [1, 0.45, 1.05]);
    right.rotation.set(-0.45, 0, 0.2);
  }

  // Riya is glued to her phone.
  if (look.phone) {
    const right = arms.right;
    right.rotation.set(-1.05, 0.1, 0.3);
    const phoneMat = mat(0x1a1c22, { roughness: 0.35 });
    const phone = add(right, box(0.095, 0.18, 0.016, phoneMat), [0, -0.58, 0.07], [-0.2, 0.1, 0.05]);
    const screen = add(phone, box(0.078, 0.145, 0.004, mat(0x8ecae6, { roughness: 0.25, emissive: 0x4aa8d8, emissiveIntensity: 1.5 })), [0, 0, 0.011]);
    screen.castShadow = false;
  }

  return { arms, gold };
}

export function createRelative(def) {
  const group = new THREE.Group();
  group.name = `relative-${def.id}`;

  const body = makeBody(group, def.look);
  const head = makeHead(def.look);
  group.add(head.head);

  const npc = {
    id: def.id,
    group,
    headGroup: head.head,
    face: head,
    arms: body.arms,
    baseArmRotations: {
      left: body.arms.left.rotation.clone(),
      right: body.arms.right.rotation.clone(),
    },
    mood: 'neutral',
    moodTime: 0,
    talkTime: 0,
    seed: def.id.length * 1.73 + def.name.length,
    scale: 0.92,
  };

  group.scale.setScalar(npc.scale);
  setRelativeMood(npc, 'neutral');
  return npc;
}

export function setRelativeMood(npc, mood) {
  const pose = MOOD_POSES[mood] || MOOD_POSES.neutral;
  npc.mood = mood;
  npc.moodTime = 0;
  const f = npc.face;
  f.browL.position.y = 1.792 + pose.browY;
  f.browR.position.y = 1.792 + pose.browY;
  f.browL.rotation.z = pose.browL;
  f.browR.rotation.z = pose.browR;
  f.eyeL.scale.y = pose.eyeY;
  f.eyeR.scale.y = pose.eyeY;

  // Mouth shape selection
  const m = f.mouth;
  m.smileSoft.visible = pose.mouth === 'smileSoft';
  m.smile.visible = pose.mouth === 'smile';
  m.smileBig.visible = pose.mouth === 'smileBig';
  m.flat.visible = pose.mouth === 'flat';
  m.frown.visible = pose.mouth === 'frown';
  m.open.visible = false;
}

/** Call when a reply lands or TTS starts, so the relative visibly talks. */
export function setRelativeTalking(npc, seconds = 2.2) {
  npc.talkTime = Math.max(npc.talkTime, seconds);
}

/**
 * Per-frame idle + gesture animation. `time` is elapsed seconds.
 * Caller handles world-space rotation toward the player.
 */
export function updateRelative(npc, dt, time) {
  const { group, face, arms } = npc;
  const t = time + npc.seed;

  // Gentle breathing / weight shift.
  group.position.y = Math.sin(t * 1.4) * 0.006;
  face.head.rotation.x = Math.sin(t * 0.9) * 0.018;
  face.head.rotation.z = Math.sin(t * 0.7) * 0.022;
  face.head.position.y = Math.sin(t * 1.1) * 0.004;

  // Natural blinking.
  const blinkPhase = (t * 0.37) % 1;
  const blink = blinkPhase > 0.965 ? 0.12 : 1;
  const baseEye = MOOD_POSES[npc.mood]?.eyeY ?? 1;
  face.lidL.scale.y = blink < 1 ? 3.2 : 1;
  face.lidR.scale.y = blink < 1 ? 3.2 : 1;
  face.eyeL.scale.y = baseEye * blink;
  face.eyeR.scale.y = baseEye * blink;

  const talking = npc.talkTime > 0;
  if (talking) {
    npc.talkTime = Math.max(0, npc.talkTime - dt);
    const flap = 0.55 + Math.abs(Math.sin(time * 15 + npc.seed)) * 0.65;
    face.mouth.open.visible = true;
    face.mouth.open.scale.y = 0.45 * flap;
    face.mouth.smileSoft.visible = false;
    face.mouth.smile.visible = false;
    face.mouth.smileBig.visible = false;
    face.mouth.flat.visible = false;
    face.mouth.frown.visible = false;
    face.head.rotation.x += Math.sin(time * 7.5 + npc.seed) * 0.03;
    face.head.rotation.z += Math.sin(time * 5.2 + npc.seed) * 0.035;
  } else {
    face.mouth.open.visible = false;
    const pose = MOOD_POSES[npc.mood] || MOOD_POSES.neutral;
    face.mouth.smileSoft.visible = pose.mouth === 'smileSoft';
    face.mouth.smile.visible = pose.mouth === 'smile';
    face.mouth.smileBig.visible = pose.mouth === 'smileBig';
    face.mouth.flat.visible = pose.mouth === 'flat';
    face.mouth.frown.visible = pose.mouth === 'frown';
  }

  // Arm gestures: keep Riya's phone arm steady unless she is talking.
  for (const side of ['left', 'right']) {
    const arm = arms[side];
    const base = npc.baseArmRotations[side];
    if (npc.id === 'riya' && side === 'right' && !talking) {
      arm.rotation.x = base.x + Math.sin(t * 1.2) * 0.025;
      arm.rotation.z = base.z;
      continue;
    }
    const raise = talking ? 0.72 : 0.07;
    const bob = Math.sin(t * 1.3 + (side === 'left' ? 0 : 1.4)) * 0.035;
    const gesture = talking ? Math.sin(time * 6.4 + (side === 'left' ? 0.4 : 1.9)) * 0.22 : 0;
    arm.rotation.x = base.x - raise + gesture + bob;
    arm.rotation.z = base.z + (side === 'left' ? -1 : 1) * (talking ? 0.12 : 0.01) * Math.abs(Math.sin(time * 3));
  }

  if (npc.moodTime >= 0) npc.moodTime += dt;
}

/** A very good boy. */
export function createDog() {
  const group = new THREE.Group();
  group.name = 'brownie';
  const brown = mat(0x9a5a2e, { roughness: 0.88 });
  const tan = mat(0xd79b61, { roughness: 0.82 });
  const dark = mat(0x231812, { roughness: 0.5 });
  const white = mat(0xfff7e8, { roughness: 0.4 });
  const red = mat(0xc23b5a, { roughness: 0.65 });

  const body = limb(0.18, 0.38, brown, 16);
  add(group, body, [0, 0.42, 0], [0, 0, Math.PI / 2]);
  // Chest patch
  add(group, sphere(0.12, tan, 16, 12), [0.22, 0.45, 0.105], [0, 0, 0], [0.9, 1.0, 0.55]);
  // Legs
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.095, 0.095]) {
      add(group, cylinder(0.052, 0.06, 0.3, brown, 12), [x, 0.16, z]);
      add(group, sphere(0.068, tan, 12, 8), [x + 0.025, 0.035, z], [0, 0, 0], [1.2, 0.5, 1]);
    }
  }
  // Head
  const head = new THREE.Group();
  head.position.set(0.44, 0.56, 0);
  add(head, sphere(0.17, brown, 20, 16), [0, 0, 0], [0, 0, 0], [0.95, 0.95, 0.95]);
  add(head, sphere(0.095, tan, 16, 10), [0.135, -0.045, 0], [0, 0, 0], [1.15, 0.75, 0.85]);
  add(head, sphere(0.036, dark, 12, 8), [0.225, -0.02, 0]);
  // Tongue
  add(head, sphere(0.028, mat(0xe26a75, { roughness: 0.7 }), 10, 8), [0.17, -0.09, 0.04], [0, 0, 0], [1.2, 0.6, 0.8]);
  // Eyes
  for (const z of [-0.095, 0.095]) {
    add(head, sphere(0.03, dark, 12, 10), [0.135, 0.05, z], [0, 0, 0], [0.7, 1, 1]);
    add(head, sphere(0.008, white, 8, 6), [0.162, 0.065, z + (z > 0 ? -0.012 : 0.012)]);
  }
  // Ears (floppy)
  add(head, sphere(0.075, brown, 14, 10), [-0.02, 0.03, -0.15], [0.1, 0, 0.45], [0.55, 1.25, 0.75]);
  add(head, sphere(0.075, brown, 14, 10), [-0.02, 0.03, 0.15], [-0.1, 0, 0.45], [0.55, 1.25, 0.75]);
  // Collar
  add(head, new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 22), red), [-0.08, 0.04, 0], [0, 0, Math.PI / 2], [1, 0.9, 1]);
  add(head, sphere(0.03, mat(0xf2a93b, { roughness: 0.3, metalness: 0.5 }), 10, 8), [-0.03, -0.11, 0.0]);
  group.add(head);

  // Tail (wagging pivot)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.38, 0.52, 0);
  const tail = limb(0.045, 0.26, brown, 10);
  tail.position.set(-0.08, 0.1, 0);
  tail.rotation.z = -0.95;
  tailPivot.add(tail);
  add(tailPivot, sphere(0.06, tan, 12, 8), [-0.18, 0.21, 0]);
  group.add(tailPivot);

  group.scale.setScalar(0.92);
  return { group, head, tailPivot };
}

export function updateDog(dog, time) {
  if (!dog) return;
  dog.tailPivot.rotation.x = Math.sin(time * 8.5) * 0.5;
  dog.head.rotation.z = Math.sin(time * 1.1) * 0.06;
  dog.head.rotation.y = Math.sin(time * 0.65) * 0.14;
  dog.group.position.y = Math.abs(Math.sin(time * 1.1)) * 0.008;
}
