(function (F) {
  function createGunMesh(kind) {
    const g = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 });
    const polymer = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.72, metalness: 0.12 });
    const trim = new THREE.MeshStandardMaterial({
      color: kind === 'sniper' ? 0x3b82f6 : kind === 'shotgun' ? 0xd97706 : 0x64748b,
      roughness: 0.42,
      metalness: 0.5
    });

    if (kind === 'ar') {
      // Receiver + stock + grip + barrel + mag + red-dot sight
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.5), gunMetal);
      receiver.position.set(0, 0, -0.2);
      g.add(receiver);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.28), polymer);
      stock.position.set(0, -0.02, 0.16);
      g.add(stock);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.08), polymer);
      grip.position.set(0, -0.1, -0.04);
      grip.rotation.x = 0.28;
      g.add(grip);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.42, 10), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.025, -0.62);
      g.add(barrel);
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.26), trim);
      handguard.position.set(0, 0.015, -0.46);
      g.add(handguard);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.2, 0.095), polymer);
      mag.position.set(0, -0.14, -0.24);
      mag.rotation.x = 0.22;
      g.add(mag);
      const optic = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.12), trim);
      optic.position.set(0, 0.095, -0.18);
      g.add(optic);
    } else if (kind === 'shotgun') {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.48), gunMetal);
      receiver.position.set(0, 0, -0.18);
      g.add(receiver);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.34), trim);
      stock.position.set(0, -0.03, 0.18);
      stock.rotation.x = -0.1;
      g.add(stock);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.56, 12), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.03, -0.6);
      g.add(barrel);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 10), gunMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, -0.025, -0.54);
      g.add(tube);
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.22, 10), trim);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, -0.028, -0.46);
      g.add(pump);
    } else if (kind === 'sniper') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.66), polymer);
      body.position.set(0, 0, -0.2);
      g.add(body);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.13, 0.32), polymer);
      stock.position.set(0, -0.025, 0.2);
      g.add(stock);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.72, 12), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.03, -0.82);
      g.add(barrel);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.38, 12), gunMetal);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.12, -0.22);
      g.add(scope);
      const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12), trim);
      lensRing.rotation.x = Math.PI / 2;
      lensRing.position.set(0, 0.12, -0.4);
      g.add(lensRing);
    } else if (kind === 'pickaxe') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.88, 8), new THREE.MeshStandardMaterial({ color: 0x78492a, roughness: 0.85 }));
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, 0, -0.35);
      g.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.09), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 }));
      head.position.set(0, 0, -0.74);
      g.add(head);
      const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.7 }));
      tipL.rotation.z = Math.PI / 2;
      tipL.position.set(-0.33, 0, -0.74);
      g.add(tipL);
      const tipR = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.7 }));
      tipR.rotation.z = -Math.PI / 2;
      tipR.position.set(0.33, 0, -0.74);
      g.add(tipR);
    }
    return g;
  }

  F.createCharacterMesh = function (palette) {
    const root = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.58, metalness: 0.08 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.78, metalness: 0.04 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b892, roughness: 0.62, metalness: 0.02 });
    const accentMat = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.42, metalness: 0.22 });
    const gearMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.28 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x141923, roughness: 0.5, metalness: 0.2 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.85, metalness: 0.05 });

    // --- Torso Group (tapered athletic chest + tactical vest + belt) ---
    const torso = new THREE.Group();
    torso.position.y = 1.06;

    // Upper chest (wider shoulders, athletic taper)
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.66, 14), bodyMat);
    chest.scale.set(1.08, 1.0, 0.66);
    chest.castShadow = true;
    chest.receiveShadow = true;
    torso.add(chest);

    // Tactical chest vest overlay
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.27, 0.4, 12), gearMat);
    vest.scale.set(1.04, 1.0, 0.72);
    vest.position.y = 0.08;
    vest.castShadow = true;
    torso.add(vest);

    // Chest emblem / stripe
    const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.05), accentMat);
    chestStripe.position.set(0, 0.14, -0.22);
    torso.add(chestStripe);

    // Collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.1, 12), gearMat);
    collar.position.y = 0.34;
    torso.add(collar);

    // Pelvis / Waist + Utility Belt
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.25, 0.11, 14), gearMat);
    belt.scale.set(1.05, 1.0, 0.72);
    belt.position.y = -0.32;
    torso.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), accentMat);
    buckle.position.set(0, -0.32, -0.19);
    torso.add(buckle);

    // Hip pouches
    const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.12), gearMat);
    pouchL.position.set(-0.27, -0.31, 0);
    torso.add(pouchL);
    const pouchR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.12), gearMat);
    pouchR.position.set(0.27, -0.31, 0);
    torso.add(pouchR);

    // Detailed Tactical Backpack + Straps
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.19), gearMat);
    pack.position.set(0, 0.05, 0.24);
    pack.castShadow = true;
    torso.add(pack);
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.21), accentMat);
    packFlap.position.set(0, 0.2, 0.25);
    torso.add(packFlap);
    const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.07), bodyMat);
    packPocket.position.set(0, -0.06, 0.35);
    torso.add(packPocket);

    root.add(torso);

    // --- Head Group (smooth oval head, facial features, hair & tactical headset) ---
    const headPivot = new THREE.Group();
    headPivot.position.y = 1.46;

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.18, 12), skinMat);
    neck.position.y = 0.02;
    headPivot.add(neck);

    // Sculpted rounded head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), skinMat);
    head.scale.set(0.92, 1.08, 0.98);
    head.position.y = 0.27;
    head.castShadow = true;
    headPivot.add(head);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.21, 0.26, 0.01);
    headPivot.add(earL);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.21, 0.26, 0.01);
    headPivot.add(earR);

    // Nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 8), skinMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.25, -0.22);
    headPivot.add(nose);

    // Eyes (sclera + dark iris)
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.075, 0.075].forEach((ex) => {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), eyeWhiteMat);
      ew.scale.set(1, 0.85, 0.5);
      ew.position.set(ex, 0.3, -0.195);
      headPivot.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
      ep.position.set(ex, 0.3, -0.21);
      headPivot.add(ep);
      // Eyebrow
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.025), hairMat);
      brow.position.set(ex, 0.345, -0.2);
      headPivot.add(brow);
    });

    // Stylized Hair Cap & Back
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.242, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.scale.set(0.95, 1.02, 1.02);
    hair.position.set(0, 0.295, 0.025);
    hair.rotation.x = 0.12;
    hair.castShadow = true;
    headPivot.add(hair);

    // Tactical Headband / Visor Strip
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.026, 8, 20), accentMat);
    headband.rotation.x = Math.PI / 2 - 0.1;
    headband.position.set(0, 0.37, 0);
    headPivot.add(headband);

    // Sleek Tactical Headset Ear Cups
    const cupGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12);
    cupGeo.rotateZ(Math.PI / 2);
    const cupL = new THREE.Mesh(cupGeo, gearMat);
    cupL.position.set(-0.225, 0.27, 0.01);
    headPivot.add(cupL);
    const cupR = new THREE.Mesh(cupGeo, gearMat);
    cupR.position.set(0.225, 0.27, 0.01);
    headPivot.add(cupR);

    root.add(headPivot);

    // --- Athletic Legs (thigh, knee pad, tapered calf, tactical boot) ---
    function buildLeg(side) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.155, 0.72, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.092, 0.36, 12), pantsMat);
      thigh.position.y = -0.17;
      thigh.castShadow = true;
      leg.add(thigh);

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), gearMat);
      knee.scale.set(0.95, 0.9, 1.15);
      knee.position.set(0, -0.35, -0.025);
      leg.add(knee);

      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.07, 0.3, 12), pantsMat);
      calf.position.y = -0.49;
      calf.castShadow = true;
      leg.add(calf);

      // Tactical Boot
      const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.14, 12), bootMat);
      bootAnkle.position.y = -0.64;
      bootAnkle.castShadow = true;
      leg.add(bootAnkle);

      const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.1, 0.28), bootMat);
      bootFoot.position.set(0, -0.68, -0.055);
      bootFoot.castShadow = true;
      leg.add(bootFoot);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.035, 0.29), accentMat);
      sole.position.set(0, -0.715, -0.055);
      leg.add(sole);

      return leg;
    }

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);
    root.add(leftLeg);
    root.add(rightLeg);

    // --- Athletic Arms (shoulder pad, bicep, forearm, gloved hand) ---
    function buildArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.39, 1.32, 0);

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), bodyMat);
      shoulder.castShadow = true;
      arm.add(shoulder);

      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), gearMat);
      pad.position.set(side * 0.02, 0.02, 0);
      pad.rotation.z = -side * 0.35;
      arm.add(pad);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.074, 0.3, 12), bodyMat);
      upper.position.y = -0.15;
      upper.castShadow = true;
      arm.add(upper);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), bodyMat);
      elbow.position.y = -0.3;
      arm.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.058, 0.28, 12), skinMat);
      forearm.position.y = -0.43;
      forearm.castShadow = true;
      arm.add(forearm);

      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), gearMat);
      glove.scale.set(0.95, 1.1, 1.0);
      glove.position.y = -0.58;
      arm.add(glove);

      return arm;
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Weapon holder attached to right gloved hand
    const gunSlot = new THREE.Group();
    gunSlot.position.set(0, -0.54, -0.12);
    gunSlot.rotation.x = Math.PI / 2;
    const gunModels = {
      ar: createGunMesh('ar'),
      shotgun: createGunMesh('shotgun'),
      sniper: createGunMesh('sniper'),
      pickaxe: createGunMesh('pickaxe')
    };
    Object.values(gunModels).forEach((m) => gunSlot.add(m));
    rightArm.add(gunSlot);

    root.add(leftArm);
    root.add(rightArm);

    // --- Custom Unique Character Costume Overrides ---
    const model = palette.model || 'soldier';
    const clearGroup = (g) => { while (g.children.length > 0) g.remove(g.children[0]); };

    if (model === 'banana') {
      // Iconic Peely-style giant curved Banana!
      clearGroup(torso);
      clearGroup(headPivot);
      const yellowMat = new THREE.MeshStandardMaterial({
        color: 0xffc800,
        emissive: 0x3b2800,
        emissiveIntensity: 0.25,
        roughness: 0.55,
        metalness: 0.0
      });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c3310, roughness: 0.85, metalness: 0.02 });

      const bananaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 1.38, 16), yellowMat);
      bananaBody.position.set(0, 0.25, 0);
      bananaBody.scale.set(1.0, 1.0, 0.92);
      bananaBody.castShadow = true;
      torso.add(bananaBody);

      const bananaTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), yellowMat);
      bananaTop.scale.set(1, 1.45, 0.92);
      bananaTop.position.set(0, 0.9, 0.02);
      bananaTop.rotation.x = 0.22;
      bananaTop.castShadow = true;
      torso.add(bananaTop);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 8), stemMat);
      stem.position.set(0, 1.24, 0.14);
      stem.rotation.x = 0.45;
      torso.add(stem);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stemMat);
      tip.scale.set(1.2, 0.45, 1.0);
      tip.position.set(0, -0.45, 0);
      torso.add(tip);

      // Goofy happy banana face right on the upper body
      [-0.1, 0.1].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ew.position.set(ex, 0.62, -0.25);
        torso.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        ep.position.set(ex, 0.62, -0.285);
        torso.add(ep);
      });
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI), stemMat);
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.5, -0.27);
      torso.add(smile);

      // Slight yellow peel tint on arms & legs
      leftArm.position.x = -0.35;
      rightArm.position.x = 0.35;
    } else if (model === 'hotdog') {
      // Giant hilarious Hot Dog costume with toasted bun & mustard zig-zag!
      clearGroup(torso);
      clearGroup(headPivot);
      const sausageMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.08 });
      const bunMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, metalness: 0.02 });
      const mustardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.05 });

      const sausage = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.32, 16), sausageMat);
      sausage.position.set(0, 0.28, 0);
      sausage.castShadow = true;
      torso.add(sausage);
      const sTop = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), sausageMat);
      sTop.position.set(0, 0.94, 0);
      torso.add(sTop);
      const sBot = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), sausageMat);
      sBot.position.set(0, -0.38, 0);
      torso.add(sBot);

      // Left & right toasted bun halves cradling the sausage
      [-0.2, 0.2].forEach((bx) => {
        const bun = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.12, 14), bunMat);
        bun.scale.set(0.9, 1.0, 1.25);
        bun.position.set(bx, 0.22, 0.05);
        bun.castShadow = true;
        torso.add(bun);
      });

      // Mustard squiggle down the front
      for (let i = 0; i < 6; i++) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), mustardMat);
        sq.position.set(i % 2 === 0 ? -0.04 : 0.04, 0.42 - i * 0.13, -0.27);
        sq.rotation.z = i % 2 === 0 ? 0.45 : -0.45;
        torso.add(sq);
      }

      // Cute eyes on top of the hot dog
      [-0.09, 0.09].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ew.position.set(ex, 0.72, -0.25);
        torso.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        ep.position.set(ex, 0.72, -0.285);
        torso.add(ep);
      });
    } else if (model === 'girl') {
      // Stylish Girl character with flowing ponytail & pleated accent skirt!
      const ponyMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 });
      const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.48, 10), ponyMat);
      ponytail.position.set(0, 0.2, 0.27);
      ponytail.rotation.x = 0.48;
      headPivot.add(ponytail);
      const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 8, 12), accentMat);
      hairTie.position.set(0, 0.37, 0.2);
      headPivot.add(hairTie);

      // Re-tint hair slightly warmer brown
      headPivot.children.forEach((ch) => {
        if (ch.material === hairMat) ch.material = ponyMat;
      });

      // Pleated skirt around waist
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.28, 14), bodyMat);
      skirt.position.set(0, -0.34, 0);
      skirt.castShadow = true;
      torso.add(skirt);

      // Slightly slimmer shoulders for feminine athletic silhouette
      leftArm.position.x = -0.35;
      rightArm.position.x = 0.35;
      chest.scale.set(0.95, 0.98, 0.64);
    } else if (model === 'robot') {
      // Futuristic Mecha Robot with glowing cyan visor & antennas!
      clearGroup(headPivot);
      const steel = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.85 });
      const visorGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.42), steel);
      rHead.position.y = 0.28;
      rHead.castShadow = true;
      headPivot.add(rHead);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.05), visorGlow);
      visor.position.set(0, 0.3, -0.21);
      headPivot.add(visor);

      [-0.17, 0.17].forEach((ax) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.26, 8), steel);
        ant.position.set(ax, 0.56, 0);
        headPivot.add(ant);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), visorGlow);
        bulb.position.set(ax, 0.7, 0);
        headPivot.add(bulb);
      });

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), visorGlow);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.12, -0.24);
      torso.add(core);
    } else if (model === 'ninja') {
      // Stealth Ninja with hood, face mask, glowing eyes & flowing crimson scarf!
      clearGroup(headPivot);
      const ninjaDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.15 });
      const redGlow = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });

      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 14), ninjaDark);
      hood.scale.set(0.95, 1.08, 1.0);
      hood.position.y = 0.28;
      hood.castShadow = true;
      headPivot.add(hood);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 8, 20), scarfMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.36;
      headPivot.add(band);

      [-0.08, 0.08].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.025, 0.03), redGlow);
        eye.position.set(ex, 0.29, -0.23);
        eye.rotation.z = ex < 0 ? -0.18 : 0.18;
        headPivot.add(eye);
      });

      // Flowing scarf tails behind back
      [-0.08, 0.08].forEach((sx, i) => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.03), scarfMat);
        tail.position.set(sx, 0.05, 0.36);
        tail.rotation.x = 0.38;
        tail.rotation.z = i === 0 ? -0.15 : 0.15;
        torso.add(tail);
      });
    } else if (model === 'shark') {
      // Playful Shark onesie with dorsal fin & jagged white teeth around the hood!
      const sharkBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), sharkBlue);
      hood.position.set(0, 0.32, 0.02);
      hood.rotation.x = -0.35;
      hood.castShadow = true;
      headPivot.add(hood);

      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6), sharkBlue);
      fin.scale.set(0.35, 1.0, 1.2);
      fin.position.set(0, 0.62, 0.04);
      fin.rotation.x = -0.35;
      headPivot.add(fin);

      // Jagged white shark teeth lining top edge of hood
      for (let i = -2; i <= 2; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 4), whiteMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(i * 0.068, 0.42, -0.2);
        headPivot.add(tooth);
      }

      // White shark belly patch
      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.06), whiteMat);
      belly.position.set(0, -0.02, -0.2);
      torso.add(belly);
    } else if (model === 'knight') {
      // Royal Medieval Knight with gleaming helmet, gold plume & royal cape!
      clearGroup(headPivot);
      const armor = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.8 });
      const capeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });

      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.48, 12), armor);
      helm.position.y = 0.28;
      helm.castShadow = true;
      headPivot.add(helm);

      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      slit.position.set(0, 0.3, -0.22);
      headPivot.add(slit);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.44), gold);
      crest.position.set(0, 0.6, 0.02);
      headPivot.add(crest);

      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.05), capeMat);
      cape.position.set(0, -0.05, 0.33);
      cape.rotation.x = 0.14;
      cape.castShadow = true;
      torso.add(cape);
    } else if (model === 'santa') {
      // Jolly Santa with red velvet coat, white fur trim, fluffy beard & floppy Santa hat!
      const whiteFur = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
      const santaRed = new THREE.MeshStandardMaterial({ color: 0xcc1818, roughness: 0.72 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.8 });

      // Plump jolly belly & white vertical coat trim
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), santaRed);
      belly.scale.set(1.02, 0.85, 0.92);
      belly.position.set(0, -0.08, -0.04);
      torso.add(belly);

      const trimV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.66, 0.08), whiteFur);
      trimV.position.set(0, 0.0, -0.25);
      torso.add(trimV);

      const trimHem = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), whiteFur);
      trimHem.rotation.x = Math.PI / 2;
      trimHem.position.set(0, -0.34, 0);
      torso.add(trimHem);

      const buckleS = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.06), goldMat);
      buckleS.position.set(0, -0.18, -0.33);
      torso.add(buckleS);

      // Fluffy white beard & mustache
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), whiteFur);
      beard.scale.set(1.05, 1.05, 0.75);
      beard.position.set(0, 0.1, -0.13);
      headPivot.add(beard);

      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.08), whiteFur);
      stache.position.set(0, 0.21, -0.23);
      headPivot.add(stache);

      // Red Santa hat seated snugly right on the head with white brim & pom-pom
      // Hide headband so Santa's white brim sits cleanly
      headPivot.children.forEach((ch) => {
        if (ch.geometry && ch.geometry.type === 'TorusGeometry') ch.visible = false;
      });
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.058, 10, 22), whiteFur);
      brim.rotation.x = Math.PI / 2;
      brim.position.set(0, 0.39, 0.01);
      headPivot.add(brim);

      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 0.4, 0.01);
      hatGroup.rotation.x = 0.22; // tilts gently backward over the head
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.235, 0.46, 14), santaRed);
      hat.position.set(0, 0.21, 0);
      hat.castShadow = true;
      hatGroup.add(hat);

      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), whiteFur);
      pom.position.set(0, 0.45, 0);
      hatGroup.add(pom);
      headPivot.add(hatGroup);
    } else if (model === 'grouch') {
      // Mischievous fuzzy lime-green holiday Grouch!
      const grinchMat = new THREE.MeshStandardMaterial({ color: 0x52b81f, emissive: 0x163805, emissiveIntensity: 0.2, roughness: 0.9 });
      const yellowEye = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const redHat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
      const whiteFur = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });

      clearGroup(headPivot);
      const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), grinchMat);
      gHead.scale.set(0.95, 1.08, 1.0);
      gHead.position.y = 0.28;
      gHead.castShadow = true;
      headPivot.add(gHead);

      // Mischievous glowing yellow eyes & angry brows
      [-0.08, 0.08].forEach((ex) => {
        const ey = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), yellowEye);
        ey.position.set(ex, 0.31, -0.22);
        headPivot.add(ey);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.04), new THREE.MeshBasicMaterial({ color: 0x14532d }));
        brow.position.set(ex, 0.36, -0.22);
        brow.rotation.z = ex < 0 ? -0.35 : 0.35;
        headPivot.add(brow);
      });

      const smirk = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x14532d }));
      smirk.rotation.z = Math.PI + 0.12;
      smirk.position.set(0.01, 0.2, -0.23);
      headPivot.add(smirk);

      // Red sneaky holiday hat (attached together in one tilted group so pom sits on tip!)
      const gHatGroup = new THREE.Group();
      gHatGroup.position.set(0, 0.43, 0.01);
      gHatGroup.rotation.x = 0.24;
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.05, 8, 18), whiteFur);
      brim.rotation.x = Math.PI / 2;
      gHatGroup.add(brim);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 12), redHat);
      hat.position.set(0, 0.2, 0);
      gHatGroup.add(hat);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), whiteFur);
      pom.position.set(0, 0.42, 0);
      gHatGroup.add(pom);
      headPivot.add(gHatGroup);

      // Fuzzy green collar ruff
      const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.06, 8, 16), grinchMat);
      ruff.rotation.x = Math.PI / 2;
      ruff.position.set(0, 0.32, 0);
      torso.add(ruff);
    } else if (model === 'spongey') {
      // Iconic square yellow Spongey parody with white shirt, red tie & brown square pants!
      clearGroup(torso);
      clearGroup(headPivot);
      const spongeYellow = new THREE.MeshStandardMaterial({
        color: 0xffc800,
        emissive: 0x3b2800,
        emissiveIntensity: 0.25,
        roughness: 0.68
      });
      const holeMat = new THREE.MeshStandardMaterial({ color: 0xd99b00, roughness: 0.9 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      const brownPants = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      const redTie = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

      const sqBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.84, 0.42), spongeYellow);
      sqBody.position.set(0, 0.34, 0);
      sqBody.castShadow = true;
      torso.add(sqBody);

      // Cute sponge pores/holes
      [[-0.26, 0.62], [0.28, 0.56], [-0.28, 0.14], [0.24, 0.18]].forEach(([hx, hy]) => {
        const pore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), holeMat);
        pore.rotation.x = Math.PI / 2;
        pore.position.set(hx, hy, -0.21);
        torso.add(pore);
      });

      // White shirt + brown square pants
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.44), whiteMat);
      shirt.position.set(0, -0.14, 0);
      torso.add(shirt);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.05), redTie);
      tie.position.set(0, -0.18, -0.24);
      torso.add(tie);
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.44), brownPants);
      shorts.position.set(0, -0.32, 0);
      torso.add(shorts);

      // Big cheerful blue eyes + nose + buck teeth!
      [-0.14, 0.14].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ew.position.set(ex, 0.42, -0.22);
        torso.add(ew);
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
        iris.position.set(ex, 0.42, -0.295);
        torso.add(iris);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        pupil.position.set(ex, 0.42, -0.33);
        torso.add(pupil);
      });
      const sNose = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.14, 8), spongeYellow);
      sNose.rotation.x = Math.PI / 2;
      sNose.position.set(0, 0.3, -0.28);
      torso.add(sNose);
      [-0.045, 0.045].forEach((tx) => {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.04), whiteMat);
        tooth.position.set(tx, 0.15, -0.23);
        torso.add(tooth);
      });

      leftArm.position.x = -0.45;
      rightArm.position.x = 0.45;
    } else if (model === 'irontitan') {
      // Sleek crimson & gold armored hero parody with glowing cyan chest reactor!
      clearGroup(headPivot);
      const armorRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.25, metalness: 0.85 });
      const armorGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.88 });
      const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });

      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), armorRed);
      helm.scale.set(0.95, 1.08, 1.0);
      helm.position.y = 0.28;
      helm.castShadow = true;
      headPivot.add(helm);

      const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.12), armorGold);
      faceplate.position.set(0, 0.27, -0.19);
      headPivot.add(faceplate);

      [-0.075, 0.075].forEach((ex) => {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.04), cyanGlow);
        slit.position.set(ex, 0.32, -0.25);
        headPivot.add(slit);
      });

      // Glowing chest arc reactor
      const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 18), armorGold);
      reactorRing.position.set(0, 0.14, -0.23);
      torso.add(reactorRing);
      const reactor = new THREE.Mesh(new THREE.CircleGeometry(0.082, 16), cyanGlow);
      reactor.position.set(0, 0.14, -0.235);
      reactor.rotation.y = Math.PI;
      torso.add(reactor);

      // Gold armor shoulder caps
      const gCapL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), armorGold);
      gCapL.position.set(0, 0.03, 0);
      leftArm.add(gCapL);
      const gCapR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), armorGold);
      gCapR.position.set(0, 0.03, 0);
      rightArm.add(gCapR);
    } else if (model === 'starguard') {
      // Star-spangled shield hero parody with winged helmet & round shield on back!
      const heroBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.35 });
      const heroRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.3 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });

      // Helmet wing accents
      [-0.22, 0.22].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.18), whiteMat);
        wing.position.set(wx, 0.4, 0.04);
        wing.rotation.x = 0.25;
        headPivot.add(wing);
      });

      // Chest star emblem
      const starBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), whiteMat);
      starBadge.scale.set(1.0, 1.0, 0.3);
      starBadge.position.set(0, 0.15, -0.24);
      torso.add(starBadge);

      // Iconic round concentric shield mounted on the back!
      const shieldGroup = new THREE.Group();
      shieldGroup.position.set(0, 0.08, 0.34);
      const sOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), heroRed);
      sOuter.rotation.x = Math.PI / 2;
      shieldGroup.add(sOuter);
      const sWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 24), whiteMat);
      sWhite.rotation.x = Math.PI / 2;
      shieldGroup.add(sWhite);
      const sInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 24), heroRed);
      sInner.rotation.x = Math.PI / 2;
      shieldGroup.add(sInner);
      const sCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 24), heroBlue);
      sCenter.rotation.x = Math.PI / 2;
      shieldGroup.add(sCenter);
      const sStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), whiteMat);
      sStar.position.z = 0.04;
      shieldGroup.add(sStar);
      torso.add(shieldGroup);
    } else if (model === 'megasmash') {
      // Huge muscular green Titan parody with purple shorts!
      const hulkGreen = new THREE.MeshStandardMaterial({ color: 0x1e9e35, roughness: 0.65, metalness: 0.04 });
      const purpleShorts = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.85 });

      clearGroup(torso);
      const bigChest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.32, 0.82, 14), hulkGreen);
      bigChest.scale.set(1.12, 1.0, 0.78);
      bigChest.castShadow = true;
      torso.add(bigChest);

      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 12), purpleShorts);
      shorts.scale.set(1.08, 1.0, 0.8);
      shorts.position.y = -0.34;
      torso.add(shorts);

      // Re-tint skin to emerald green & scale arms up bulky!
      headPivot.children.forEach((ch) => {
        if (ch.material === skinMat) ch.material = hulkGreen;
      });
      leftArm.position.x = -0.52;
      rightArm.position.x = 0.52;
      leftArm.scale.set(1.38, 1.12, 1.38);
      rightArm.scale.set(1.38, 1.12, 1.38);
      leftLeg.scale.set(1.22, 1.0, 1.22);
      rightLeg.scale.set(1.22, 1.0, 1.22);
    } else if (model === 'shelfelf') {
      // Classic cheerful Shelf Elf (Elf on the Shelf style parody)!
      const elfRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.62 });
      const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
      const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
      const brownHair = new THREE.MeshStandardMaterial({ color: 0x5c3310, roughness: 0.85 });

      // Red jumpsuit torso with crisp white scalloped collar ruff
      clearGroup(torso);
      const suit = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.68, 14), elfRed);
      suit.scale.set(1.04, 1.0, 0.72);
      suit.castShadow = true;
      torso.add(suit);

      // Pointed white elf collar around shoulders
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const point = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.16, 4), whiteTrim);
        point.rotation.x = Math.PI;
        point.position.set(Math.cos(ang) * 0.21, 0.27, Math.sin(ang) * 0.17);
        torso.add(point);
      }

      // Rosy rosy cheeks + cheerful elf smile
      [-0.125, 0.125].forEach((cx) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), cheekMat);
        cheek.scale.set(1, 0.75, 0.45);
        cheek.position.set(cx, 0.23, -0.2);
        headPivot.add(cheek);
      });
      const elfSmile = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 12, Math.PI), brownHair);
      elfSmile.rotation.z = Math.PI;
      elfSmile.position.set(0, 0.19, -0.22);
      headPivot.add(elfSmile);

      // Hide headset/headband, add neat brown bangs + iconic pointed red elf hat with white trim!
      headPivot.children.forEach((ch) => {
        if (ch.geometry && ch.geometry.type === 'TorusGeometry') ch.visible = false;
      });
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.12), brownHair);
      bangs.position.set(0, 0.37, -0.17);
      headPivot.add(bangs);

      const eHatGroup = new THREE.Group();
      eHatGroup.position.set(0, 0.4, 0.0);
      eHatGroup.rotation.x = 0.2;
      const eBrim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.048, 8, 22), whiteTrim);
      eBrim.rotation.x = Math.PI / 2;
      eHatGroup.add(eBrim);
      const eCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 14), elfRed);
      eCone.position.set(0, 0.24, 0);
      eCone.castShadow = true;
      eHatGroup.add(eCone);
      const eTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), whiteTrim);
      eTip.position.set(0, 0.49, 0);
      eHatGroup.add(eTip);
      headPivot.add(eHatGroup);
    } else if (model === 'lorddoom') {
      // Iconic hooded iron-masked villain (Dr. Doom style — Lord Doom)!
      clearGroup(headPivot);
      const cloakGreen = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78 });
      const ironSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.9 });
      const goldClasp = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
      const doomGlow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

      // Riveted iron face mask
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.24), ironSteel);
      mask.position.set(0, 0.28, -0.06);
      mask.castShadow = true;
      headPivot.add(mask);

      // Fierce glowing green eye slits
      [-0.078, 0.078].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.04), doomGlow);
        eye.position.set(ex, 0.32, -0.185);
        eye.rotation.z = ex < 0 ? -0.16 : 0.16;
        headPivot.add(eye);
      });

      // Iron mouth grill bars
      for (let i = -1; i <= 1; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.09, 0.03), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        bar.position.set(i * 0.055, 0.17, -0.18);
        headPivot.add(bar);
      }

      // Deep emerald-green hood wrapping over the iron mask
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 14), cloakGreen);
      hood.scale.set(1.0, 1.1, 1.05);
      hood.position.set(0, 0.31, 0.06);
      hood.castShadow = true;
      headPivot.add(hood);

      // Green tunic tabard, silver chest armor & twin gold cloak clasps with chain!
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.36), ironSteel);
      chestPlate.position.set(0, 0.12, -0.04);
      chestPlate.castShadow = true;
      torso.add(chestPlate);

      const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.08), cloakGreen);
      tabard.position.set(0, -0.12, -0.22);
      torso.add(tabard);

      [-0.2, 0.2].forEach((cx) => {
        const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), goldClasp);
        clasp.rotation.x = Math.PI / 2;
        clasp.position.set(cx, 0.24, -0.23);
        torso.add(clasp);
      });
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.035), goldClasp);
      chain.position.set(0, 0.24, -0.245);
      torso.add(chain);

      // Flowing royal emerald-green cape
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.05), cloakGreen);
      cape.position.set(0, -0.1, 0.32);
      cape.rotation.x = 0.16;
      cape.castShadow = true;
      torso.add(cape);
    } else if (model === 'pickle') {
      // Hilarious giant bumpy Pickle costume!
      clearGroup(torso);
      clearGroup(headPivot);
      const pickleMat = new THREE.MeshStandardMaterial({
        color: 0x4d8b22,
        emissive: 0x162b08,
        emissiveIntensity: 0.18,
        roughness: 0.58,
        metalness: 0.02
      });
      const bumpMat = new THREE.MeshStandardMaterial({ color: 0x346315, roughness: 0.72 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.85 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 1.24, 16), pickleMat);
      body.position.set(0, 0.25, 0);
      body.castShadow = true;
      torso.add(body);

      const top = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), pickleMat);
      top.position.set(0, 0.87, 0);
      top.castShadow = true;
      torso.add(top);

      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 12), pickleMat);
      bot.position.set(0, -0.37, 0);
      torso.add(bot);

      // Cute bumpy pickle ridges around the body
      const bumps = [
        [-0.22, 0.5, -0.15], [0.24, 0.38, -0.14], [-0.25, 0.12, 0.1],
        [0.26, -0.05, 0.08], [-0.18, -0.22, -0.18], [0.16, 0.65, 0.16],
        [0.0, 0.1, 0.28], [-0.2, 0.72, 0.08], [0.21, -0.24, -0.16]
      ];
      bumps.forEach(([bx, by, bz]) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), bumpMat);
        b.position.set(bx, by, bz);
        torso.add(b);
      });

      // Little pickle stem on top
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.18, 8), stemMat);
      stem.position.set(0.03, 1.15, 0.02);
      stem.rotation.z = -0.3;
      torso.add(stem);

      // Big goofy cartoon eyes & happy smile
      [-0.1, 0.1].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ew.position.set(ex, 0.66, -0.25);
        torso.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        ep.position.set(ex, 0.66, -0.295);
        torso.add(ep);
      });
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 6, 12, Math.PI), bumpMat);
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.52, -0.27);
      torso.add(smile);

      leftArm.position.x = -0.34;
      rightArm.position.x = 0.34;
    } else if (model === 'starry') {
      // Hilarious pink Starfish parody (pairs with Spongey!)
      clearGroup(torso);
      clearGroup(headPivot);
      const pinkMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0x3b0d24,
        emissiveIntensity: 0.16,
        roughness: 0.65
      });
      const shortsMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.72 });
      const flowerMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.7 });
      const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      // Chubby pink belly + tapered cone-head starfish silhouette
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), pinkMat);
      belly.scale.set(1.06, 0.96, 0.92);
      belly.position.set(0, -0.02, -0.02);
      belly.castShadow = true;
      torso.add(belly);

      const coneHead = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.88, 16), pinkMat);
      coneHead.position.set(0, 0.62, 0);
      coneHead.castShadow = true;
      torso.add(coneHead);

      const coneTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), pinkMat);
      coneTip.position.set(0, 1.03, 0);
      torso.add(coneTip);

      // Lime-green swim trunks with purple flower spots!
      const trunks = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.34, 0.28, 16), shortsMat);
      trunks.position.set(0, -0.26, 0);
      torso.add(trunks);
      [[-0.22, -0.26, -0.28], [0.22, -0.28, -0.28], [0.0, -0.25, 0.33], [-0.28, -0.28, 0.2]].forEach(([fx, fy, fz]) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), flowerMat);
        fl.scale.set(1.0, 0.8, 0.45);
        fl.position.set(fx, fy, fz);
        torso.add(fl);
      });

      // Goofy big white oval eyes + eyebrows + happy smile
      [-0.085, 0.085].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ew.scale.set(0.85, 1.25, 0.65);
        ew.position.set(ex, 0.56, -0.22);
        torso.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
        ep.position.set(ex, 0.56, -0.265);
        torso.add(ep);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.03), darkMat);
        brow.position.set(ex, 0.67, -0.2);
        brow.rotation.z = ex < 0 ? 0.12 : -0.12;
        torso.add(brow);
      });
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 14, Math.PI), darkMat);
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.42, -0.24);
      torso.add(smile);

      leftArm.position.x = -0.39;
      rightArm.position.x = 0.39;
    } else if (model === 'boxy') {
      // Faithful Boxy cardboard box costume (smiley box head, UP arrow box torso, green sleeves, blue jeans, duct tape!)
      const cardColor = 0xb88b5a;
      const cardMat = new THREE.MeshStandardMaterial({ color: cardColor, roughness: 0.88, metalness: 0.0 });
      const cardDark = new THREE.MeshStandardMaterial({ color: 0x966e43, roughness: 0.9 });
      const tapeMat = new THREE.MeshStandardMaterial({ color: 0x7a828c, roughness: 0.48, metalness: 0.25 });
      const whiteSole = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.7 });

      // Hand-drawn smiley face canvas texture for front of Boxy's box helmet!
      const headTexCanvas = document.createElement('canvas');
      headTexCanvas.width = 256;
      headTexCanvas.height = 256;
      const hctx = headTexCanvas.getContext('2d');
      hctx.fillStyle = '#b88b5a';
      hctx.fillRect(0, 0, 256, 256);
      // Subtle cardboard crease lines
      hctx.strokeStyle = 'rgba(70,45,20,0.28)';
      hctx.lineWidth = 4;
      hctx.strokeRect(4, 4, 248, 248);
      // Drawn circle face + dots eyes + crooked cute smile
      hctx.strokeStyle = '#3b2b1d';
      hctx.lineWidth = 6;
      hctx.beginPath();
      hctx.arc(128, 128, 92, 0, Math.PI * 2);
      hctx.stroke();
      hctx.fillStyle = '#2d2015';
      hctx.beginPath();
      hctx.arc(92, 118, 9, 0, Math.PI * 2);
      hctx.arc(166, 110, 9, 0, Math.PI * 2);
      hctx.fill();
      hctx.beginPath();
      hctx.arc(128, 118, 42, 0.25, Math.PI - 0.35);
      hctx.stroke();
      const headFrontTex = new THREE.CanvasTexture(headTexCanvas);
      headFrontTex.encoding = THREE.sRGBEncoding;

      // Bold black UP arrow canvas texture for front of Boxy's box torso!
      const chestTexCanvas = document.createElement('canvas');
      chestTexCanvas.width = 256;
      chestTexCanvas.height = 256;
      const cctx = chestTexCanvas.getContext('2d');
      cctx.fillStyle = '#b88b5a';
      cctx.fillRect(0, 0, 256, 256);
      cctx.strokeStyle = 'rgba(70,45,20,0.28)';
      cctx.lineWidth = 5;
      cctx.strokeRect(4, 4, 248, 248);
      // Big UP arrow
      cctx.fillStyle = '#2a221b';
      cctx.beginPath();
      cctx.moveTo(128, 26);
      cctx.lineTo(192, 102);
      cctx.lineTo(150, 102);
      cctx.lineTo(150, 224);
      cctx.lineTo(106, 224);
      cctx.lineTo(106, 102);
      cctx.lineTo(64, 102);
      cctx.closePath();
      cctx.fill();
      const chestFrontTex = new THREE.CanvasTexture(chestTexCanvas);
      chestFrontTex.encoding = THREE.sRGBEncoding;

      // --- Cardboard Box Head with flared flaps ---
      clearGroup(headPivot);
      const neckB = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 10), skinMat);
      neckB.position.y = 0.04;
      headPivot.add(neckB);

      const boxHeadMats = [
        cardMat, cardMat, cardDark, cardDark,
        cardMat,
        new THREE.MeshStandardMaterial({ map: headFrontTex, roughness: 0.88 }) // -Z front face
      ];
      const boxHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.54, 0.46), boxHeadMats);
      boxHead.position.y = 0.34;
      boxHead.castShadow = true;
      headPivot.add(boxHead);

      // Flared open flaps around bottom edge of head box
      const flapF = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.18), cardDark);
      flapF.position.set(0, 0.08, -0.29);
      flapF.rotation.x = 0.25;
      headPivot.add(flapF);
      const flapB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.18), cardDark);
      flapB.position.set(0, 0.08, 0.29);
      flapB.rotation.x = -0.25;
      headPivot.add(flapB);
      const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.46), cardDark);
      flapL.position.set(-0.31, 0.08, 0);
      flapL.rotation.z = -0.22;
      headPivot.add(flapL);
      const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.46), cardDark);
      flapR.position.set(0.31, 0.08, 0);
      flapR.rotation.z = 0.22;
      headPivot.add(flapR);

      // --- Cardboard Box Torso with bold UP arrow & flared bottom flaps ---
      clearGroup(torso);
      const boxTorsoMats = [
        cardMat, cardMat, cardDark, cardDark,
        cardMat,
        new THREE.MeshStandardMaterial({ map: chestFrontTex, roughness: 0.88 }) // -Z front face
      ];
      const boxTorso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.44), boxTorsoMats);
      boxTorso.position.set(0, 0.02, 0);
      boxTorso.castShadow = true;
      torso.add(boxTorso);

      // Flared bottom waist flaps
      const tFlapF = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.2), cardDark);
      tFlapF.position.set(0, -0.36, -0.28);
      tFlapF.rotation.x = 0.42;
      torso.add(tFlapF);
      const tFlapB = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.2), cardDark);
      tFlapB.position.set(0, -0.36, 0.28);
      tFlapB.rotation.x = -0.42;
      torso.add(tFlapB);
      const tFlapL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.44), cardDark);
      tFlapL.position.set(-0.4, -0.36, 0);
      tFlapL.rotation.z = -0.42;
      torso.add(tFlapL);
      const tFlapR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.44), cardDark);
      tFlapR.position.set(0.4, -0.36, 0);
      tFlapR.rotation.z = 0.42;
      torso.add(tFlapR);

      // Duct-taped cardboard shoulder pads & left forearm heart bracer!
      const sPadL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.24), cardMat);
      sPadL.position.set(-0.08, -0.02, 0);
      sPadL.rotation.z = 0.25;
      leftArm.add(sPadL);
      const sPadR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.24), cardMat);
      sPadR.position.set(0.08, -0.02, 0);
      sPadR.rotation.z = -0.25;
      rightArm.add(sPadR);

      // Left forearm cardboard guard + grey duct tape straps + red heart!
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.24, 10), cardMat);
      bracer.position.set(0, -0.42, 0);
      leftArm.add(bracer);
      const bTape1 = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 6, 14), tapeMat);
      bTape1.rotation.x = Math.PI / 2;
      bTape1.position.set(0, -0.36, 0);
      leftArm.add(bTape1);
      const bTape2 = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 14), tapeMat);
      bTape2.rotation.x = Math.PI / 2;
      bTape2.position.set(0, -0.48, 0);
      leftArm.add(bTape2);
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      heart.position.set(-0.078, -0.42, -0.02);
      leftArm.add(heart);

      // Duct-taped cardboard thigh pad (left leg) & shin guards + white sneaker toe caps
      const thighPad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.16), cardMat);
      thighPad.position.set(-0.02, -0.18, -0.06);
      leftLeg.add(thighPad);
      const tTape = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 6, 14), tapeMat);
      tTape.rotation.x = Math.PI / 2;
      tTape.position.set(0, -0.18, 0);
      leftLeg.add(tTape);

      [leftLeg, rightLeg].forEach((leg) => {
        const shin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 0.14), cardMat);
        shin.position.set(0, -0.49, -0.055);
        leg.add(shin);
        const sTape = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.015, 6, 14), tapeMat);
        sTape.rotation.x = Math.PI / 2;
        sTape.position.set(0, -0.49, 0);
        leg.add(sTape);
        const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.085), whiteSole);
        toeCap.position.set(0, -0.695, -0.185);
        leg.add(toeCap);
      });
    } else if (model === 'cr7' || model === 'leo10') {
      // Iconic Soccer GOAT skins: Ronaldo (#7) and Messi (#10)!
      const isCR7 = model === 'cr7';
      const jerseyCanvas = document.createElement('canvas');
      jerseyCanvas.width = 256;
      jerseyCanvas.height = 256;
      const jctx = jerseyCanvas.getContext('2d');
      if (isCR7) {
        jctx.fillStyle = '#b91c1c';
        jctx.fillRect(0, 0, 256, 256);
        jctx.fillStyle = '#166534';
        jctx.fillRect(0, 200, 256, 56);
        jctx.fillStyle = '#facc15';
      } else {
        for (let i = 0; i < 6; i++) {
          jctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#f8fafc';
          jctx.fillRect(i * (256 / 6), 0, 256 / 6 + 1, 256);
        }
        jctx.fillStyle = '#0f172a';
      }
      jctx.font = '900 130px Segoe UI, sans-serif';
      jctx.textAlign = 'center';
      jctx.textBaseline = 'middle';
      jctx.fillText(isCR7 ? '7' : '10', 128, 132);
      const jerseyTex = new THREE.CanvasTexture(jerseyCanvas);
      jerseyTex.encoding = THREE.sRGBEncoding;

      // Replace tactical vest & backpack with clean athletic soccer jersey!
      clearGroup(torso);
      const jMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.62, metalness: 0.05 });
      const jersey = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), jMat);
      jersey.position.set(0, 0.04, 0);
      jersey.castShadow = true;
      torso.add(jersey);

      const shortsMat = new THREE.MeshStandardMaterial({ color: isCR7 ? 0x166534 : 0x0f172a, roughness: 0.72 });
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.35), shortsMat);
      shorts.position.set(0, -0.34, 0);
      torso.add(shorts);

      // Hide tactical headset for sleek soccer athlete look
      headPivot.children.forEach((ch) => {
        if (ch.geometry && (ch.geometry.type === 'TorusGeometry' || ch.geometry.type === 'CylinderGeometry')) {
          if (ch.position.y > 0.2) ch.visible = false;
        }
      });

      if (isCR7) {
        // Sharp swept-up styled hair crest
        const hairCrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.28), hairMat);
        hairCrest.position.set(0, 0.51, -0.02);
        hairCrest.rotation.x = -0.2;
        headPivot.add(hairCrest);
      } else {
        // Neat trimmed beard for Leo #10
        const beard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.16), hairMat);
        beard.position.set(0, 0.14, -0.14);
        headPivot.add(beard);
      }

      // Tall soccer socks & colorful cleats
      const sockMat = new THREE.MeshStandardMaterial({ color: isCR7 ? 0xb91c1c : 0xf8fafc, roughness: 0.7 });
      const cleatMat = new THREE.MeshStandardMaterial({ color: isCR7 ? 0xfacc15 : 0xf59e0b, roughness: 0.35, metalness: 0.45 });
      [leftLeg, rightLeg].forEach((leg) => {
        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.26, 12), sockMat);
        sock.position.y = -0.5;
        leg.add(sock);
        const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.29), cleatMat);
        cleat.position.set(0, -0.695, -0.055);
        leg.add(cleat);
      });
    } else if (model === 'trump') {
      // Stylized caricature suit skin: navy suit, white shirt, long red tie, golden-blonde swept hair!
      const suitNavy = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65, metalness: 0.08 });
      const whiteShirt = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      const redTie = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      const blondeHair = new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.75 });
      const goldPin = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });

      clearGroup(torso);
      const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.68, 0.36), suitNavy);
      jacket.position.set(0, 0.02, 0);
      jacket.castShadow = true;
      torso.add(jacket);

      // White shirt V-front & signature long red tie
      const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.46, 0.04), whiteShirt);
      shirtFront.position.set(0, 0.12, -0.175);
      torso.add(shirtFront);

      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.64, 0.045), redTie);
      tie.position.set(0, -0.02, -0.195);
      torso.add(tie);

      const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 4), redTie);
      tieTip.rotation.x = Math.PI;
      tieTip.rotation.y = Math.PI / 4;
      tieTip.position.set(0, -0.37, -0.195);
      torso.add(tieTip);

      // Gold lapel pin
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.03), goldPin);
      pin.position.set(0.16, 0.19, -0.19);
      torso.add(pin);

      // Hide tactical headset & style signature swept golden-blonde hair
      headPivot.children.forEach((ch) => {
        if (ch.material === hairMat) ch.material = blondeHair;
        if (ch.geometry && (ch.geometry.type === 'TorusGeometry' || ch.geometry.type === 'CylinderGeometry')) {
          if (ch.position.y > 0.2) ch.visible = false;
        }
      });

      const sweep = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.44), blondeHair);
      sweep.position.set(0.02, 0.49, -0.04);
      sweep.rotation.z = -0.12;
      sweep.rotation.x = -0.1;
      headPivot.add(sweep);
    }

    function setWeapon(id) {
      Object.keys(gunModels).forEach((k) => {
        gunModels[k].visible = (k === id);
      });
    }
    setWeapon('ar');

    // --- Mix-and-Match Accessory Hat Attachment (works on ANY skin!) ---
    const hatId = palette.hat || 'none';
    if (hatId && hatId !== 'none') {
      const hatAnchor = new THREE.Group();
      // Taller anchor for giant costume skins like Banana, Pickle, Hot Dog, Spongey, Starry, Boxy
      const tallSkins = ['banana', 'pickle', 'hotdog', 'spongey', 'starry'];
      const hatY = tallSkins.includes(model) ? 1.0 : model === 'boxy' ? 0.65 : 0.49;
      hatAnchor.position.set(0, hatY, 0);

      if (hatId === 'crown') {
        const gMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.14, 14), gMat);
        hatAnchor.add(band);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), gMat);
          sp.position.set(Math.cos(a) * 0.18, 0.12, Math.sin(a) * 0.18);
          hatAnchor.add(sp);
        }
      } else if (hatId === 'santahat') {
        const red = new THREE.MeshStandardMaterial({ color: 0xcc1818, roughness: 0.65 });
        const fur = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
        const br = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.048, 8, 18), fur);
        br.rotation.x = Math.PI / 2;
        hatAnchor.add(br);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.42, 12), red);
        cone.position.y = 0.2;
        cone.rotation.x = 0.22;
        hatAnchor.add(cone);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), fur);
        pom.position.set(0, 0.4, 0.09);
        hatAnchor.add(pom);
      } else if (hatId === 'tophat') {
        const blk = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
        const band = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), blk);
        hatAnchor.add(brim);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.36, 16), blk);
        top.position.y = 0.19;
        hatAnchor.add(top);
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.176, 0.06, 16), band);
        rib.position.y = 0.06;
        hatAnchor.add(rib);
      } else if (hatId === 'halo') {
        const glow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 24), glow);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.18;
        hatAnchor.add(halo);
      } else if (hatId === 'party') {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 }));
        cone.position.y = 0.18;
        hatAnchor.add(cone);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        pom.position.y = 0.39;
        hatAnchor.add(pom);
      } else if (hatId === 'horns') {
        const hMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 });
        [-0.18, 0.18].forEach((hx) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 8), hMat);
          horn.position.set(hx, 0.08, 0);
          horn.rotation.z = hx < 0 ? 0.55 : -0.55;
          hatAnchor.add(horn);
        });
      } else if (hatId === 'propeller') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }));
        hatAnchor.add(cap);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        pin.position.y = 0.24;
        hatAnchor.add(pin);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.065), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        blade.position.y = 0.3;
        hatAnchor.add(blade);
      } else if (hatId === 'poop') {
        // Hilarious stacked swirl Poop Hat with cute cartoon eyes & smile!
        const pMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.65, metalness: 0.05 });
        const tier1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.085, 10, 20), pMat);
        tier1.rotation.x = Math.PI / 2;
        tier1.position.y = 0.05;
        hatAnchor.add(tier1);
        const tier2 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.075, 10, 18), pMat);
        tier2.rotation.x = Math.PI / 2;
        tier2.position.y = 0.16;
        hatAnchor.add(tier2);
        const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 12), pMat);
        tier3.position.set(0.015, 0.29, 0);
        tier3.rotation.z = -0.25;
        hatAnchor.add(tier3);
        // Cute cartoon eyes on the poop hat
        [-0.065, 0.065].forEach((ex) => {
          const ew = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          ew.position.set(ex, 0.13, -0.19);
          hatAnchor.add(ew);
          const ep = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
          ep.position.set(ex, 0.13, -0.22);
          hatAnchor.add(ep);
        });
      }

      if (tallSkins.includes(model)) torso.add(hatAnchor);
      else headPivot.add(hatAnchor);
    }

    return {
      root,
      torso,
      headPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      gunSlot,
      setWeapon,
      bodyMat,
      origColor: palette.body,
      flashTimer: 0,
      walkPhase: 0
    };
  };

  F.animateCharacter = function (charMesh, speed, grounded, dt, aimPitch = 0, firing = false) {
    if (charMesh.flashTimer > 0) {
      charMesh.flashTimer -= dt;
      charMesh.bodyMat.color.setHex(charMesh.flashTimer > 0 ? 0xffffff : charMesh.origColor);
    }

    if (speed > 0.6 && grounded) {
      charMesh.walkPhase += dt * Math.min(speed * 1.45, 14);
      const swing = Math.sin(charMesh.walkPhase) * 0.62;
      charMesh.leftLeg.rotation.x = swing;
      charMesh.rightLeg.rotation.x = -swing;
      charMesh.leftArm.rotation.x = -swing * 0.6;
    } else if (!grounded) {
      charMesh.leftLeg.rotation.x = 0.35;
      charMesh.rightLeg.rotation.x = -0.25;
      charMesh.leftArm.rotation.x = -0.4;
    } else {
      charMesh.leftLeg.rotation.x *= 0.8;
      charMesh.rightLeg.rotation.x *= 0.8;
      charMesh.leftArm.rotation.x *= 0.8;
    }

    // Hold gun arm up aimed toward pitch
    charMesh.rightArm.rotation.x = Math.PI / 2 - 0.12 + aimPitch * 0.85 - (firing ? 0.18 : 0);
    charMesh.headPivot.rotation.x = aimPitch * 0.5;
  };

  F.animateVictoryDance = function (charMesh, time) {
    // Choreographed 4-move hype Fortnite-style Victory Dance routine!
    if (charMesh.gunSlot) charMesh.gunSlot.visible = false;

    const beat = time * 8.2;
    const bounce = Math.abs(Math.sin(beat));
    const phase = Math.floor(time / 2.2) % 4; // Cycles through 4 distinct hype moves

    if (phase === 0) {
      // Move 1: High-Energy Floss Groove
      const s = Math.sin(beat * 1.15);
      charMesh.torso.position.y = 1.06 + bounce * 0.1;
      charMesh.torso.rotation.z = -s * 0.24;
      charMesh.torso.rotation.x = 0.06;
      charMesh.headPivot.position.y = 1.46 + bounce * 0.1;
      charMesh.headPivot.rotation.y = s * 0.22;
      charMesh.headPivot.rotation.z = -s * 0.14;
      charMesh.leftArm.rotation.x = -0.35 + s * 0.35;
      charMesh.rightArm.rotation.x = -0.35 - s * 0.35;
      charMesh.leftArm.rotation.z = s * 1.05 - 0.18;
      charMesh.rightArm.rotation.z = s * 1.05 + 0.18;
      charMesh.leftLeg.rotation.x = Math.sin(beat * 0.5) * 0.18;
      charMesh.rightLeg.rotation.x = -Math.sin(beat * 0.5) * 0.18;
      charMesh.leftLeg.rotation.z = -s * 0.14;
      charMesh.rightLeg.rotation.z = -s * 0.14;
    } else if (phase === 1) {
      // Move 2: Hype Electro Shuffle & Fist Pumps
      const kick = Math.sin(beat);
      charMesh.torso.position.y = 1.06 + bounce * 0.2;
      charMesh.torso.rotation.z = Math.sin(beat * 0.5) * 0.18;
      charMesh.torso.rotation.x = -0.08;
      charMesh.headPivot.position.y = 1.46 + bounce * 0.2;
      charMesh.headPivot.rotation.x = Math.sin(beat) * 0.18;
      charMesh.headPivot.rotation.y = Math.sin(beat * 0.5) * 0.32;
      charMesh.leftArm.rotation.x = -2.2 + kick * 1.1;
      charMesh.rightArm.rotation.x = -2.2 - kick * 1.1;
      charMesh.leftArm.rotation.z = -0.45 - Math.abs(kick) * 0.35;
      charMesh.rightArm.rotation.z = 0.45 + Math.abs(kick) * 0.35;
      charMesh.leftLeg.rotation.x = Math.max(-0.2, kick * 0.85);
      charMesh.rightLeg.rotation.x = Math.max(-0.2, -kick * 0.85);
      charMesh.leftLeg.rotation.z = Math.max(0, kick) * 0.28;
      charMesh.rightLeg.rotation.z = Math.min(0, kick) * 0.28;
    } else if (phase === 2) {
      // Move 3: Champion Jump Spin!
      const hop = Math.abs(Math.sin(beat * 0.9));
      charMesh.torso.position.y = 1.06 + hop * 0.32;
      charMesh.torso.rotation.z = Math.sin(beat) * 0.12;
      charMesh.torso.rotation.x = -0.1;
      charMesh.headPivot.position.y = 1.46 + hop * 0.32;
      charMesh.headPivot.rotation.x = -0.22;
      charMesh.headPivot.rotation.y = 0;
      charMesh.leftArm.rotation.x = -2.75;
      charMesh.rightArm.rotation.x = -2.75;
      charMesh.leftArm.rotation.z = -0.75 + Math.sin(beat) * 0.2;
      charMesh.rightArm.rotation.z = 0.75 - Math.sin(beat) * 0.2;
      charMesh.leftLeg.rotation.x = hop * 0.45;
      charMesh.rightLeg.rotation.x = -hop * 0.25;
      charMesh.leftLeg.rotation.z = -0.18;
      charMesh.rightLeg.rotation.z = 0.18;
      charMesh.root.rotation.y += 0.11;
    } else {
      // Move 4: Victory Dab Switch!
      const side = Math.sin(beat * 0.5) >= 0 ? 1 : -1;
      charMesh.torso.position.y = 1.06 + bounce * 0.14;
      charMesh.torso.rotation.z = side * 0.22;
      charMesh.torso.rotation.x = 0.16;
      charMesh.headPivot.position.y = 1.46 + bounce * 0.14;
      charMesh.headPivot.rotation.x = 0.32;
      charMesh.headPivot.rotation.y = -side * 0.55;
      if (side > 0) {
        charMesh.leftArm.rotation.x = -1.65;
        charMesh.leftArm.rotation.z = -1.35;
        charMesh.rightArm.rotation.x = -1.9;
        charMesh.rightArm.rotation.z = -0.85;
      } else {
        charMesh.rightArm.rotation.x = -1.65;
        charMesh.rightArm.rotation.z = 1.35;
        charMesh.leftArm.rotation.x = -1.9;
        charMesh.leftArm.rotation.z = 0.85;
      }
      charMesh.leftLeg.rotation.x = Math.sin(beat) * 0.28;
      charMesh.rightLeg.rotation.x = -Math.sin(beat) * 0.28;
      charMesh.leftLeg.rotation.z = -side * 0.15;
      charMesh.rightLeg.rotation.z = side * 0.15;
    }
  };

  F.animateEmote = function (charMesh, kind, time) {
    if (kind === 'dance') {
      F.animateVictoryDance(charMesh, time);
      return;
    }
    if (charMesh.gunSlot) charMesh.gunSlot.visible = false;
    const t = time * 8.0;
    if (kind === 'floss') {
      const s = Math.sin(t * 1.15);
      charMesh.torso.rotation.z = -s * 0.22;
      charMesh.torso.position.y = 1.06 + Math.abs(Math.sin(t * 1.15)) * 0.06;
      charMesh.leftArm.rotation.x = -0.35;
      charMesh.rightArm.rotation.x = -0.35;
      charMesh.leftArm.rotation.z = s * 0.95 - 0.15;
      charMesh.rightArm.rotation.z = s * 0.95 + 0.15;
      charMesh.leftLeg.rotation.z = -s * 0.1;
      charMesh.rightLeg.rotation.z = -s * 0.1;
    } else if (kind === 'wave') {
      charMesh.torso.rotation.z = Math.sin(t * 0.4) * 0.06;
      charMesh.rightArm.rotation.x = -2.85;
      charMesh.rightArm.rotation.z = 0.45 + Math.sin(t * 1.5) * 0.42;
      charMesh.leftArm.rotation.x = 0.12;
      charMesh.leftArm.rotation.z = -0.1;
      charMesh.headPivot.rotation.z = Math.sin(t * 0.4) * 0.12;
    } else if (kind === 'spin') {
      charMesh.leftArm.rotation.z = -1.35;
      charMesh.rightArm.rotation.z = 1.35;
      charMesh.leftArm.rotation.x = 0;
      charMesh.rightArm.rotation.x = 0;
      charMesh.root.rotation.y += 0.12;
    }
  };
})(window.FORTITE);
