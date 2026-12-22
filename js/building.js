(function (F) {
  const G = F.GRID_SIZE;
  const H = F.WALL_HEIGHT;

  function makeWoodMaterial(isGhost = false) {
    if (isGhost) {
      return new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });
    }
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: F.woodTexture || null,
      roughness: 0.82,
      metalness: 0.02
    });
  }

  function createPieceMesh(kind, isGhost = false) {
    const group = new THREE.Group();
    const mat = makeWoodMaterial(isGhost);
    const frameMat = isGhost
      ? new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, depthWrite: false })
      : new THREE.MeshLambertMaterial({ color: 0x8a5223 });

    if (kind === 'wall') {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(G, H, 0.28), mat);
      panel.position.y = H / 2;
      if (!isGhost) { panel.castShadow = true; panel.receiveShadow = true; }
      group.add(panel);
      // Cross planks for iconic Fortnite wood wall look
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(G, 0.22, 0.34), frameMat);
      rail1.position.y = H - 0.14;
      group.add(rail1);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(G, 0.22, 0.34), frameMat);
      rail2.position.y = 0.14;
      group.add(rail2);
      const railM = new THREE.Mesh(new THREE.BoxGeometry(G, 0.18, 0.32), frameMat);
      railM.position.y = H * 0.5;
      group.add(railM);
    } else if (kind === 'floor') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(G, 0.28, G), mat);
      slab.position.y = 0.14;
      if (!isGhost) { slab.castShadow = true; slab.receiveShadow = true; }
      group.add(slab);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(G + 0.04, 0.3, 0.25), frameMat);
      trim.position.set(0, 0.14, 0);
      group.add(trim);
    } else if (kind === 'ramp') {
      const len = Math.hypot(G, H);
      const angle = Math.atan2(H, G);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(G, 0.28, len), mat);
      plank.position.set(0, H / 2, 0);
      // Slopes UP toward -Z (forward in local coords)
      plank.rotation.x = angle;
      if (!isGhost) { plank.castShadow = true; plank.receiveShadow = true; }
      group.add(plank);
    }
    return group;
  }

  F.building = {
    pieces: [], // { kind, x, y, z, rotY, hp, maxHp, mesh, owner }
    ghost: null,
    ghostKind: null,
    scene: null,

    init(scene) {
      this.scene = scene;
      this.clear();
    },

    clear() {
      for (const p of this.pieces) {
        if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
      }
      this.pieces = [];
      this.hideGhost();
    },

    hideGhost() {
      if (this.ghost && this.ghost.parent) {
        this.ghost.parent.remove(this.ghost);
      }
      this.ghost = null;
      this.ghostKind = null;
    },

    computePlacement(kind, originX, originY, originZ, yaw) {
      // Snap direction to nearest 90° cardinal angle
      const snappedYaw = Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);
      const fx = -Math.sin(snappedYaw);
      const fz = -Math.cos(snappedYaw);

      const ahead = kind === 'floor' ? G * 0.5 : G * 0.95;
      const px = Math.round((originX + fx * ahead) / G) * G;
      const pz = Math.round((originZ + fz * ahead) / G) * G;
      const terrainY = F.getTerrainHeight(px, pz);
      let py = Math.max(terrainY - 0.15, Math.floor((originY + 0.35) / H) * H);
      // Keep grounded pieces nicely sitting on terrain when close
      if (Math.abs(py - terrainY) < 1.8) py = terrainY - 0.1;

      return { x: px, y: py, z: pz, rotY: snappedYaw };
    },

    updateGhost(kind, player, canAfford) {
      if (!kind) {
        this.hideGhost();
        return;
      }
      if (!this.ghost || this.ghostKind !== kind) {
        this.hideGhost();
        this.ghost = createPieceMesh(kind, true);
        this.ghostKind = kind;
        this.scene.add(this.ghost);
      }
      const pl = this.computePlacement(kind, player.x, player.y, player.z, player.yaw);
      this.ghost.position.set(pl.x, pl.y, pl.z);
      this.ghost.rotation.y = pl.rotY;

      const tint = canAfford ? 0x38bdf8 : 0xef4444;
      this.ghost.traverse((child) => {
        if (child.isMesh && child.material) child.material.color.setHex(tint);
      });
    },

    place(kind, x, y, z, rotY, owner = 'player') {
      // Avoid stacking identical piece at exact same spot
      for (const p of this.pieces) {
        if (p.kind === kind && Math.abs(p.x - x) < 0.8 && Math.abs(p.y - y) < 1.2 && Math.abs(p.z - z) < 0.8) {
          return false;
        }
      }
      const mesh = createPieceMesh(kind, false);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      this.scene.add(mesh);

      const piece = {
        kind,
        x, y, z,
        rotY,
        hp: 150,
        maxHp: 150,
        mesh,
        owner,
        isBuild: true
      };
      this.pieces.push(piece);
      return piece;
    },

    damagePiece(piece, dmg) {
      piece.hp -= dmg;
      // Darken damaged wood for clear feedback
      const ratio = F.clamp(piece.hp / piece.maxHp, 0.25, 1);
      piece.mesh.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material.color.setRGB(0.76 * ratio, 0.51 * ratio, 0.27 * ratio);
        }
      });
      if (piece.hp <= 0) {
        if (piece.mesh.parent) piece.mesh.parent.remove(piece.mesh);
        const idx = this.pieces.indexOf(piece);
        if (idx !== -1) this.pieces.splice(idx, 1);
        return true; // destroyed
      }
      return false;
    },

    // Returns ground support height from floors & walkable ramps under (x, z)
    getSupportY(x, currentY, z) {
      let bestY = -Infinity;
      for (const p of this.pieces) {
        const dx = x - p.x;
        const dz = z - p.z;
        // Rotate into piece's local coordinates
        const c = Math.cos(-p.rotY);
        const s = Math.sin(-p.rotY);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;

        if (Math.abs(lx) > G * 0.55 || Math.abs(lz) > G * 0.55) continue;

        if (p.kind === 'floor') {
          const top = p.y + 0.28;
          if (top <= currentY + 0.9 && top > bestY) bestY = top;
        } else if (p.kind === 'ramp') {
          // Local -Z is high end (p.y + H), +Z is low end (p.y)
          const t = F.clamp((G / 2 - lz) / G, 0, 1);
          const rampY = p.y + t * H + 0.14;
          if (rampY <= currentY + 1.35 && rampY > bestY) bestY = rampY;
        }
      }
      return bestY;
    },

    // Push actor horizontally out of solid built walls
    resolveWallCollision(entity, radius) {
      for (const p of this.pieces) {
        if (p.kind !== 'wall') continue;
        if (entity.y >= p.y + H - 0.15 || entity.y + F.PLAYER_HEIGHT <= p.y + 0.15) continue;

        const dx = entity.x - p.x;
        const dz = entity.z - p.z;
        const c = Math.cos(-p.rotY);
        const s = Math.sin(-p.rotY);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;

        const halfW = G * 0.5 + radius;
        const halfT = 0.22 + radius;
        if (Math.abs(lx) < halfW && Math.abs(lz) < halfT) {
          const pushZ = lz >= 0 ? halfT - lz : -halfT - lz;
          // Transform push back to world space
          const cw = Math.cos(p.rotY);
          const sw = Math.sin(p.rotY);
          entity.x += pushZ * sw;
          entity.z += pushZ * cw;
        }
      }
    }
  };
})(window.FORTITE);
