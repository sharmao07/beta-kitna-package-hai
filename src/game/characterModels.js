import * as THREE from 'three';

/**
 * Hand-built stylized relatives. Everything is procedural Three.js geometry,
 * so there are no external model files and the game still loads instantly.
 *
 * This pass keeps the chunky, readable silhouettes of the original low-poly
 * cast and upgrades the craft:
 *  - lathed, A-line garments instead of straight cylinders
 *  - a curved saree pallu + pleat panel with woven gold borders
 *  - shaped faces: layered eyes, arched brows, nose bridge, lips, blush
 *  - two-joint arms with cuffs, hands, bangles and wrist watches
 *  - styled hair: gajra around the bun, side-part, ponytail tuck, marigold clip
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

/* ------------------------------------------------------------------ */
/*  Small mesh helpers                                                 */
/* ------------------------------------------------------------------ */

function mat(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.72,
    metalness: options.metalness ?? 0.02,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
    depthWrite: options.depthWrite ?? true,
  });
}

function cloth(color, options = {}) {
  return mat(color, { roughness: 0.84, side: THREE.DoubleSide, ...options });
}

function shade(color, factor = 0.82) {
  return new THREE.Color(color).multiplyScalar(factor).getHex();
}

function add(parent, mesh, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadows = true) {
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.scale.set(...scale);
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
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

function torus(radius, tube, material, arc = Math.PI * 2, radial = 8, tubular = 24) {
  return new THREE.Mesh(new THREE.TorusGeometry(radius, tube, radial, tubular, arc), material);
}

/** Surface of revolution around Y, flattened front-to-back into a human-ish oval. */
function lathe(profile, material, depth = 0.8, segments = 32) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, segments), material);
  mesh.scale.z = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Interpolate radius along a bottom-to-top [radius, y] profile. */
function profileRadius(profile, y) {
  if (y <= profile[0][1]) return profile[0][0];
  for (let i = 0; i < profile.length - 1; i += 1) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(0.0001, y1 - y0);
  }
  return profile[profile.length - 1][0];
}

/** Front-facing Z of a lathed garment at (x, y), so details hug the cloth. */
function frontZ(profile, y, x = 0, depth = 0.8, extra = 0) {
  const r = profileRadius(profile, y);
  return depth * Math.sqrt(Math.max(0.002, r * r - x * x)) + extra;
}

/** Curved cloth ribbon. pointFn(u, v) -> [x, y, z], u in [-1, 1], v in [0, 1]. */
function ribbonGeometry(pointFn, uSeg = 10, vSeg = 28) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= vSeg; j += 1) {
    const v = j / vSeg;
    for (let i = 0; i <= uSeg; i += 1) {
      const u = (i / uSeg) * 2 - 1;
      const [x, y, z] = pointFn(u, v);
      positions.push(x, y, z);
      uvs.push((u + 1) / 2, v);
    }
  }
  for (let j = 0; j < vSeg; j += 1) {
    for (let i = 0; i < uSeg; i += 1) {
      const a = j * (uSeg + 1) + i;
      const b = a + 1;
      const c = a + (uSeg + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ribbon(parent, pointFn, material, uSeg = 10, vSeg = 28) {
  const mesh = new THREE.Mesh(ribbonGeometry(pointFn, uSeg, vSeg), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Thin gold piping that follows one edge (fixed u) of a ribbon. */
function ribbonEdge(parent, pointFn, fixedU, material, radius = 0.011, steps = 20, zOffset = 0.004) {
  const pts = [];
  for (let j = 0; j <= steps; j += 1) {
    const [x, y, z] = pointFn(fixedU, j / steps);
    pts.push(new THREE.Vector3(x, y, z + zOffset));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, steps * 2, radius, 6, false), material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  Head + face                                                        */
/* ------------------------------------------------------------------ */

function makeMouth(lipMat) {
  const group = new THREE.Group();
  const arc = (rotationZ, scaleX = 1, scaleY = 1) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0105, 6, 22, Math.PI), lipMat);
    m.rotation.z = rotationZ;
    m.scale.set(scaleX, scaleY, 1);
    return m;
  };
  const smileSoft = arc(Math.PI, 0.8, 0.46);
  const smile = arc(Math.PI, 0.98, 0.84);
  const smileBig = arc(Math.PI, 1.06, 1.08);
  const frown = arc(0, 0.92, 0.84);
  const flat = box(0.09, 0.015, 0.022, lipMat);
  const open = sphere(0.05, mat(0x2b1214, { roughness: 0.82 }), 16, 10);
  open.scale.set(0.78, 0.42, 0.4);
  open.position.z = -0.008;
  // A soft lower lip gives the mouth a little more definition, without changing expression.
  const lowerLip = sphere(0.03, mat(0x7e323b, { roughness: 0.58 }), 12, 8);
  lowerLip.scale.set(1.05, 0.28, 0.48);
  lowerLip.position.set(0, -0.027, 0.002);
  group.add(smileSoft, smile, smileBig, frown, flat, open, lowerLip);
  group.position.set(0, 1.568, 0.238);
  return { group, smileSoft, smile, smileBig, frown, flat, open, lowerLip };
}

function makeHead(look) {
  const head = new THREE.Group();

  const skin = mat(look.skin, { roughness: 0.62 });
  const skinShade = mat(shade(look.skin, 0.86), { roughness: 0.7 });
  const hairMat = mat(look.hair, { roughness: 0.58 });
  const hairLight = mat(new THREE.Color(look.hair).lerp(new THREE.Color(0xffffff), 0.09).getHex(), { roughness: 0.6 });
  const eyeWhite = mat(0xfff8ec, { roughness: 0.35 });
  const irisMat = mat(0x4a2b1a, { roughness: 0.32 });
  const pupil = mat(0x1b1310, { roughness: 0.25 });
  const lipMat = mat(look.moustache ? 0x5b2a22 : 0x7a2e37, { roughness: 0.6 });
  const browMat = mat(look.hair === 0x9a9a96 ? 0x777772 : 0x241815, { roughness: 0.6 });

  // Head + ears
  add(head, sphere(0.248, skin, 36, 28), [0, 1.68, 0], [0, 0, 0], [1, 1.04, 0.96]);
  add(head, sphere(0.057, skin, 18, 12), [-0.243, 1.67, 0], [0, 0, 0], [0.55, 1.05, 0.8]);
  add(head, sphere(0.057, skin, 18, 12), [0.243, 1.67, 0], [0, 0, 0], [0.55, 1.05, 0.8]);

  // Neck
  add(head, cylinder(0.09, 0.105, 0.14, skinShade, 18), [0, 1.475, -0.005]);

  // Nose: slim bridge + one rounded tip (reads cleaner than extra side lobes).
  add(head, limb(0.019, 0.06, skinShade, 12), [0, 1.676, 0.218], [0.26, 0, 0], [0.9, 1, 0.82]);
  add(head, sphere(0.046, skinShade, 20, 16), [0, 1.642, 0.242], [0, 0, 0], [0.84, 0.98, 0.88]);

  // Cheeks: warm blush for the women, a faint healthy glow for the men.
  // Hug the face sphere so it reads as blush, not as stickers.
  const blushZ = (x, y) => 0.96 * Math.sqrt(Math.max(0.001, 0.248 ** 2 - x * x - ((y - 1.68) / 1.04) ** 2)) + 0.002;
  const blush = mat(0xd66a62, {
    roughness: 0.9,
    transparent: true,
    opacity: look.style === 'saree' || look.style === 'hoodie' ? 0.15 : 0.05,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    add(head, sphere(0.055, blush, 14, 10), [side * 0.148, 1.614, blushZ(0.148, 1.614)], [0, side * 0.38, 0], [1.0, 0.56, 0.08], false);
  }

  // Eyes: white, brown iris, pupil, sparkle.
  const makeEye = (x) => {
    const g = new THREE.Group();
    g.position.set(x, 1.705, 0.217);
    const white = sphere(0.042, eyeWhite, 22, 16);
    white.scale.set(1, 1.05, 0.5);
    const iris = sphere(0.023, irisMat, 16, 12);
    iris.position.set(0, 0, 0.019);
    iris.scale.set(1, 1, 0.52);
    const pupilMesh = sphere(0.012, pupil, 14, 10);
    pupilMesh.position.set(0, 0, 0.027);
    pupilMesh.scale.set(1, 1, 0.4);
    const glint = sphere(0.006, mat(0xffffff, { roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.45 }), 8, 6);
    glint.position.set(-0.007, 0.009, 0.033);
    g.add(white, iris, pupilMesh, glint);
    head.add(g);
    return g;
  };
  const eyeL = makeEye(-0.09);
  const eyeR = makeEye(0.09);

  // Soft upper eyelashes for female characters (subtle, warm, expressive).
  if (look.style === 'saree' || look.style === 'hoodie') {
    const lashMat = mat(0x1b1210, { roughness: 0.7 });
    for (const side of [-1, 1]) {
      const lash = add(head, torus(0.043, 0.0052, lashMat, Math.PI * 0.78, 6, 14), [side * 0.09, 1.714, 0.242], [0.05, 0, Math.PI * 0.11], [1.02, 0.92, 0.5], false);
      lash.rotation.z += side * -0.06;
    }
  }

  // Eyelids (thin skin strips that close when blinking / unimpressed)
  const lidMat = mat(shade(look.skin, 0.94), { roughness: 0.8 });
  const lidL = add(head, box(0.092, 0.015, 0.034, lidMat), [-0.09, 1.744, 0.222], [0, 0, 0.02], [1, 1, 1], false);
  const lidR = add(head, box(0.092, 0.015, 0.034, lidMat), [0.09, 1.744, 0.222], [0, 0, -0.02], [1, 1, 1], false);

  // Soft rounded eyebrows (capsules read friendlier than blocks).
  const browGeo = new THREE.CapsuleGeometry(0.0125, 0.074, 4, 10);
  const browL = add(head, new THREE.Mesh(browGeo, browMat), [-0.094, 1.79, 0.231], [0, 0, Math.PI / 2]);
  const browR = add(head, new THREE.Mesh(browGeo, browMat), [0.094, 1.79, 0.231], [0, 0, Math.PI / 2]);

  // Mouth
  const mouth = makeMouth(lipMat);
  head.add(mouth.group);

  // Moustache
  if (look.moustache) {
    const mMat = mat(look.hair, { roughness: 0.6 });
    const handlebar = look.style === 'kurta';
    const tipY = handlebar ? 1.628 : 1.612;
    const tipX = handlebar ? 0.13 : 0.124;
    // One continuous tube arcs under the nose and lifts at the ends, so the
    // moustache reads as a single styled shape instead of two blobs.
    const pts = [
      [-tipX, tipY, 0.202],
      [-0.086, 1.603, 0.236],
      [-0.032, 1.593, 0.249],
      [0, 1.591, 0.251],
      [0.032, 1.593, 0.249],
      [0.086, 1.603, 0.236],
      [tipX, tipY, 0.202],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0165, 8, false), mMat);
    tube.castShadow = true;
    head.add(tube);
    for (const side of [-1, 1]) {
      if (handlebar) {
        // Shaadi Uncle's twirlable handlebar tips.
        add(head, sphere(0.024, mMat, 12, 8), [side * 0.143, 1.643, 0.185], [0, 0, 0], [1, 1.15, 0.8]);
      } else {
        add(head, sphere(0.019, mMat, 10, 8), [side * (tipX + 0.002), tipY, 0.202], [0, 0, 0], [1, 1, 0.85]);
      }
    }
  }

  // Hair
  if (look.balding) {
    // Side tufts + back hair for the jolly uncle.
    add(head, sphere(0.105, hairMat, 18, 12), [-0.208, 1.73, -0.035], [0, 0, 0.15], [0.55, 0.9, 1.05]);
    add(head, sphere(0.105, hairMat, 18, 12), [0.208, 1.73, -0.035], [0, 0, -0.15], [0.55, 0.9, 1.05]);
    add(head, sphere(0.12, hairMat, 18, 12), [0, 1.66, -0.18], [0, 0, 0], [1.4, 0.8, 0.55]);
  } else {
    // Tilted hair cap: the front rim rises to the upper forehead (~y 1.84,
    // leaving room for the bindi) while the back drops to the nape.
    const capGeo = new THREE.SphereGeometry(0.268, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const cap = new THREE.Mesh(capGeo, hairMat);
    add(head, cap, [0, 1.692, -0.018], [-0.32, 0, 0], [1.0, 1.04, 1.0]);
    // Temple hair closes the gap between the cap and the ears.
    for (const side of [-1, 1]) {
      add(head, sphere(0.1, hairMat, 18, 12), [side * 0.205, 1.775, -0.01], [0, 0, side * 0.1], [0.42, 1.0, 1.05]);
    }
    if (look.bun || look.ponytail) {
      // One smooth front sweep covers the hairline seam, with a small
      // side-part highlight laid on top of it.
      add(head, sphere(0.132, hairMat, 26, 16), [-0.022, 1.876, 0.145], [0.25, 0, -0.1], [1.18, 0.34, 0.5]);
      add(head, sphere(0.072, hairLight, 22, 14), [0.06, 1.89, 0.172], [0.24, 0, 0.3], [1.04, 0.26, 0.5]);
    } else {
      // Sharma ji: tidy side-part with a little volume.
      add(head, sphere(0.128, hairMat, 26, 16), [-0.025, 1.875, 0.145], [0.25, 0, -0.2], [1.16, 0.34, 0.5]);
      add(head, sphere(0.07, hairLight, 22, 14), [0.058, 1.889, 0.17], [0.22, 0, 0.3], [1.02, 0.26, 0.5]);
    }
  }

  if (look.bun) {
    add(head, sphere(0.112, hairMat, 24, 18), [0, 1.902, -0.155], [0, 0, 0], [1.05, 0.95, 1.0]);
    // Gajra: jasmine buds tucked around the back half of the bun, so from the
    // front only a few white petals peek out behind it.
    const petal = mat(0xfff6e2, { roughness: 0.55 });
    for (let i = 0; i < 9; i += 1) {
      const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
      add(
        head,
        sphere(0.015, petal, 8, 6),
        [Math.cos(a) * 0.108, 1.902 + Math.sin(a) * 0.1, -0.188 - Math.abs(Math.cos(a)) * 0.006],
        [0, 0, 0],
        [1, 1, 0.74],
      );
    }
    // Marigold clip on the side of the bun.
    add(head, sphere(0.034, mat(0xf2a93b, { roughness: 0.35, metalness: 0.35 }), 12, 9), [0.085, 1.935, -0.155], [0, 0, 0], [1, 0.9, 0.7]);
    add(head, sphere(0.024, mat(0xd9533b, { roughness: 0.45 }), 10, 8), [0.115, 1.9, -0.14]);
  }

  if (look.ponytail) {
    // Back volume + side-draped ponytail visible from the front!
    add(head, sphere(0.11, hairMat, 20, 14), [0, 1.77, -0.22], [0.3, 0, 0], [1.05, 0.95, 1.0]);
    // Coral-gold scrunchie at the tie
    add(head, torus(0.064, 0.022, mat(0xe85d75, { roughness: 0.55 }), Math.PI * 2, 8, 20), [0.09, 1.73, -0.22], [0.35, 0.4, -0.2]);
    // Flowing side ponytail peeking past her right/left shoulder
    const ponyPts = [
      new THREE.Vector3(0.11, 1.73, -0.21),
      new THREE.Vector3(0.22, 1.62, -0.11),
      new THREE.Vector3(0.255, 1.46, 0.01),
      new THREE.Vector3(0.23, 1.32, 0.08),
    ];
    const ponyMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ponyPts), 22, 0.056, 10, false), hairMat);
    ponyMesh.castShadow = true;
    head.add(ponyMesh);
    add(head, sphere(0.05, hairLight, 14, 10), [0.23, 1.31, 0.085], [0.15, 0, 0.1], [0.9, 1.2, 0.85]);

    // Soft side-swept curtain bangs & face-framing long hair strands
    for (const side of [-1, 1]) {
      const bangPts = [
        new THREE.Vector3(side * 0.05, 1.885, 0.16),
        new THREE.Vector3(side * 0.16, 1.82, 0.165),
        new THREE.Vector3(side * 0.225, 1.69, 0.095),
        new THREE.Vector3(side * 0.22, 1.51, 0.065),
      ];
      const strand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bangPts), 18, 0.038, 8, false), hairMat);
      strand.castShadow = true;
      head.add(strand);
      // Small delicate gold hoop earrings
      const goldHoop = mat(0xe6b450, { roughness: 0.28, metalness: 0.55 });
      add(head, new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 16), goldHoop), [side * 0.268, 1.592, 0.015], [0, side * 0.3, 0], [1, 1.05, 1], false);
    }
    // Cute tiny hair clip on her bangs
    add(head, box(0.05, 0.016, 0.014, mat(0xe85d75, { roughness: 0.4 })), [-0.145, 1.835, 0.19], [0.22, -0.35, -0.25], [1, 1, 1], false);
  }

  // Bindi + earrings
  if (look.bindi) {
    add(head, sphere(0.021, mat(0xb52236, { roughness: 0.4 }), 14, 10), [0, 1.82, 0.207], [0.24, 0, 0], [1, 1, 0.4]);
  }
  if (look.earrings) {
    const gold = mat(0xe6b450, { roughness: 0.28, metalness: 0.55 });
    for (const side of [-1, 1]) {
      add(head, new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 6, 18), gold), [side * 0.276, 1.596, -0.006], [0, side * 0.3, 0], [1, 1.15, 1]);
      add(head, sphere(0.019, gold, 10, 8), [side * 0.268, 1.636, -0.002]);
      add(head, sphere(0.014, gold, 10, 8), [side * 0.276, 1.552, -0.006], [0, 0, 0], [1, 1.15, 1]);
    }
  }

  // Glasses: warm frames + a whisper of lens glare.
  if (look.glasses) {
    const frameMat = mat(look.style === 'saree' ? 0x3d2418 : 0x26221f, { roughness: 0.35, metalness: 0.3 });
    const lensMat = mat(0xcfe8ff, { roughness: 0.08, transparent: true, opacity: 0.09, depthWrite: false });
    const ringGeo = new THREE.TorusGeometry(0.07, 0.0105, 8, 28);
    const lensGeo = new THREE.CircleGeometry(0.062, 26);
    for (const side of [-1, 1]) {
      add(head, new THREE.Mesh(ringGeo, frameMat), [side * 0.098, 1.705, 0.255], [0, 0, 0], [1.08, 0.94, 1]);
      add(head, new THREE.Mesh(lensGeo, lensMat), [side * 0.098, 1.705, 0.253], [0, 0, 0], [1.08, 0.94, 1], false);
      add(head, box(0.012, 0.012, 0.27, frameMat), [side * 0.173, 1.72, 0.125]);
    }
    add(head, box(0.072, 0.014, 0.018, frameMat), [0, 1.72, 0.252]);
  }

  return { head, eyeL, eyeR, browL, browR, lidL, lidR, mouth };
}

/* ------------------------------------------------------------------ */
/*  Arms                                                               */
/* ------------------------------------------------------------------ */

/**
 * Two-joint arm. `shoulder` is the pivot Game.js swings; `elbow` adds a small
 * bend during conversation. Hairline coordinates match the original rig so
 * props (ladle / phone) keep their authored poses.
 */
function makeArm(side, { style, sleeveMat, cuffMat, skinMat, gold, bulky = 1 }) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.305, 1.32, 0);
  const sleeveRadius = 0.072 * bulky;

  if (style === 'saree') {
    // Puffed blouse sleeve + bare arm.
    add(shoulder, sphere(0.086, sleeveMat, 18, 14), [0, -0.035, 0], [0, 0, 0], [1.0, 0.95, 0.96]);
    add(shoulder, sphere(0.068, sleeveMat, 16, 12), [0, -0.13, 0], [0, 0, 0], [1.0, 0.5, 0.96]);
    add(shoulder, limb(0.048, 0.2, skinMat, 12), [0, -0.16, 0], [0, 0, 0], [1, 1, 0.95]);
  } else {
    add(shoulder, sphere(sleeveRadius + 0.008, sleeveMat, 18, 14), [0, -0.035, 0], [0, 0, 0], [1, 1, 0.96]);
    add(shoulder, limb(sleeveRadius, 0.2, sleeveMat, 14), [0, -0.165, 0], [0, 0, 0], [1, 1, 0.95]);
  }

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.3, 0);
  shoulder.add(elbow);

  const foreMat = style === 'saree' ? skinMat : sleeveMat;
  const foreRadius = style === 'saree' ? 0.044 : sleeveRadius - 0.009;
  add(elbow, limb(foreRadius, 0.15, foreMat, 12), [0, -0.1, 0], [0, 0, 0], [1, 1, 0.95]);

  if (style !== 'saree') {
    add(elbow, cylinder(foreRadius + 0.006, foreRadius + 0.007, 0.036, cuffMat || sleeveMat, 16), [0, -0.214, 0], [0, 0, 0], [1, 1, 0.95]);
  }

  // Hand: palm, thumb, soft knuckle bumps.
  const hand = new THREE.Group();
  hand.position.set(0, -0.292, 0);
  elbow.add(hand);
  add(hand, sphere(0.052, skinMat, 16, 12), [0, -0.004, 0.004], [0, 0, 0], [0.92, 1.08, 0.72]);
  add(hand, sphere(0.022, skinMat, 10, 8), [-side * 0.045, 0.012, 0.016], [0, 0, side * 0.5], [0.85, 1.2, 0.8]);
  for (let i = -1; i <= 1; i += 1) {
    add(hand, sphere(0.02, skinMat, 10, 8), [i * 0.027, -0.047, 0.008], [0, 0, 0], [0.85, 1.2, 0.7]);
  }

  // Bangles for the saree-wearers: three slim bangles per wrist.
  if (style === 'saree') {
    const bangleAccent = mat(0xc23b5a, { roughness: 0.36 });
    for (let i = 0; i < 3; i += 1) {
      const material = side === 1 && i === 1 ? bangleAccent : gold;
      add(elbow, torus(0.052, 0.0095, material, Math.PI * 2, 6, 18), [0, -0.195 - i * 0.021, 0], [Math.PI / 2, 0, 0]);
    }
  } else if (style === 'vest' && side === -1) {
    // Sharma ji's status watch.
    add(elbow, torus(0.057, 0.011, gold, Math.PI * 2, 6, 20), [0, -0.186, 0], [Math.PI / 2, 0, 0]);
    add(elbow, cylinder(0.032, 0.032, 0.014, mat(0xf7efdc, { roughness: 0.3 }), 16), [0, -0.186, 0.061], [Math.PI / 2, 0, 0], [1, 1, 0.45], false);
  } else if (style === 'kurta' && side === 1) {
    // Shaadi Uncle's gold kada.
    add(elbow, torus(0.057, 0.012, gold, Math.PI * 2, 6, 20), [0, -0.19, 0], [Math.PI / 2, 0, 0]);
  }

  return { shoulder, elbow, hand, side, baseElbowX: style === 'saree' ? -0.12 : -0.1 };
}

/* ------------------------------------------------------------------ */
/*  Outfits + body                                                     */
/* ------------------------------------------------------------------ */

function addFeet(group, look) {
  const gold = mat(look.accent, { roughness: 0.38, metalness: 0.35 });
  for (const side of [-1, 1]) {
    if (look.style === 'saree') {
      // Gold sandals peeking below the saree hem.
      add(group, sphere(0.095, gold, 16, 10), [side * 0.128, 0.055, 0.06], [0, 0, 0], [0.9, 0.5, 1.48]);
      add(group, box(0.15, 0.022, 0.035, mat(shade(look.accent, 0.78), { roughness: 0.45 })), [side * 0.128, 0.094, 0.13], [0.12, 0, 0]);
    } else if (look.style === 'hoodie') {
      // Chunky white sneakers with a blue flash.
      const white = mat(0xf3eee2, { roughness: 0.62 });
      add(group, sphere(0.096, white, 20, 12), [side * 0.13, 0.068, 0.06], [0, 0, 0], [0.95, 0.6, 1.55]);
      add(group, box(0.18, 0.032, 0.3, mat(0xe4ddcf, { roughness: 0.75 })), [side * 0.13, 0.034, 0.064]);
      add(group, box(0.07, 0.022, 0.03, mat(look.accent, { roughness: 0.55 })), [side * 0.13, 0.104, 0.16], [0.35, 0, 0]);
    } else if (look.style === 'kurta') {
      // Brown mojaris with a gold toe.
      add(group, sphere(0.1, mat(0x6a3d22, { roughness: 0.58 }), 16, 10), [side * 0.13, 0.062, 0.065], [0, 0, 0], [0.92, 0.54, 1.5]);
      add(group, sphere(0.045, gold, 12, 8), [side * 0.13, 0.07, 0.185], [0, 0, 0], [1.15, 0.55, 0.6]);
    } else {
      // Dark leather shoes with a small heel.
      add(group, sphere(0.1, mat(0x4a2a19, { roughness: 0.45 }), 18, 12), [side * 0.125, 0.062, 0.06], [0, 0, 0], [0.92, 0.54, 1.55]);
      add(group, box(0.14, 0.03, 0.075, mat(0x2e1a10, { roughness: 0.6 })), [side * 0.125, 0.035, -0.03]);
    }
  }
}

function dressSaree(group, look) {
  const outfit = cloth(look.outfit, { roughness: 0.82 });
  const outfitShade = cloth(shade(look.outfit, 0.8), { roughness: 0.86 });
  const blouse = cloth(look.bottom, { roughness: 0.8 });
  const gold = mat(look.accent, { roughness: 0.32, metalness: 0.45 });
  const skin = mat(look.skin, { roughness: 0.64 });

  // A-line skirt (lathed, softly flattened front-to-back).
  const skirtProfile = [
    [0.425, 0.07],
    [0.42, 0.12],
    [0.398, 0.24],
    [0.362, 0.38],
    [0.328, 0.53],
    [0.298, 0.68],
    [0.272, 0.81],
    [0.255, 0.9],
    [0.246, 0.95],
  ];
  add(group, lathe(skirtProfile, outfit, 0.8, 36), [0, 0, 0]);

  // Gold border at the hem + a slim accent band at the waist.
  add(group, lathe([[0.43, 0.068], [0.429, 0.095], [0.423, 0.135]], gold, 0.803, 36), [0, 0, 0]);
  add(group, lathe([[0.258, 0.876], [0.252, 0.912]], gold, 0.80, 36), [0, 0, 0]);

  // Pleat panel: softly folded cloth hugging the front-left of the skirt.
  const pleatFn = (u, v) => {
    const y = 0.12 + 0.77 * v;
    const x = -0.108 + u * 0.078;
    const fold = 0.006 * Math.cos(u * Math.PI * 4) * (1 - v * 0.35);
    return [x, y, frontZ(skirtProfile, y, x, 0.8, 0.012 + fold)];
  };
  ribbon(group, pleatFn, outfitShade, 12, 26);
  for (const edgeU of [-1, -0.36, 0.36, 1]) {
    ribbonEdge(group, pleatFn, edgeU, edgeU === -1 || edgeU === 1 ? gold : mat(shade(look.accent, 0.82), { roughness: 0.55 }), edgeU === -1 || edgeU === 1 ? 0.01 : 0.0055, 18);
  }

  // Blouse torso.
  const blouseProfile = [
    [0.24, 0.92],
    [0.258, 1.02],
    [0.263, 1.14],
    [0.255, 1.26],
    [0.23, 1.34],
    [0.17, 1.4],
    [0.11, 1.42],
  ];
  add(group, lathe(blouseProfile, blouse, 0.8, 32), [0, 0, 0]);
  // Neck base seated cleanly into the collar (no forward blob).
  add(group, sphere(0.078, skin, 16, 12), [0, 1.41, 0.015], [0, 0, 0], [1.0, 0.62, 0.9]);

  // Front pallu: from the left hip, across the chest, over the right shoulder.
  const palluFn = (u, v) => {
    const cx = -0.135 + 0.31 * v;
    const cy = 0.945 + 0.435 * v;
    const halfW = 0.084 * (1 - 0.08 * Math.sin(v * Math.PI));
    const px = -0.82;
    const py = 0.57;
    const x = cx + px * halfW * u;
    const y = cy + py * halfW * u;
    const drape = 0.022 * Math.sin(v * Math.PI);
    const fold = 0.005 * Math.cos(u * Math.PI * 2.3 + v * 1.8);
    return [x, y, frontZ(blouseProfile, y, x, 0.8, 0.03 + drape + fold)];
  };
  ribbon(group, palluFn, outfit, 10, 30);
  ribbonEdge(group, palluFn, -1, gold, 0.0115, 22, 0.008);
  ribbonEdge(group, palluFn, 1, gold, 0.0115, 22, 0.008);
  // Woven gold bootis down the pallu.
  for (let i = 0; i < 5; i += 1) {
    const v = 0.16 + i * 0.15;
    const [x, y, z] = palluFn(0.28, v);
    add(group, sphere(0.0125, gold, 8, 6), [x, y, z + 0.012], [0, 0, 0], [1, 1, 0.35], false);
  }
  // The pallu folded over the right shoulder.
  add(group, sphere(0.1, outfit, 20, 14), [0.176, 1.402, 0.0], [0.12, 0, 0], [0.7, 0.42, 1.55]);

  // Mangalsutra: curved cleanly outside the blouse surface so it never clips.
  const beadMat = mat(0x1c1512, { roughness: 0.4 });
  const chainPts = [];
  for (let i = 0; i <= 16; i += 1) {
    const u = (i / 16) * 2 - 1; // -1..1
    const x = u * 0.115;
    const y = 1.385 - (1 - u * u) * 0.088;
    chainPts.push(new THREE.Vector3(x, y, frontZ(blouseProfile, y, x, 0.8, 0.044)));
  }
  const chainCurve = new THREE.CatmullRomCurve3(chainPts);
  add(group, new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 22, 0.0075, 6, false), gold), [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
  for (let i = -2; i <= 2; i += 1) {
    const x = i * 0.025;
    const y = 1.302 + Math.abs(i) * 0.004;
    add(group, sphere(0.009, beadMat, 8, 6), [x, y, frontZ(blouseProfile, y, x, 0.8, 0.048)], [0, 0, 0], [1, 1, 1], false);
  }
  add(group, sphere(0.019, mat(0xa01e34, { roughness: 0.32 }), 12, 10), [0, 1.288, frontZ(blouseProfile, 1.288, 0, 0.8, 0.052)], [0, 0, 0], [1, 1.2, 0.55], false);

  return { sleeveMat: blouse, cuffMat: null, sleeveRadius: 0.064 };
}

function dressKurta(group, look) {
  const outfit = cloth(look.outfit, { roughness: 0.84 });
  const outfitShade = cloth(shade(look.outfit, 0.86), { roughness: 0.85 });
  const outfitDark = mat(shade(look.outfit, 0.8), { roughness: 0.86 });
  const jacket = cloth(look.accent, { roughness: 0.78 });
  const bottom = mat(look.bottom, { roughness: 0.86 });
  const gold = mat(0xe6b450, { roughness: 0.3, metalness: 0.5 });
  const skin = mat(look.skin, { roughness: 0.64 });

  // Kurta tunic to the knees, gentle A-line flare.
  const tunicProfile = [
    [0.36, 0.085],
    [0.355, 0.14],
    [0.342, 0.3],
    [0.322, 0.48],
    [0.302, 0.64],
    [0.286, 0.8],
    [0.272, 0.9],
    [0.264, 0.96],
  ];
  add(group, lathe(tunicProfile, outfit, 0.8, 34), [0, 0, 0]);
  // Maroon hem band.
  add(group, lathe([[0.366, 0.082], [0.361, 0.128]], gold, 0.803, 34), [0, 0, 0]);
  add(group, lathe([[0.367, 0.082], [0.361, 0.126]], jacket, 0.805, 34), [0, 0, 0]);
  // Centre placket + gold buttons below the jacket.
  add(group, box(0.034, 0.38, 0.016, outfitShade), [0, 0.37, frontZ(tunicProfile, 0.37, 0, 0.8, 0.008)]);
  for (let i = 0; i < 3; i += 1) {
    const y = 0.22 + i * 0.105;
    add(group, sphere(0.013, gold, 10, 8), [0, y, frontZ(tunicProfile, y, 0, 0.8, 0.02)]);
  }

  // Trousers peeking out below the tunic.
  for (const side of [-1, 1]) {
    add(group, cylinder(0.07, 0.066, 0.16, bottom, 14), [side * 0.125, 0.12, 0]);
  }

  // Maroon Nehru jacket.
  const jacketProfile = [
    [0.267, 0.93],
    [0.272, 1.02],
    [0.27, 1.14],
    [0.262, 1.25],
    [0.238, 1.33],
    [0.18, 1.39],
    [0.12, 1.42],
  ];
  add(group, lathe(jacketProfile, jacket, 0.8, 32), [0, 0, 0]);
  // Cream V opening showing the kurta.
  add(group, new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.26, 3), outfit), [0, 1.265, frontZ(jacketProfile, 1.27, 0, 0.8, 0.012)], [0, 0, Math.PI], [1, 1, 0.28]);
  // Jacket buttons.
  for (let i = 0; i < 4; i += 1) {
    const y = 1.15 - i * 0.07;
    add(group, sphere(0.014, gold, 10, 8), [0, y, frontZ(jacketProfile, y, 0, 0.8, 0.012)]);
  }
  // Mandarin collar: cream inner ring + maroon outer ring.
  add(group, torus(0.086, 0.022, outfit, Math.PI * 2, 8, 26), [0, 1.424, 0.0], [Math.PI / 2, 0, 0], [1.06, 1, 0.82]);
  add(group, torus(0.098, 0.018, jacket, Math.PI * 2, 8, 26), [0, 1.408, 0.0], [Math.PI / 2, 0, 0], [1.06, 1, 0.82]);
  // Pocket square.
  const psX = 0.108;
  add(group, box(0.05, 0.046, 0.018, gold), [psX, 1.285, frontZ(jacketProfile, 1.285, psX, 0.8, 0.012)], [0.06, 0, -0.18]);
  // Neck base seated cleanly into the collar (no forward blob).
  add(group, sphere(0.08, skin, 16, 12), [0, 1.41, 0.015], [0, 0, 0], [1.0, 0.62, 0.9]);

  return { sleeveMat: outfit, cuffMat: jacket, sleeveRadius: 0.07 };
}

function dressVest(group, look) {
  const shirt = cloth(look.outfit, { roughness: 0.82 });
  const shirtShade = cloth(shade(look.outfit, 0.86), { roughness: 0.84 });
  const vest = cloth(look.accent, { roughness: 0.78 });
  const bottom = mat(look.bottom, { roughness: 0.86 });
  const denimShade = mat(shade(look.bottom, 0.74), { roughness: 0.88 });
  const dark = mat(0x252322, { roughness: 0.82 });
  const gold = mat(0xe6b450, { roughness: 0.3, metalness: 0.5 });
  const tieMat = mat(0x7a2438, { roughness: 0.62 });
  const skin = mat(look.skin, { roughness: 0.64 });

  // Tailored trousers with a centre crease.
  for (const side of [-1, 1]) {
    add(group, cylinder(0.086, 0.078, 0.84, bottom, 18), [side * 0.125, 0.49, 0], [0, 0, 0], [1, 1, 0.86]);
    add(group, box(0.012, 0.72, 0.012, denimShade), [side * 0.125, 0.49, frontZ([[0.082, 0.07]], 0.49, 0, 0.86, 0.002)]);
  }

  // Shirt torso.
  const shirtProfile = [
    [0.255, 0.9],
    [0.262, 1.0],
    [0.262, 1.14],
    [0.252, 1.26],
    [0.23, 1.33],
    [0.17, 1.39],
    [0.11, 1.42],
  ];
  add(group, lathe(shirtProfile, shirt, 0.8, 32), [0, 0, 0]);

  // Sweater vest over it.
  const vestProfile = [
    [0.272, 0.94],
    [0.278, 1.02],
    [0.276, 1.14],
    [0.266, 1.24],
    [0.24, 1.31],
    [0.205, 1.35],
  ];
  add(group, lathe(vestProfile, vest, 0.81, 32), [0, 0, 0]);
  // Shirt V-neck in the vest opening.
  add(group, new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.25, 3), shirt), [0, 1.265, frontZ(vestProfile, 1.27, 0, 0.81, 0.006)], [0, 0, Math.PI], [1, 1, 0.28]);
  // Shirt collar wings.
  add(group, box(0.06, 0.032, 0.042, shirtShade), [-0.055, 1.376, 0.158], [0.2, 0.25, -0.5]);
  add(group, box(0.06, 0.032, 0.042, shirtShade), [0.055, 1.376, 0.158], [0.2, -0.25, 0.5]);
  // Tie knot + blade.
  add(group, sphere(0.024, tieMat, 12, 10), [0, 1.346, 0.206], [0, 0, 0], [1, 0.9, 0.7]);
  add(group, new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.2, 4), tieMat), [0, 1.235, frontZ(vestProfile, 1.235, 0, 0.81, 0.014)], [0.03, 0, Math.PI], [1, 1, 0.32]);
  // Vest buttons.
  for (let i = 0; i < 3; i += 1) {
    const y = 1.14 - i * 0.08;
    add(group, sphere(0.014, dark, 10, 8), [0, y, frontZ(vestProfile, y, 0, 0.81, 0.012)]);
  }
  // Neck base seated cleanly into the collar (no forward blob).
  add(group, sphere(0.08, skin, 16, 12), [0, 1.41, 0.015], [0, 0, 0], [1.0, 0.62, 0.9]);
  // Gold lapel pin.
  add(group, sphere(0.016, gold, 10, 8), [0.118, 1.235, frontZ(vestProfile, 1.235, 0.118, 0.81, 0.012)], [0, 0, 0], [1, 1, 0.5], false);

  return { sleeveMat: shirt, cuffMat: vest, sleeveRadius: 0.07 };
}

function dressHoodie(group, look) {
  const hoodie = cloth(look.outfit, { roughness: 0.9 });
  const hoodieDark = cloth(shade(look.outfit, 0.82), { roughness: 0.92 });
  const hoodieDarker = mat(shade(look.outfit, 0.7), { roughness: 0.92 });
  const jeans = mat(look.bottom, { roughness: 0.88 });
  const denimShade = mat(shade(look.bottom, 0.76), { roughness: 0.9 });
  const cream = mat(0xfff5df, { roughness: 0.8 });
  const blue = mat(look.accent, { roughness: 0.5 });
  const skin = mat(look.skin, { roughness: 0.64 });

  // Relaxed jeans.
  for (const side of [-1, 1]) {
    add(group, cylinder(0.084, 0.092, 0.56, jeans, 18), [side * 0.13, 0.36, 0], [0, 0, 0], [1, 1, 0.9]);
    add(group, box(0.012, 0.42, 0.015, denimShade), [side * 0.214, 0.4, 0.0], [0, 0, 0], [1, 1, 1]);
    add(group, box(0.082, 0.065, 0.014, denimShade), [side * 0.13, 0.41, 0.076]);
  }

  // Oversized slouchy hoodie body.
  const bodyProfile = [
    [0.33, 0.565],
    [0.328, 0.62],
    [0.315, 0.74],
    [0.3, 0.86],
    [0.29, 1.0],
    [0.28, 1.14],
    [0.262, 1.26],
    [0.228, 1.34],
    [0.17, 1.4],
    [0.11, 1.42],
  ];
  add(group, lathe(bodyProfile, hoodie, 0.82, 34), [0, 0, 0]);
  // Ribbed hem band.
  add(group, lathe([[0.333, 0.556], [0.336, 0.586], [0.331, 0.622]], hoodieDark, 0.825, 34), [0, 0, 0]);
  // Kangaroo pocket + slanted hand openings (seated proud of the hoodie surface).
  add(group, box(0.25, 0.12, 0.026, hoodieDark), [0, 0.8, frontZ(bodyProfile, 0.8, 0, 0.82, 0.024)], [0, 0, 0], [1, 1, 1], false);
  add(group, box(0.022, 0.135, 0.028, hoodieDarker), [-0.122, 0.812, frontZ(bodyProfile, 0.812, -0.122, 0.82, 0.03)], [0.02, 0, -0.32], [1, 1, 1], false);
  add(group, box(0.022, 0.135, 0.028, hoodieDarker), [0.122, 0.812, frontZ(bodyProfile, 0.812, 0.122, 0.82, 0.03)], [0.02, 0, 0.32], [1, 1, 1], false);

  // Hood folded around the neck + drawstrings (outside the rounded chest).
  add(group, sphere(0.16, hoodieDark, 24, 16), [0, 1.3, -0.145], [0.25, 0, 0], [1.22, 0.76, 0.72]);
  add(group, torus(0.135, 0.058, hoodieDark, Math.PI, 10, 24), [0, 1.34, -0.03], [Math.PI / 2, 0, 0], [1.15, 1, 1]);
  for (const side of [-1, 1]) {
    add(group, cylinder(0.0085, 0.0085, 0.19, cream, 8), [side * 0.054, 1.22, frontZ(bodyProfile, 1.22, side * 0.054, 0.82, 0.028)], [0.18, 0, -side * 0.02], [1, 1, 1], false);
    add(group, sphere(0.013, hoodieDark, 8, 6), [side * 0.056, 1.125, frontZ(bodyProfile, 1.125, side * 0.056, 0.82, 0.038)], [0, 0, 0], [1, 1, 1], false);
  }
  // Chest badge.
  const badgeX = 0.14;
  add(group, sphere(0.03, blue, 14, 10), [badgeX, 1.25, frontZ(bodyProfile, 1.25, badgeX, 0.82, 0.018)], [0.02, 0, 0], [1, 1, 0.24], false);
  add(group, sphere(0.016, mat(0xf6c453, { roughness: 0.5 }), 12, 8), [badgeX, 1.25, frontZ(bodyProfile, 1.25, badgeX, 0.82, 0.026)], [0.02, 0, 0], [1, 1, 0.24], false);
  // Neck base seated cleanly into the collar (no forward blob).
  add(group, sphere(0.074, skin, 16, 12), [0, 1.41, 0.015], [0, 0, 0], [1.0, 0.62, 0.9]);

  return { sleeveMat: hoodie, cuffMat: hoodieDark, sleeveRadius: 0.076 };
}

/* ------------------------------------------------------------------ */
/*  Assembly                                                           */
/* ------------------------------------------------------------------ */

export function createRelative(def) {
  const group = new THREE.Group();
  group.name = `relative-${def.id}`;
  const look = def.look;

  addFeet(group, look);

  let clothInfo;
  if (look.style === 'saree') clothInfo = dressSaree(group, look);
  else if (look.style === 'kurta') clothInfo = dressKurta(group, look);
  else if (look.style === 'vest') clothInfo = dressVest(group, look);
  else clothInfo = dressHoodie(group, look);

  const head = makeHead(look);
  // Pivot the head around the actual neck base (y = 1.46) instead of the floor
  // origin, so nodding/tilting never swings the head off the neck!
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.46, 0);
  head.head.position.set(0, -1.46, 0);
  neckPivot.add(head.head);
  group.add(neckPivot);

  const skin = mat(look.skin, { roughness: 0.64 });
  const gold = mat(0xe6b450, { roughness: 0.28, metalness: 0.55 });
  const armSpec = {
    style: look.style,
    sleeveMat: clothInfo.sleeveMat,
    cuffMat: clothInfo.cuffMat,
    skinMat: skin,
    gold,
    bulky: look.style === 'hoodie' ? 1.06 : 1,
  };
  const leftRig = makeArm(-1, armSpec);
  const rightRig = makeArm(1, armSpec);
  group.add(leftRig.shoulder, rightRig.shoulder);

  const arms = { left: leftRig.shoulder, right: rightRig.shoulder };
  const armRigs = { left: leftRig, right: rightRig };

  // Sushma's ladle — held like a queen's sceptre.
  let holdsRight = null;
  if (look.ladle) {
    holdsRight = 'ladle';
    rightRig.baseElbowX = 0;
    rightRig.shoulder.rotation.set(-0.45, 0, 0.2);
    const steel = mat(0xcfd4d8, { roughness: 0.25, metalness: 0.75 });
    add(rightRig.shoulder, cylinder(0.012, 0.012, 0.4, steel, 10), [0.01, -0.66, 0.13], [0.95, 0, 0.1]);
    add(rightRig.shoulder, sphere(0.06, steel, 16, 12), [0.03, -0.76, 0.32], [0, 0, 0], [1, 0.45, 1.05]);
    add(rightRig.shoulder, sphere(0.045, mat(0xc88f42, { roughness: 0.55 }), 14, 10), [0.03, -0.735, 0.32], [0, 0, 0], [0.96, 0.25, 1]);
  }

  // Riya is glued to her phone.
  if (look.phone) {
    holdsRight = 'phone';
    rightRig.baseElbowX = 0;
    rightRig.shoulder.rotation.set(-1.05, 0.1, 0.3);
    const phoneMat = mat(0x1a1c22, { roughness: 0.35 });
    const phone = add(rightRig.shoulder, box(0.088, 0.165, 0.015, phoneMat), [0.01, -0.585, 0.11], [-0.45, 0.12, 0.08]);
    const screen = add(phone, box(0.078, 0.145, 0.004, mat(0x8ecae6, { roughness: 0.25, emissive: 0x4aa8d8, emissiveIntensity: 1.5 })), [0, 0, 0.011]);
    screen.castShadow = false;
  }

  // Apply the authored rest pose to every arm that is not holding a prop.
  for (const rig of [leftRig, rightRig]) {
    if (rig === rightRig && holdsRight) continue;
    rig.shoulder.rotation.set(0, 0, rig.side * 0.13);
    rig.elbow.rotation.set(rig.baseElbowX, 0, 0);
  }

  const npc = {
    id: def.id,
    group,
    neckPivot,
    headGroup: neckPivot,
    face: head,
    arms,
    armRigs,
    holdsRight,
    baseArmRotations: {
      left: leftRig.shoulder.rotation.clone(),
      right: rightRig.shoulder.rotation.clone(),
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

function applyMouth(npc, mouthName) {
  const m = npc.face.mouth;
  m.smileSoft.visible = mouthName === 'smileSoft';
  m.smile.visible = mouthName === 'smile';
  m.smileBig.visible = mouthName === 'smileBig';
  m.flat.visible = mouthName === 'flat';
  m.frown.visible = mouthName === 'frown';
  m.open.visible = false;
  if (m.lowerLip) m.lowerLip.visible = mouthName === 'smileSoft' || mouthName === 'smile' || mouthName === 'frown';
}

export function setRelativeMood(npc, mood) {
  const pose = MOOD_POSES[mood] || MOOD_POSES.neutral;
  npc.mood = mood;
  npc.moodTime = 0;
  const f = npc.face;
  f.browL.position.y = 1.79 + pose.browY;
  f.browR.position.y = 1.79 + pose.browY;
  f.browL.rotation.z = Math.PI / 2 + pose.browL;
  f.browR.rotation.z = Math.PI / 2 + pose.browR;
  f.eyeL.scale.y = pose.eyeY;
  f.eyeR.scale.y = pose.eyeY;
  applyMouth(npc, pose.mouth);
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
  const pose = MOOD_POSES[npc.mood] || MOOD_POSES.neutral;

  // Keep feet planted; rotate the head strictly from its neck pivot.
  const pivot = npc.neckPivot || face.head;
  group.position.y = 0;
  pivot.rotation.x = Math.sin(t * 0.9) * 0.014;
  pivot.rotation.z = Math.sin(t * 0.7) * 0.016 + pose.headTilt * 0.16 * (0.65 + 0.35 * Math.sin(t * 0.5));
  pivot.position.y = 1.46 + Math.sin(t * 1.1) * 0.0025;

  // Natural blinking.
  const blinkPhase = (t * 0.37) % 1;
  const blink = blinkPhase > 0.965 ? 0.12 : 1;
  const baseEye = pose.eyeY ?? 1;
  face.lidL.scale.y = blink < 1 ? 3.2 : 1;
  face.lidR.scale.y = blink < 1 ? 3.2 : 1;
  face.eyeL.scale.y = baseEye * blink;
  face.eyeR.scale.y = baseEye * blink;

  const talking = npc.talkTime > 0;
  if (talking) {
    npc.talkTime = Math.max(0, npc.talkTime - dt);
    const flap = 0.55 + Math.abs(Math.sin(time * 15 + npc.seed)) * 0.65;
    face.mouth.open.visible = true;
    face.mouth.open.scale.y = 0.4 * flap;
    if (face.mouth.lowerLip) face.mouth.lowerLip.visible = false;
    face.mouth.smileSoft.visible = false;
    face.mouth.smile.visible = false;
    face.mouth.smileBig.visible = false;
    face.mouth.flat.visible = false;
    face.mouth.frown.visible = false;
    pivot.rotation.x += Math.sin(time * 7.2 + npc.seed) * 0.02;
    pivot.rotation.z += Math.sin(time * 4.8 + npc.seed) * 0.022;
    // Brows lift and bob a little while speaking.
    face.browL.position.y = 1.79 + pose.browY + 0.012 + Math.sin(time * 8.5 + npc.seed) * 0.007;
    face.browR.position.y = 1.79 + pose.browY + 0.012 + Math.sin(time * 8.5 + npc.seed + 0.7) * 0.007;
  } else {
    applyMouth(npc, pose.mouth);
  }

  // Arm gestures: shoulder swing (as before) + a soft elbow bend. Prop arms
  // (ladle / phone) keep their authored hold and only move gently.
  for (const side of ['left', 'right']) {
    const arm = arms[side];
    const base = npc.baseArmRotations[side];
    const rig = npc.armRigs?.[side];
    const isPropArm = npc.holdsRight && side === 'right';
    const weight = isPropArm ? 0.3 : 1;

    if (npc.id === 'riya' && side === 'right' && !talking) {
      arm.rotation.x = base.x + Math.sin(t * 1.2) * 0.025;
      arm.rotation.z = base.z;
      if (rig) rig.elbow.rotation.x = rig.baseElbowX;
      continue;
    }

    const raise = talking ? 0.62 * weight : 0.06;
    const bob = Math.sin(t * 1.3 + (side === 'left' ? 0 : 1.4)) * (isPropArm ? 0.018 : 0.035);
    const gesture = talking ? Math.sin(time * 6.4 + (side === 'left' ? 0.4 : 1.9)) * 0.2 * weight : 0;
    arm.rotation.x = base.x - raise + gesture + bob;
    arm.rotation.z = base.z + (side === 'left' ? -1 : 1) * (talking ? 0.11 * weight : 0.01) * Math.abs(Math.sin(time * 3));

    if (rig) {
      const bend = talking && !isPropArm ? 0.24 + Math.sin(time * 6.2 + (side === 'left' ? 0.5 : 2.2)) * 0.11 : 0;
      rig.elbow.rotation.x = rig.baseElbowX - bend;
    }
  }

  if (npc.moodTime >= 0) npc.moodTime += dt;
}

/* ------------------------------------------------------------------ */
/*  Brownie, the very good boy                                         */
/* ------------------------------------------------------------------ */

export function createDog() {
  const group = new THREE.Group();
  group.name = 'brownie';
  const brown = mat(0x9a5a2e, { roughness: 0.88 });
  const brownDark = mat(0x74401e, { roughness: 0.9 });
  const tan = mat(0xd79b61, { roughness: 0.82 });
  const dark = mat(0x231812, { roughness: 0.5 });
  const white = mat(0xfff7e8, { roughness: 0.4 });
  const red = mat(0xc23b5a, { roughness: 0.65 });

  const body = limb(0.18, 0.38, brown, 18);
  add(group, body, [0, 0.42, 0], [0, 0, Math.PI / 2]);
  // Chest patch + a tan back spot.
  add(group, sphere(0.12, tan, 18, 12), [0.22, 0.45, 0.105], [0, 0, 0], [0.9, 1.0, 0.55]);
  add(group, sphere(0.085, brownDark, 16, 10), [-0.08, 0.545, 0.095], [0, 0, 0], [1.15, 0.5, 0.6]);
  // Legs
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.095, 0.095]) {
      add(group, cylinder(0.052, 0.06, 0.3, brown, 14), [x, 0.16, z]);
      add(group, sphere(0.068, tan, 14, 10), [x + 0.025, 0.035, z], [0, 0, 0], [1.2, 0.5, 1]);
    }
  }
  // Head
  const head = new THREE.Group();
  head.position.set(0.44, 0.56, 0);
  add(head, sphere(0.17, brown, 24, 18), [0, 0, 0], [0, 0, 0], [0.95, 0.95, 0.95]);
  add(head, sphere(0.08, brownDark, 16, 12), [-0.045, 0.085, 0.09], [0, 0, 0], [1.0, 0.62, 0.55]);
  add(head, sphere(0.095, tan, 18, 12), [0.135, -0.045, 0], [0, 0, 0], [1.15, 0.75, 0.85]);
  add(head, sphere(0.036, dark, 14, 10), [0.225, -0.02, 0]);
  // Tongue
  add(head, sphere(0.028, mat(0xe26a75, { roughness: 0.7 }), 12, 8), [0.17, -0.09, 0.04], [0, 0, 0], [1.2, 0.6, 0.8]);
  // Eyes + brows
  for (const z of [-0.095, 0.095]) {
    add(head, sphere(0.03, dark, 14, 12), [0.135, 0.05, z], [0, 0, 0], [0.7, 1, 1]);
    add(head, sphere(0.008, white, 8, 6), [0.162, 0.065, z + (z > 0 ? -0.012 : 0.012)]);
    add(head, box(0.04, 0.013, 0.022, brownDark), [0.132, 0.094, z], [0, 0, z > 0 ? -0.2 : 0.2]);
  }
  // Floppy ears
  add(head, sphere(0.075, brownDark, 16, 12), [-0.02, 0.03, -0.15], [0.1, 0, 0.45], [0.55, 1.25, 0.75]);
  add(head, sphere(0.075, brownDark, 16, 12), [-0.02, 0.03, 0.15], [-0.1, 0, 0.45], [0.55, 1.25, 0.75]);
  // Collar + tag
  add(head, torus(0.145, 0.024, red, Math.PI * 2, 8, 24), [-0.08, 0.04, 0], [0, Math.PI / 2, 0], [1, 0.9, 1]);
  add(head, sphere(0.03, mat(0xf2a93b, { roughness: 0.3, metalness: 0.5 }), 12, 8), [-0.03, -0.11, 0.0]);
  group.add(head);

  // Tail (wagging pivot)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.38, 0.52, 0);
  const tail = limb(0.045, 0.26, brown, 12);
  tail.position.set(-0.08, 0.1, 0);
  tail.rotation.z = -0.95;
  tailPivot.add(tail);
  add(tailPivot, sphere(0.06, tan, 14, 10), [-0.18, 0.21, 0]);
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
