(function (F) {
  F.map = {
    colliders: [],   // Static AABB colliders: {minX,maxX,minY,maxY,minZ,maxZ, hp, maxHp, mesh, destructible, woodYield, type}
    chests: [],      // { x, y, z, opened, mesh, lid, glow, beacon }
    pickups: [],     // { x, y, z, type, amount, mesh, age }
    trees: [],
    rocks: [],
    poiMarkers: [],  // For minimap rendering
    ocean: null,

    init(scene) {
      this.colliders = [];
      this.chests = [];
      this.pickups = [];
      this.trees = [];
      this.rocks = [];
      this.poiMarkers = [];

      this._buildSkyAndLights(scene);
      this._buildTerrain(scene);
      this._buildOcean(scene);
      this._buildCentralFort(scene);
      this._buildCabins(scene);
      this._buildCratesYard(scene);
      this._buildRuins(scene);
      this._buildNature(scene);
      this._buildChests(scene);
    },

    _buildSkyAndLights(scene) {
      scene.background = new THREE.Color(0x5ec8ff);
      scene.fog = new THREE.FogExp2(0x8cd6ff, 0.0048);

      const hemi = new THREE.HemisphereLight(0xdff4ff, 0x4c7c3b, 0.85);
      hemi.position.set(0, 80, 0);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfff5db, 1.15);
      sun.position.set(75, 110, 55);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 260;
      const d = 115;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      scene.add(sun);

      // Stylized fluffy clouds
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
      for (let i = 0; i < 18; i++) {
        const g = new THREE.Group();
        const puffs = F.randInt(3, 5);
        for (let p = 0; p < puffs; p++) {
          const r = F.rand(3.8, 7.5);
          const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), cloudMat);
          m.position.set(p * 4.5 - 8, F.rand(-1, 1.5), F.rand(-2.5, 2.5));
          m.scale.set(1.2, 0.58, 0.9);
          g.add(m);
        }
        const ang = (i / 18) * Math.PI * 2 + F.rand(-0.2, 0.2);
        const dist = F.rand(55, 155);
        g.position.set(Math.cos(ang) * dist, F.rand(42, 62), Math.sin(ang) * dist);
        scene.add(g);
      }
    },

    _buildTerrain(scene) {
      const size = 260;
      const segs = 104;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const color = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = F.getTerrainHeight(x, z);
        pos.setY(i, y);

        if (y < 0.75) {
          color.setHex(0xeed39b); // Warm sandy beach
        } else if (y > 8.5) {
          color.setHex(0x6c9c4c); // Higher ridge grass
        } else {
          // Subtle checkerboard stylized grass tint
          const patch = (Math.sin(x * 0.14) + Math.cos(z * 0.14)) * 0.04;
          color.setRGB(0.32 + patch, 0.67 + patch, 0.26 + patch * 0.4);
        }
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true;
      scene.add(terrain);
    },

    _buildOcean(scene) {
      const geo = new THREE.PlaneGeometry(900, 900);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshLambertMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.88
      });
      const ocean = new THREE.Mesh(geo, mat);
      ocean.position.y = -0.35;
      scene.add(ocean);
      this.ocean = ocean;
    },

    _addBox(scene, x, y, z, w, h, d, color, opts = {}) {
      const mat = new THREE.MeshLambertMaterial({ color });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      const col = {
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        mesh,
        destructible: !!opts.destructible,
        hp: opts.hp || 120,
        maxHp: opts.hp || 120,
        woodYield: opts.woodYield || 0,
        type: opts.type || 'solid'
      };
      this.colliders.push(col);
      return col;
    },

    _buildCentralFort(scene) {
      const baseY = F.getTerrainHeight(0, 0);
      this.poiMarkers.push({ x: 0, z: 0, w: 18, h: 18, color: '#cbd5e1', name: 'FORT' });

      const stone = 0x94a3b8;
      const wood = 0xb4723d;
      const trim = 0x64748b;

      // Raised stone platform
      this._addBox(scene, 0, baseY - 1, 0, 18, 1.35, 18, trim);
      const pY = baseY + 0.35;

      // Corner pillars & partial perimeter walls with doorways on all 4 sides
      const wallH = 3.8;
      const segs = [
        [-6, -8.5, 5.5, 0.8], [6, -8.5, 5.5, 0.8],
        [-6, 8.5, 5.5, 0.8], [6, 8.5, 5.5, 0.8],
        [-8.5, -6, 0.8, 5.5], [-8.5, 6, 0.8, 5.5],
        [8.5, -6, 0.8, 5.5], [8.5, 6, 0.8, 5.5]
      ];
      segs.forEach(([sx, sz, w, d]) => {
        this._addBox(scene, sx, pY, sz, w, wallH, d, stone);
      });

      // Central wooden watchtower
      const towerPosts = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
      towerPosts.forEach(([px, pz]) => {
        this._addBox(scene, px, pY, pz, 0.65, 8.2, 0.65, wood);
      });
      // Elevated platform
      this._addBox(scene, 0, pY + 4.2, 0, 7.2, 0.45, 7.2, wood);
      // Roof
      this._addBox(scene, 0, pY + 8.1, 0, 8.0, 0.5, 8.0, 0x334155);
      // Waist-high parapet cover on tower
      this._addBox(scene, 0, pY + 4.65, -3.3, 6.6, 1.0, 0.35, wood);
      this._addBox(scene, 0, pY + 4.65, 3.3, 6.6, 1.0, 0.35, wood);
    },

    _buildCabins(scene) {
      const spots = [
        { x: -34, z: -26, color: 0xc27b43, roof: 0x991b1b },
        { x: 38, z: 24, color: 0xb97a56, roof: 0x1e40af },
        { x: -46, z: 34, color: 0xa46c3e, roof: 0x065f46 },
        { x: 46, z: -38, color: 0xc7894c, roof: 0x7c2d12 }
      ];

      spots.forEach((s) => {
        const y = F.getTerrainHeight(s.x, s.z);
        this.poiMarkers.push({ x: s.x, z: s.z, w: 9, h: 9, color: '#d97706' });
        // Floor slab
        this._addBox(scene, s.x, y - 0.8, s.z, 9.2, 1.1, 9.2, 0x7c5333);
        const fY = y + 0.3;
        // Back wall, side walls, front doorway
        this._addBox(scene, s.x, fY, s.z - 4.3, 9.0, 3.8, 0.55, s.color);
        this._addBox(scene, s.x - 4.3, fY, s.z, 0.55, 3.8, 9.0, s.color);
        this._addBox(scene, s.x + 4.3, fY, s.z, 0.55, 3.8, 9.0, s.color);
        this._addBox(scene, s.x - 2.9, fY, s.z + 4.3, 3.2, 3.8, 0.55, s.color);
        this._addBox(scene, s.x + 2.9, fY, s.z + 4.3, 3.2, 3.8, 0.55, s.color);
        // Flat stylized roof overhang
        this._addBox(scene, s.x, fY + 3.8, s.z, 10.2, 0.65, 10.2, s.roof);
      });
    },

    _buildCratesYard(scene) {
      const cx = 2, cz = -46;
      const colors = [0xdc2626, 0x2563eb, 0xeab308, 0x16a34a, 0x64748b];
      this.poiMarkers.push({ x: cx, z: cz, w: 18, h: 12, color: '#ef4444' });
      const offsets = [
        [-6, 0, 2.8, 3.0, 7.2, 0],
        [0, -3, 7.2, 3.0, 2.8, 1],
        [6, 2, 2.8, 3.0, 7.2, 2],
        [-2, 5, 6.2, 2.6, 2.8, 3],
        [6, 2, 2.8, 2.8, 7.2, 4, 3.0]
      ];
      offsets.forEach(([ox, oz, w, h, d, ci, addY]) => {
        const x = cx + ox;
        const z = cz + oz;
        const y = F.getTerrainHeight(x, z) + (addY || 0);
        this._addBox(scene, x, y - 0.5, z, w, h + 0.5, d, colors[ci]);
      });
    },

    _buildRuins(scene) {
      const rx = -10, rz = 46;
      this.poiMarkers.push({ x: rx, z: rz, w: 14, h: 10, color: '#94a3b8' });
      const walls = [
        [-5, 0, 6.5, 2.8, 0.9],
        [5, -2, 6.5, 2.2, 0.9],
        [0, 5, 0.9, 3.4, 5.5],
        [-9, 4, 0.9, 2.5, 4.5]
      ];
      walls.forEach(([ox, oz, w, h, d]) => {
        const x = rx + ox;
        const z = rz + oz;
        const y = F.getTerrainHeight(x, z);
        this._addBox(scene, x, y - 0.4, z, w, h + 0.4, d, 0x9ca3af);
      });
    },

    _buildNature(scene) {
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78492a });
      const pineMat1 = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const pineMat2 = new THREE.MeshLambertMaterial({ color: 0x16a34a });
      const rockMat = new THREE.MeshLambertMaterial({ color: 0x64748b });

      // Place stylized trees across the island, avoiding POIs
      let placed = 0;
      let attempts = 0;
      while (placed < 52 && attempts < 300) {
        attempts++;
        const ang = F.rand(0, Math.PI * 2);
        const rad = F.rand(18, F.ISLAND_RADIUS * 0.82);
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        const y = F.getTerrainHeight(x, z);
        if (y < 1.2) continue;
        if (this._nearPOI(x, z, 11)) continue;

        const scale = F.rand(0.85, 1.45);
        const group = new THREE.Group();
        group.position.set(x, y, z);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.48 * scale, 2.8 * scale, 6), trunkMat);
        trunk.position.y = 1.4 * scale;
        trunk.castShadow = true;
        group.add(trunk);

        const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.2 * scale, 3.6 * scale, 7), placed % 2 === 0 ? pineMat1 : pineMat2);
        c1.position.y = 3.8 * scale;
        c1.castShadow = true;
        group.add(c1);

        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.6 * scale, 2.9 * scale, 7), pineMat2);
        c2.position.y = 5.6 * scale;
        c2.castShadow = true;
        group.add(c2);

        scene.add(group);

        const col = {
          minX: x - 0.55 * scale,
          maxX: x + 0.55 * scale,
          minY: y,
          maxY: y + 6.5 * scale,
          minZ: z - 0.55 * scale,
          maxZ: z + 0.55 * scale,
          mesh: group,
          destructible: true,
          hp: 90,
          maxHp: 90,
          woodYield: 25,
          type: 'tree'
        };
        this.colliders.push(col);
        this.trees.push({ x, z, r: 2.2 * scale });
        placed++;
      }

      // Rocks / Boulders for natural cover
      for (let i = 0; i < 22; i++) {
        const ang = F.rand(0, Math.PI * 2);
        const rad = F.rand(18, F.ISLAND_RADIUS * 0.8);
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        const y = F.getTerrainHeight(x, z);
        if (y < 1.0 || this._nearPOI(x, z, 9)) continue;

        const sx = F.rand(1.6, 3.2);
        const sy = F.rand(1.2, 2.4);
        const sz = F.rand(1.6, 3.2);
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockMat);
        mesh.scale.set(sx, sy, sz);
        mesh.position.set(x, y + sy * 0.45, z);
        mesh.rotation.y = F.rand(0, Math.PI);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        this.colliders.push({
          minX: x - sx * 0.78,
          maxX: x + sx * 0.78,
          minY: y,
          maxY: y + sy * 1.1,
          minZ: z - sz * 0.78,
          maxZ: z + sz * 0.78,
          mesh,
          destructible: true,
          hp: 160,
          maxHp: 160,
          woodYield: 20,
          type: 'rock'
        });
      }
    },

    _nearPOI(x, z, pad) {
      for (const p of this.poiMarkers) {
        if (Math.abs(x - p.x) < p.w * 0.65 + pad && Math.abs(z - p.z) < p.h * 0.65 + pad) {
          return true;
        }
      }
      return false;
    },

    _buildChests(scene) {
      const chestSpots = [
        [0, 0, 0.35], // Central fort ground
        [-34, -26, 0.3], [38, 24, 0.3], [-46, 34, 0.3], [46, -38, 0.3], // Inside cabins
        [2, -46, 0], [-10, 46, 0], // Crate yard & ruins
        [22, -16, 0], [-22, 18, 0], [56, 0, 0], [-56, -4, 0],
        [26, 52, 0], [-28, -54, 0], [60, -45, 0], [-60, 48, 0],
        [14, -64, 0], [-18, 66, 0], [64, 30, 0]
      ];

      chestSpots.forEach(([x, z, yOff]) => {
        const y = F.getTerrainHeight(x, z) + yOff;
        const group = new THREE.Group();
        group.position.set(x, y, z);

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.72, 0.9),
          new THREE.MeshLambertMaterial({ color: 0x92400e })
        );
        body.position.y = 0.36;
        body.castShadow = true;
        group.add(body);

        // Gold trim bands
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, 0.16, 0.95),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        trim.position.y = 0.56;
        group.add(trim);

        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.72, -0.45);
        const lid = new THREE.Mesh(
          new THREE.BoxGeometry(1.32, 0.32, 0.92),
          new THREE.MeshLambertMaterial({ color: 0xd97706 })
        );
        lid.position.set(0, 0.16, 0.45);
        lid.castShadow = true;
        lidPivot.add(lid);
        group.add(lidPivot);

        // Golden glow beacon
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.24 })
        );
        glow.position.y = 0.75;
        group.add(glow);

        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.45, 7, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        beacon.position.y = 3.6;
        group.add(beacon);

        scene.add(group);
        this.chests.push({ x, y, z, opened: false, mesh: group, lid: lidPivot, glow, beacon });
      });
    },

    resetChests() {
      this.chests.forEach((c) => {
        c.opened = false;
        c.lid.rotation.x = 0;
        c.glow.visible = true;
        c.beacon.visible = true;
      });
    },

    update(dt, time) {
      if (this.ocean) {
        this.ocean.position.y = -0.35 + Math.sin(time * 1.4) * 0.12;
      }
      for (const c of this.chests) {
        if (!c.opened) {
          c.glow.scale.setScalar(1 + Math.sin(time * 4 + c.x) * 0.14);
          c.beacon.rotation.y += dt * 1.2;
        }
      }
    },

    findNearbyChest(x, y, z, maxDist = 3.6) {
      let best = null;
      let bestD = maxDist;
      for (const c of this.chests) {
        if (c.opened) continue;
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < bestD && Math.abs(c.y - y) < 3.5) {
          bestD = d;
          best = c;
        }
      }
      return best;
    },

    openChest(chest) {
      if (!chest || chest.opened) return null;
      chest.opened = true;
      chest.lid.rotation.x = -1.6;
      chest.glow.visible = false;
      chest.beacon.visible = false;
      return {
        wood: F.randInt(30, 55),
        shields: Math.random() < 0.78 ? 1 : 0,
        medkits: Math.random() < 0.65 ? 1 : 0,
        arAmmo: F.randInt(18, 36),
        sgAmmo: F.randInt(4, 8),
        snAmmo: F.randInt(2, 4)
      };
    },

    removeCollider(col, scene) {
      const idx = this.colliders.indexOf(col);
      if (idx !== -1) this.colliders.splice(idx, 1);
      if (col.mesh && col.mesh.parent) {
        col.mesh.parent.remove(col.mesh);
      } else if (col.mesh) {
        scene.remove(col.mesh);
      }
    }
  };
})(window.FORTITE);
