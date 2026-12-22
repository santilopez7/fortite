(function (F) {
  F.effects = {
    tracers: [],
    particles: [],
    scene: null,
    raycaster: new THREE.Raycaster(),

    init(scene) {
      this.scene = scene;
      this.tracers = [];
      this.particles = [];
    },

    spawnTracer(from, to, color = 0xfef08a, width = 0.05) {
      const dist = from.distanceTo(to);
      if (dist < 0.2) return;
      const geo = new THREE.CylinderGeometry(width * 0.4, width, dist, 5);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
      mesh.position.copy(mid);
      mesh.lookAt(to);
      this.scene.add(mesh);
      this.tracers.push({ mesh, life: 0.085, maxLife: 0.085 });
    },

    spawnBurst(pos, color = 0xfacc15, count = 7, speed = 7) {
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        const vel = new THREE.Vector3(
          F.rand(-1, 1),
          F.rand(0.3, 1.4),
          F.rand(-1, 1)
        ).normalize().multiplyScalar(speed * F.rand(0.45, 1.15));
        this.scene.add(m);
        this.particles.push({ mesh: m, vel, life: F.rand(0.28, 0.55) });
      }
    },

    update(dt) {
      for (let i = this.tracers.length - 1; i >= 0; i--) {
        const t = this.tracers[i];
        t.life -= dt;
        t.mesh.material.opacity = F.clamp(t.life / t.maxLife, 0, 1);
        if (t.life <= 0) {
          this.scene.remove(t.mesh);
          t.mesh.geometry.dispose();
          t.mesh.material.dispose();
          this.tracers.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.vel.y -= F.GRAVITY * 0.65 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 4;
        const s = F.clamp(p.life * 2.5, 0, 1);
        p.mesh.scale.setScalar(s);
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          p.mesh.material.dispose();
          this.particles.splice(i, 1);
        }
      }
    },

    // Ray-vs-AABB fast check (returns distance t or null)
    intersectAABB(origin, dir, box, maxDist) {
      let tmin = 0;
      let tmax = maxDist;

      for (const [o, d, mn, mx] of [
        [origin.x, dir.x, box.minX, box.maxX],
        [origin.y, dir.y, box.minY, box.maxY],
        [origin.z, dir.z, box.minZ, box.maxZ]
      ]) {
        if (Math.abs(d) < 1e-6) {
          if (o < mn || o > mx) return null;
        } else {
          let t1 = (mn - o) / d;
          let t2 = (mx - o) / d;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) return null;
        }
      }
      return tmin > 0 ? tmin : null;
    },

    // Ray-vs-character cylinder/head check
    intersectCharacter(origin, dir, ent, maxDist) {
      const r = F.PLAYER_RADIUS + 0.14;
      const box = {
        minX: ent.x - r, maxX: ent.x + r,
        minY: ent.y, maxY: ent.y + F.PLAYER_HEIGHT + 0.1,
        minZ: ent.z - r, maxZ: ent.z + r
      };
      const t = this.intersectAABB(origin, dir, box, maxDist);
      if (t === null) return null;
      const hitY = origin.y + dir.y * t;
      const isHead = hitY >= ent.y + F.PLAYER_HEIGHT - 0.52;
      return { t, isHead, pos: origin.clone().addScaledVector(dir, t) };
    },

    // Cast a shot from origin along dir; checks characters, builds, static map colliders, and terrain
    castShot(origin, dir, maxDist, shooter, targets) {
      let bestT = maxDist;
      let hit = { type: 'none', dist: maxDist, pos: origin.clone().addScaledVector(dir, maxDist) };

      // 1. Static map colliders
      for (const c of F.map.colliders) {
        const t = this.intersectAABB(origin, dir, c, bestT);
        if (t !== null && t < bestT) {
          bestT = t;
          hit = { type: 'map', collider: c, dist: t, pos: origin.clone().addScaledVector(dir, t) };
        }
      }

      // 2. Player-built structures (use Three.js raycaster on piece meshes)
      this.raycaster.set(origin, dir);
      this.raycaster.far = bestT;
      if (F.building.pieces.length > 0) {
        const meshes = F.building.pieces.map((p) => p.mesh);
        const hits = this.raycaster.intersectObjects(meshes, true);
        if (hits.length > 0 && hits[0].distance < bestT) {
          const obj = hits[0].object;
          const piece = F.building.pieces.find((p) => p.mesh === obj || p.mesh === obj.parent);
          if (piece) {
            bestT = hits[0].distance;
            hit = { type: 'build', piece, dist: bestT, pos: hits[0].point.clone() };
          }
        }
      }

      // 3. Living characters (skip shooter)
      for (const ent of targets) {
        if (!ent.alive || ent === shooter) continue;
        const ch = this.intersectCharacter(origin, dir, ent, bestT);
        if (ch && ch.t < bestT) {
          bestT = ch.t;
          hit = { type: 'char', target: ent, isHead: ch.isHead, dist: ch.t, pos: ch.pos };
        }
      }

      // 4. Quick stepped terrain intersection check
      const step = 1.6;
      for (let d = step; d < bestT; d += step) {
        const px = origin.x + dir.x * d;
        const py = origin.y + dir.y * d;
        const pz = origin.z + dir.z * d;
        if (py <= F.getTerrainHeight(px, pz)) {
          hit = { type: 'ground', dist: d, pos: new THREE.Vector3(px, F.getTerrainHeight(px, pz), pz) };
          break;
        }
      }

      return hit;
    }
  };
})(window.FORTITE);
