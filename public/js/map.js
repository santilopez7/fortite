(function (F) {
  function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWorldTextures() {
    // Organic grass / soil micro-detail texture (multiplies vertex colors)
    const grass = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#e8ece3';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const shade = 195 + Math.floor(Math.random() * 55);
        ctx.fillStyle = `rgb(${shade - 6}, ${shade + 4}, ${shade - 12})`;
        ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 5);
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = 'rgba(85, 110, 60, 0.16)';
        ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 6 + Math.random() * 6);
      }
    }, 28, 28);

    // Realistic wood plank grain texture
    const wood = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#c4874d';
      ctx.fillRect(0, 0, s, s);
      const planks = 4;
      const ph = s / planks;
      for (let p = 0; p < planks; p++) {
        const py = p * ph;
        const tint = (p % 2 === 0 ? 8 : -8) + (Math.random() * 12 - 6);
        ctx.fillStyle = `rgb(${182 + tint}, ${124 + tint * 0.7}, ${72 + tint * 0.5})`;
        ctx.fillRect(0, py, s, ph - 2);
        // Grain lines
        for (let g = 0; g < 24; g++) {
          ctx.fillStyle = `rgba(92, 52, 22, ${0.08 + Math.random() * 0.12})`;
          ctx.fillRect(0, py + Math.random() * ph, s, 1.2);
        }
        // Plank seam
        ctx.fillStyle = 'rgba(60, 32, 12, 0.65)';
        ctx.fillRect(0, py + ph - 2, s, 2);
      }
    }, 2, 2);

    // Weathered stone brick texture
    const stone = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 0, s, s);
      const rows = 6;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 32;
        for (let c = -1; c < 5; c++) {
          const bx = c * 64 + offset;
          const by = r * rh;
          const v = 132 + Math.floor(Math.random() * 36);
          ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
          ctx.fillRect(bx + 2, by + 2, 60, rh - 4);
          // Subtle speckle
          for (let k = 0; k < 10; k++) {
            ctx.fillStyle = `rgba(40, 50, 60, ${0.08 + Math.random() * 0.1})`;
            ctx.fillRect(bx + 4 + Math.random() * 52, by + 4 + Math.random() * (rh - 8), 3, 2);
          }
        }
      }
    }, 2, 2);

    // Sparkling ocean ripple texture
    const water = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#0c88c4';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 220; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const w = 18 + Math.random() * 34;
        ctx.fillStyle = `rgba(210, 245, 255, ${0.08 + Math.random() * 0.12})`;
        ctx.fillRect(x, y, w, 2.5);
      }
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = `rgba(4, 60, 105, ${0.14 + Math.random() * 0.12})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 24 + Math.random() * 28, 3);
      }
    }, 22, 22);

    return { grass, wood, stone, water };
  }

  F.map = {
    colliders: [],   // Static AABB colliders: {minX,maxX,minY,maxY,minZ,maxZ, hp, maxHp, mesh, destructible, woodYield, type}
    chests: [],      // { x, y, z, opened, mesh, lid, glow, beacon }
    pickups: [],     // { x, y, z, type, amount, mesh, age }
    trees: [],
    rocks: [],
    poiMarkers: [],  // For minimap rendering
    ocean: null,
    textures: null,

    init(scene) {
      this.colliders = [];
      this.chests = [];
      this.pickups = [];
      this.trees = [];
      this.rocks = [];
      this.poiMarkers = [];
      this.textures = createWorldTextures();
      F.woodTexture = this.textures.wood;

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
      scene.background = new THREE.Color(0x6ec3f5);
      scene.fog = new THREE.FogExp2(0x9fd7f5, 0.0038);

      // Realistic gradient sky dome (deep azure zenith -> soft sunlit horizon)
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 4;
      skyCanvas.height = 256;
      const sctx = skyCanvas.getContext('2d');
      const grad = sctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#1e5ba8');
      grad.addColorStop(0.35, '#4c9ee3');
      grad.addColorStop(0.55, '#a8dcf7');
      grad.addColorStop(0.7, '#e7f4fb');
      grad.addColorStop(1.0, '#8cc4e8');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 4, 256);
      const skyTex = new THREE.CanvasTexture(skyCanvas);
      skyTex.encoding = THREE.sRGBEncoding;
      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(520, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      scene.add(skyDome);

      // Warm glowing sun disc
      const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(12, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
      );
      sunDisc.position.set(160, 155, 110);
      scene.add(sunDisc);

      const hemi = new THREE.HemisphereLight(0xd9efff, 0x3b5c2d, 0.85);
      hemi.position.set(0, 90, 0);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfff1cf, 1.45);
      sun.position.set(110, 145, 75);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 360;
      const d = 175;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0004;
      scene.add(sun);

      // Subtle cool rim fill light from opposite side for realistic 3D depth
      const fill = new THREE.DirectionalLight(0x9bd0ff, 0.35);
      fill.position.set(-70, 50, -60);
      scene.add(fill);

      // Stylized volumetric-feel clouds
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.0,
        transparent: true,
        opacity: 0.88
      });
      for (let i = 0; i < 18; i++) {
        const g = new THREE.Group();
        const puffs = F.randInt(4, 6);
        for (let p = 0; p < puffs; p++) {
          const r = F.rand(4.2, 8.2);
          const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), cloudMat);
          m.position.set(p * 4.5 - 10, F.rand(-1, 1.6), F.rand(-2.8, 2.8));
          m.scale.set(1.3, 0.52, 0.95);
          g.add(m);
        }
        const ang = (i / 18) * Math.PI * 2 + F.rand(-0.2, 0.2);
        const dist = F.rand(65, 175);
        g.position.set(Math.cos(ang) * dist, F.rand(46, 68), Math.sin(ang) * dist);
        scene.add(g);
      }
    },

    _buildTerrain(scene) {
      const size = 400;
      const segs = 120;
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

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: this.textures.grass,
        roughness: 0.94,
        metalness: 0.0
      });
      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true;
      scene.add(terrain);
    },

    _buildOcean(scene) {
      const geo = new THREE.PlaneGeometry(1200, 1200);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        map: this.textures.water,
        roughness: 0.16,
        metalness: 0.22,
        transparent: true,
        opacity: 0.9
      });
      const ocean = new THREE.Mesh(geo, mat);
      ocean.position.y = -0.35;
      ocean.receiveShadow = true;
      scene.add(ocean);
      this.ocean = ocean;
    },

    _addBox(scene, x, y, z, w, h, d, color, opts = {}) {
      const isStone = color === 0x94a3b8 || color === 0x64748b || color === 0x9ca3af;
      const isWood = color === 0xb4723d || color === 0xc27b43 || color === 0xb97a56 || color === 0xa46c3e || color === 0xc7894c || color === 0x7c5333;
      const mat = new THREE.MeshStandardMaterial({
        color: (isStone || isWood) ? 0xffffff : color,
        map: isStone ? this.textures.stone : isWood ? this.textures.wood : null,
        roughness: isStone ? 0.88 : isWood ? 0.82 : 0.6,
        metalness: isStone ? 0.05 : isWood ? 0.02 : 0.18
      });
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
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92, metalness: 0.0 });
      const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88, metalness: 0.0 });
      const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x1b7a42, roughness: 0.86, metalness: 0.0 });
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.stone,
        roughness: 0.9,
        metalness: 0.04
      });

      // Place stylized trees across the bigger island, avoiding POIs
      let placed = 0;
      let attempts = 0;
      while (placed < 84 && attempts < 450) {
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
      for (let i = 0; i < 36; i++) {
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
        if (this.textures && this.textures.water) {
          this.textures.water.offset.x = (time * 0.025) % 1;
          this.textures.water.offset.y = (time * 0.015) % 1;
        }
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
