(function (F) {
  F.createBot = function (scene, index, spawnX, spawnZ) {
    const skin = F.SKINS[F.randInt(0, F.SKINS.length - 1)];
    const name = F.BOT_NAMES[index % F.BOT_NAMES.length];
    const charMesh = F.createCharacterMesh({
      model: skin.model,
      body: skin.body,
      pants: skin.pants,
      accent: skin.accent
    });
    const y = F.getTerrainHeight(spawnX, spawnZ);
    charMesh.root.position.set(spawnX, y, spawnZ);
    scene.add(charMesh.root);

    return {
      isBot: true,
      name,
      alive: true,
      x: spawnX,
      y,
      z: spawnZ,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: F.rand(0, Math.PI * 2),
      pitch: 0,
      grounded: true,
      hp: 75,
      maxHp: 75,
      shield: 0,
      maxShield: 100,
      wood: 60,
      shields: 1,
      medkits: 1,
      weaponIdx: 0,
      fireTimer: F.rand(0.2, 0.8),
      burstTimer: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: F.rand(1.2, 2.8),
      buildCooldown: 0,
      healTimer: 0,
      state: 'roam',
      target: null,
      goalX: F.rand(-48, 48),
      goalZ: F.rand(-48, 48),
      goalTimer: F.rand(3, 8),
      firingAnim: 0,
      inAirDrop: true,
      busJumpT: F.rand(0.14, 0.84),
      airPhase: 'bus', // 'bus' | 'glide' | 'none'
      drivingCar: null,
      carCooldown: F.rand(3, 10),
      lastX: spawnX,
      lastZ: spawnZ,
      stuckTimer: 0,
      unstickTimer: 0,
      unstickTurn: 1,
      charMesh
    };
  };

  F.updateBot = function (bot, dt, allActors, fireCallback, moveAndCollide, cars = []) {
    if (!bot.alive || bot.airPhase === 'bus') return;

    // While gliding down from the Battle Bus, drift gently to the ground!
    if (bot.airPhase === 'glide') {
      bot.vy = Math.max(bot.vy - F.GRAVITY * dt * 0.25, -9.0);
      bot.vx = Math.sin(bot.yaw) * 4.5;
      bot.vz = Math.cos(bot.yaw) * 4.5;
      moveAndCollide(bot, dt);
      bot.charMesh.root.position.set(bot.x, bot.y, bot.z);
      bot.charMesh.root.rotation.y = bot.yaw;
      if (bot.gliderMesh) {
        bot.gliderMesh.visible = true;
        bot.gliderMesh.position.set(bot.x, bot.y, bot.z);
        bot.gliderMesh.rotation.y = bot.yaw;
      }
      if (bot.grounded) {
        bot.airPhase = 'none';
        bot.inAirDrop = false;
        if (bot.gliderMesh) bot.gliderMesh.visible = false;
      }
      return;
    }

    bot.fireTimer = Math.max(0, bot.fireTimer - dt);
    bot.buildCooldown = Math.max(0, bot.buildCooldown - dt);
    bot.firingAnim = Math.max(0, bot.firingAnim - dt);
    bot.carCooldown = Math.max(0, bot.carCooldown - dt);
    bot.goalTimer -= dt;
    bot.strafeTimer -= dt;

    // Bot driving a car around the island!
    if (bot.drivingCar) {
      const car = bot.drivingCar;
      // Check if an enemy is close or bot is hurt -> hop out to fight!
      let closeEnemy = false;
      for (const other of allActors) {
        if (!other.alive || other === bot || other.inAirDrop) continue;
        if (F.dist2D(car.x, car.z, other.x, other.z) < 22) { closeEnemy = true; break; }
      }
      if (closeEnemy || bot.hp < 45 || F.dist2D(car.x, car.z, bot.goalX, bot.goalZ) < 10) {
        car.driver = null;
        car.speed = 0;
        bot.drivingCar = null;
        bot.carCooldown = F.rand(12, 22);
        bot.x = car.x + Math.cos(car.yaw) * 2.5;
        bot.z = car.z - Math.sin(car.yaw) * 2.5;
        bot.y = F.getTerrainHeight(bot.x, bot.z);
        bot.charMesh.root.visible = true;
      } else {
        // Steer car toward goal (prefer safe zone if outside!)
        if (F.storm && Math.hypot(car.x - F.storm.targetX, car.z - F.storm.targetZ) > F.storm.targetRadius * 0.8) {
          bot.goalX = F.storm.targetX;
          bot.goalZ = F.storm.targetZ;
        }
        const dx = bot.goalX - car.x;
        const dz = bot.goalZ - car.z;
        const targetYaw = Math.atan2(-dx, -dz);
        car.yaw += F.angleDiff(car.yaw, targetYaw) * Math.min(1, dt * 1.8);
        car.speed = F.lerp(car.speed, 13.5, Math.min(1, dt * 2.5));
        car.x -= Math.sin(car.yaw) * car.speed * dt;
        car.z -= Math.cos(car.yaw) * car.speed * dt;
        if (F.resolveCarCollision) F.resolveCarCollision(car, false);
        const maxR = F.ISLAND_RADIUS * 0.86;
        const cr = Math.hypot(car.x, car.z);
        if (cr > maxR) {
          car.x = (car.x / cr) * maxR;
          car.z = (car.z / cr) * maxR;
          bot.goalX = 0;
          bot.goalZ = 0;
        }
        car.y = F.getTerrainHeight(car.x, car.z);
        car.mesh.position.set(car.x, car.y, car.z);
        car.mesh.rotation.y = car.yaw;
        for (const w of car.wheels) w.rotation.x -= car.speed * dt * 1.4;
        bot.x = car.x;
        bot.y = car.y + 0.6;
        bot.z = car.z;
        bot.yaw = car.yaw;
        bot.charMesh.root.visible = false;
        return;
      }
    } else if (bot.carCooldown <= 0 && cars.length > 0 && !bot.target) {
      // Hop into a nearby empty car to roam / rotate into the safe zone!
      for (const car of cars) {
        if (car.driver) continue;
        if (F.dist2D(bot.x, bot.z, car.x, car.z) < 9.5) {
          car.driver = bot;
          bot.drivingCar = car;
          bot.charMesh.root.visible = false;
          if (F.storm) {
            bot.goalX = F.storm.targetX + F.rand(-12, 12);
            bot.goalZ = F.storm.targetZ + F.rand(-12, 12);
          } else {
            bot.goalX = F.rand(-70, 70);
            bot.goalZ = F.rand(-70, 70);
          }
          return;
        }
      }
    }

    if (bot.strafeTimer <= 0) {
      bot.strafeDir = -bot.strafeDir;
      bot.strafeTimer = F.rand(1.1, 2.5);
    }

    // If low HP/shield and has heal, briefly pause to heal when safe
    if (bot.healTimer > 0) {
      bot.healTimer -= dt;
      if (bot.healTimer <= 0) {
        if (bot.hp < 65 && bot.medkits > 0) {
          bot.hp = Math.min(bot.maxHp, bot.hp + 50);
          bot.medkits--;
        } else if (bot.shield < 50 && bot.shields > 0) {
          bot.shield = Math.min(bot.maxShield, bot.shield + 50);
          bot.shields--;
        }
      }
      F.animateCharacter(bot.charMesh, 0, bot.grounded, dt, 0, false);
      return;
    }

    // 1. Acquire nearest living enemy within detection radius (ignore players still on Battle Bus / gliding!)
    let nearest = null;
    let nearestDist = 46;
    for (const other of allActors) {
      if (!other.alive || other === bot || other.inAirDrop) continue;
      const d = F.dist2D(bot.x, bot.z, other.x, other.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = other;
      }
    }
    bot.target = nearest;

    let moveX = 0;
    let moveZ = 0;
    let speed = 5.4;

    // Track if bot is stuck against a building/wall/rock and steer cleanly around it!
    if (Math.hypot(bot.x - bot.lastX, bot.z - bot.lastZ) < dt * 0.85) {
      bot.stuckTimer += dt;
    } else {
      bot.stuckTimer = Math.max(0, bot.stuckTimer - dt * 2);
    }
    bot.lastX = bot.x;
    bot.lastZ = bot.z;

    if (bot.stuckTimer > 0.65) {
      bot.stuckTimer = 0;
      bot.unstickTimer = F.rand(0.9, 1.5);
      bot.unstickTurn = Math.random() < 0.5 ? 1 : -1;
      if (bot.grounded) {
        bot.vy = 10.8;
        bot.grounded = false;
      }
    }

    // Priority 1: If outside or close to the storm edge, sprint straight into the safe zone!
    const inDangerStorm = F.storm && (
      Math.hypot(bot.x - F.storm.x, bot.z - F.storm.z) > F.storm.radius * 0.86 ||
      Math.hypot(bot.x - F.storm.targetX, bot.z - F.storm.targetZ) > Math.max(6, F.storm.targetRadius * 0.88)
    );

    if (bot.unstickTimer > 0) {
      bot.unstickTimer -= dt;
      // Steer sideways & slightly around the obstacle + hop if stuck
      bot.yaw += bot.unstickTurn * dt * 2.6;
      moveX = -Math.sin(bot.yaw);
      moveZ = -Math.cos(bot.yaw);
      speed = 6.2;
      if (bot.grounded && Math.random() < dt * 1.4) {
        bot.vy = 10.6;
        bot.grounded = false;
      }
    } else if (inDangerStorm) {
      // Sprint directly into safe zone center & use medkit if hurt!
      if (bot.hp < 55 && bot.medkits > 0 && bot.healTimer <= 0) {
        bot.healTimer = 1.6;
      }
      bot.goalX = F.storm.targetX + F.rand(-4, 4);
      bot.goalZ = F.storm.targetZ + F.rand(-4, 4);
      const dx = bot.goalX - bot.x;
      const dz = bot.goalZ - bot.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      bot.yaw += F.angleDiff(bot.yaw, desiredYaw) * Math.min(1, dt * 6);
      moveX = -Math.sin(bot.yaw);
      moveZ = -Math.cos(bot.yaw);
      speed = 7.4;
    } else if (bot.target) {
      const dx = bot.target.x - bot.x;
      const dz = bot.target.z - bot.z;
      const dy = (bot.target.y + 1.2) - (bot.y + 1.4);
      const dist = Math.hypot(dx, dz);

      const desiredYaw = Math.atan2(-dx, -dz);
      bot.yaw += F.angleDiff(bot.yaw, desiredYaw) * Math.min(1, dt * 2.8);
      bot.pitch = F.clamp(Math.atan2(dy, Math.max(1, dist)), -0.5, 0.5);

      // Pick weapon by distance
      const wantWeapon = dist < 13 ? 1 : dist > 48 ? 2 : 0;
      if (bot.weaponIdx !== wantWeapon) {
        bot.weaponIdx = wantWeapon;
        bot.charMesh.setWeapon(F.WEAPONS[wantWeapon].id);
      }

      // Defensive build if hurt and not on cooldown (occasional)
      if (bot.hp < 35 && bot.wood >= F.BUILD_COST && bot.buildCooldown <= 0 && dist < 30 && Math.random() < 0.08) {
        const pl = F.building.computePlacement('wall', bot.x, bot.y, bot.z, bot.yaw);
        if (F.building.place('wall', pl.x, pl.y, pl.z, pl.rotY, bot.name)) {
          bot.wood -= F.BUILD_COST;
          bot.buildCooldown = 14.0;
          if (bot.medkits > 0 && Math.random() < 0.3) {
            bot.healTimer = 2.0;
          }
        }
      }

      // Strafe and maintain ideal combat range
      const fwdX = -Math.sin(bot.yaw);
      const fwdZ = -Math.cos(bot.yaw);
      const rightX = Math.cos(bot.yaw);
      const rightZ = -Math.sin(bot.yaw);

      const idealMin = bot.weaponIdx === 1 ? 6 : 16;
      const idealMax = bot.weaponIdx === 1 ? 14 : 34;

      if (dist > idealMax) { moveX += fwdX; moveZ += fwdZ; }
      else if (dist < idealMin) { moveX -= fwdX * 0.7; moveZ -= fwdZ * 0.7; }

      moveX += rightX * bot.strafeDir * 0.85;
      moveZ += rightZ * bot.strafeDir * 0.85;
      speed = 5.8;

      // Jump occasionally during fights
      if (bot.grounded && Math.random() < dt * 0.35) {
        bot.vy = 10.5;
        bot.grounded = false;
      }

      // Shoot if roughly facing target (forgiving aim & slower fire rate)
      const aimErr = Math.abs(F.angleDiff(bot.yaw, desiredYaw));
      if (aimErr < 0.28 && bot.fireTimer <= 0 && dist < F.WEAPONS[bot.weaponIdx].range) {
        const w = F.WEAPONS[bot.weaponIdx];
        const origin = new THREE.Vector3(bot.x, bot.y + 1.45, bot.z);
        const targetPos = new THREE.Vector3(
          bot.target.x + F.rand(-1.85, 1.85),
          bot.target.y + F.rand(0.45, 2.15),
          bot.target.z + F.rand(-1.85, 1.85)
        );
        const dir = targetPos.sub(origin).normalize();
        fireCallback(bot, origin, dir, w);
        bot.fireTimer = w.fireRate * F.rand(2.8, 4.8);
        bot.firingAnim = 0.14;
      }
    } else {
      // Roam toward center/POIs or nearby chest
      const chest = F.map.findNearbyChest(bot.x, bot.y, bot.z, 20);
      if (chest) {
        bot.goalX = chest.x;
        bot.goalZ = chest.z;
        if (F.dist2D(bot.x, bot.z, chest.x, chest.z) < 3.0) {
          const loot = F.map.openChest(chest);
          if (loot) {
            bot.wood += loot.wood;
            bot.shields += loot.shields;
            bot.medkits += loot.medkits;
          }
        }
      } else if (bot.goalTimer <= 0 || F.dist2D(bot.x, bot.z, bot.goalX, bot.goalZ) < 6) {
        const ang = F.rand(0, Math.PI * 2);
        const r = F.rand(8, 56);
        bot.goalX = Math.cos(ang) * r;
        bot.goalZ = Math.sin(ang) * r;
        bot.goalTimer = F.rand(4, 9);
      }

      const dx = bot.goalX - bot.x;
      const dz = bot.goalZ - bot.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      bot.yaw += F.angleDiff(bot.yaw, desiredYaw) * Math.min(1, dt * 4);
      moveX = -Math.sin(bot.yaw);
      moveZ = -Math.cos(bot.yaw);
      speed = 5.4;
      bot.pitch *= 0.9;
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 0.01) {
      bot.vx = (moveX / len) * speed;
      bot.vz = (moveZ / len) * speed;
    } else {
      bot.vx = 0;
      bot.vz = 0;
    }

    moveAndCollide(bot, dt);

    bot.charMesh.root.position.set(bot.x, bot.y, bot.z);
    bot.charMesh.root.rotation.y = bot.yaw;
    F.animateCharacter(bot.charMesh, Math.hypot(bot.vx, bot.vz), bot.grounded, dt, bot.pitch, bot.firingAnim > 0);
  };
})(window.FORTITE);
