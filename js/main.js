(function (F) {
  let scene, camera, renderer;
  let mode = 'title'; // 'title' | 'playing' | 'paused' | 'ended'
  let clock = new THREE.Clock();
  let matchTime = 0;
  let totalActors = 12;
  let botCount = 11;

  let player = null;
  let bots = [];
  let remotePlayers = new Map(); // id -> remote actor
  let roomRoster = new Map();    // id -> { id, name, skin, ready }
  let allActors = [];
  let netSendTimer = 0;

  const keys = {};
  let mouseDown = false;
  let rightDown = false;
  let buildKind = null; // null | 'wall' | 'ramp' | 'floor'
  let action = null; // { kind: 'reload'|'shield'|'med', time, duration, slot }
  let cameraOrbit = 0;
  let bloomTimer = 0;
  let shootAnimTimer = 0;

  // Lobby state (dedicated blue Fortnite-style studio scene!)
  let lobbyScene = null;
  let selectedSkin = F.SKINS[0];
  let selectedHat = F.HATS[0];
  let selectedUmbrella = F.UMBRELLAS[0];
  let activeLobbyTab = 'play';
  let lobbyUmbrellaMesh = null;
  let lobbyGroup = null;
  let lobbyChar = null;
  let lobbyOthers = new Map(); // id -> { group, charMesh, skin, name, tagEl }
  let lobbySpinYaw = 0.2;
  let lobbyDragging = false;
  let lobbyLastX = 0;
  let isReady = false;
  let readyCountdown = 0;
  let lastCountdownInt = 4;
  let victoryDancing = false;
  let confettiTimer = 0;

  // Spectator state (for online multiplayer after elimination)
  let specTarget = null;
  let specPlacement = 1;
  let specIndex = 0;

  // Battle Bus + Glider state
  let busGroup = null;
  let busPhase = 'none'; // 'none' | 'bus' | 'glide'
  let busT = 0;
  let busStart = { x: -135, z: -55 };
  let busEnd = { x: 135, z: 55 };
  let gliderMesh = null;

  // Driveable cars, launch pads & spinning knockouts
  let cars = [];
  let activeCar = null;
  let launchPads = [];
  let knockouts = []; // { mesh, vx, vy, vz, life }
  let padCooldown = 0;

  // Emotes, Teams, Pickaxe & Touch state
  let activeEmote = null; // null | 'dance' | 'floss' | 'wave' | 'spin'
  let emoteMenuOpen = false;
  let selectedTeam = 'solo';
  let teamTags = new Map(); // id -> DOM element
  let pickSwingTimer = 0;
  let touchMove = { x: 0, z: 0 };
  let firstPerson = false;

  // Shrinking Storm Circle state (scaled for bigger island!)
  const STORM_PHASES = [
    { wait: 22, shrink: 28, radius: 92, dps: 2 },
    { wait: 18, shrink: 24, radius: 50, dps: 4 },
    { wait: 15, shrink: 20, radius: 18, dps: 7 },
    { wait: 10, shrink: 16, radius: 0,  dps: 11 }
  ];
  let stormWall = null;
  let stormTickTimer = 0;
  F.storm = null;

  function initThree() {
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputEncoding = THREE.sRGBEncoding;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.2, 500);

    F.map.init(scene);
    F.building.init(scene);
    F.effects.init(scene);
    F.ui.init();

    initLobbyStage();
    buildSkinPicker();
    buildHatPicker();
    buildUmbrellaPicker();
    initLobbyTabs();
    initUsernameInput();
    initTeamSelect();
    initCameraToggle();
    initOnlineLobby();
    initStormWall();
    initBattleBus();
    initCars();
    initLaunchPads();
    initEmoteMenu();
    initTouchControls();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function initLobbyStage() {
    // Dedicated separate blue Fortnite-style Lobby Scene
    lobbyScene = new THREE.Scene();

    // Smooth iconic blue radial-style gradient backdrop
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = 4;
    bgCanvas.height = 256;
    const ctx = bgCanvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#0a2558');
    g.addColorStop(0.45, '#1554a6');
    g.addColorStop(0.75, '#1e81d6');
    g.addColorStop(1.0, '#0c3069');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const bgTex = new THREE.CanvasTexture(bgCanvas);
    bgTex.encoding = THREE.sRGBEncoding;
    lobbyScene.background = bgTex;

    // Bright studio lighting so every skin pops clearly
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a8a, 1.0);
    lobbyScene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(6, 10, 8);
    lobbyScene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rim.position.set(-7, 5, -6);
    lobbyScene.add(rim);

    // Wide sleek blue studio floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x103670, roughness: 0.55, metalness: 0.2 })
    );
    floor.position.y = -0.2;
    lobbyScene.add(floor);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.08, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.02;
    lobbyScene.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.04, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.02;
    lobbyScene.add(innerRing);

    // Center player pedestal
    lobbyGroup = new THREE.Group();
    lobbyGroup.position.set(0, 0, 0);
    lobbyGroup.add(createLobbyPedestal(1.35, 0x38bdf8));
    lobbyScene.add(lobbyGroup);
    rebuildLobbyCharacter();
  }

  function createLobbyPedestal(radius, ringColor) {
    const pg = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.15, 0.26, 28),
      new THREE.MeshStandardMaterial({ color: 0x0f2547, roughness: 0.45, metalness: 0.35 })
    );
    base.position.y = 0.13;
    pg.add(base);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, 0.05, 8, 32),
      new THREE.MeshBasicMaterial({ color: ringColor })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.27;
    pg.add(ring);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.92, 28),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.24 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.27;
    pg.add(disc);
    return pg;
  }

  function rebuildLobbyCharacter() {
    if (!lobbyGroup) return;
    if (lobbyChar && lobbyChar.root.parent) {
      lobbyGroup.remove(lobbyChar.root);
    }
    lobbyChar = F.createCharacterMesh({
      model: selectedSkin.model,
      hat: selectedHat.id,
      body: selectedSkin.body,
      pants: selectedSkin.pants,
      accent: selectedSkin.accent
    });
    lobbyChar.root.position.set(0, 0.26, 0);
    lobbyChar.root.rotation.y = lobbySpinYaw;
    lobbyChar.setWeapon('ar');
    lobbyGroup.add(lobbyChar.root);
    rebuildLobbyUmbrella();
  }

  function rebuildLobbyUmbrella() {
    if (!lobbyGroup) return;
    if (lobbyUmbrellaMesh && lobbyUmbrellaMesh.parent) {
      lobbyGroup.remove(lobbyUmbrellaMesh);
    }
    lobbyUmbrellaMesh = createParachuteMesh(selectedUmbrella.colorA, selectedUmbrella.colorB);
    lobbyUmbrellaMesh.scale.setScalar(0.68);
    lobbyUmbrellaMesh.position.set(0, 1.05, 0);
    lobbyUmbrellaMesh.visible = (activeLobbyTab === 'umbrellas');
    lobbyGroup.add(lobbyUmbrellaMesh);
  }

  function rebuildPlayerGlider() {
    if (gliderMesh && gliderMesh.parent) scene.remove(gliderMesh);
    gliderMesh = createParachuteMesh(selectedUmbrella.colorA, selectedUmbrella.colorB);
    gliderMesh.visible = false;
    scene.add(gliderMesh);
  }

  function buildUmbrellaPicker() {
    const grid = document.getElementById('umbrella-grid');
    const nameEl = document.getElementById('selected-umbrella-name');
    if (!grid) return;
    grid.innerHTML = '';

    F.UMBRELLAS.forEach((umb) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-card' + (umb.id === selectedUmbrella.id ? ' selected' : '');
      btn.innerHTML = `<span class="skin-swatch" style="background:linear-gradient(135deg,${umb.colorA} 50%,${umb.colorB} 50%);display:inline-flex;align-items:center;justify-content:center;font-size:13px">${umb.icon || ''}</span><span>${umb.name}</span>`;
      btn.addEventListener('click', () => {
        selectedUmbrella = umb;
        if (nameEl) nameEl.textContent = umb.name;
        grid.querySelectorAll('.skin-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        rebuildLobbyUmbrella();
        rebuildPlayerGlider();
        F.audio.unlock();
        F.audio.hit(false, true);
      });
      grid.appendChild(btn);
    });
    if (nameEl) nameEl.textContent = selectedUmbrella.name;
  }

  function buildHatPicker() {
    const grid = document.getElementById('hat-grid');
    const nameEl = document.getElementById('selected-hat-name');
    if (!grid) return;
    grid.innerHTML = '';
    F.HATS.forEach((hat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-card' + (hat.id === selectedHat.id ? ' selected' : '');
      btn.innerHTML = `<span class="skin-swatch" style="background:${hat.swatch};display:inline-flex;align-items:center;justify-content:center;font-size:13px">${hat.icon}</span><span>${hat.name}</span>`;
      btn.addEventListener('click', () => {
        selectedHat = hat;
        if (nameEl) nameEl.textContent = hat.name;
        grid.querySelectorAll('.skin-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        rebuildLobbyCharacter();
        F.audio.unlock();
        F.audio.hit(false, true);
      });
      grid.appendChild(btn);
    });
    if (nameEl) nameEl.textContent = selectedHat.name;
  }

  function initLobbyTabs() {
    const tabs = document.querySelectorAll('.lobby-tab');
    const playPanel = document.getElementById('tab-panel-play');
    const skinsPanel = document.getElementById('tab-panel-skins');
    const hatsPanel = document.getElementById('tab-panel-hats');
    const umbPanel = document.getElementById('tab-panel-umbrellas');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeLobbyTab = tab.dataset.tab || 'play';
        tabs.forEach((t) => t.classList.toggle('active', t === tab));
        if (playPanel) playPanel.classList.toggle('hidden', activeLobbyTab !== 'play');
        if (skinsPanel) skinsPanel.classList.toggle('hidden', activeLobbyTab !== 'skins');
        if (hatsPanel) hatsPanel.classList.toggle('hidden', activeLobbyTab !== 'hats');
        if (umbPanel) umbPanel.classList.toggle('hidden', activeLobbyTab !== 'umbrellas');
        if (lobbyUmbrellaMesh) lobbyUmbrellaMesh.visible = (activeLobbyTab === 'umbrellas');
        F.audio.unlock();
        F.audio.hit(false, false);
      });
    });
  }

  function syncLobbySquad() {
    if (!lobbyScene) return;
    const myId = F.net && F.net.myId;
    const others = (F.net && F.net.connected)
      ? Array.from(roomRoster.values()).filter((p) => p.id !== myId)
      : [];

    const activeIds = new Set(others.map((o) => o.id));
    for (const [id, entry] of lobbyOthers.entries()) {
      if (!activeIds.has(id)) {
        if (entry.group.parent) lobbyScene.remove(entry.group);
        if (entry.tagEl) entry.tagEl.remove();
        lobbyOthers.delete(id);
      }
    }

    // Fan other players nicely on left/right pedestals next to you!
    const slots = [
      { x: -2.05, z: -0.75, yaw: 0.28 },
      { x: 2.05, z: -0.75, yaw: -0.28 },
      { x: -3.85, z: -1.65, yaw: 0.4 },
      { x: 3.85, z: -1.65, yaw: -0.4 },
      { x: -5.4, z: -2.6, yaw: 0.48 },
      { x: 5.4, z: -2.6, yaw: -0.48 }
    ];

    const container = document.getElementById('damage-numbers');
    others.slice(0, slots.length).forEach((meta, idx) => {
      const slot = slots[idx];
      let entry = lobbyOthers.get(meta.id);
      const sk = findSkin(meta.skin);
      if (!entry || entry.skin !== sk.id) {
        if (entry) {
          if (entry.group.parent) lobbyScene.remove(entry.group);
          if (entry.tagEl) entry.tagEl.remove();
        }
        const g = new THREE.Group();
        g.add(createLobbyPedestal(1.12, 0x60a5fa));
        const cm = F.createCharacterMesh({
          model: sk.model,
          body: sk.body,
          pants: sk.pants,
          accent: sk.accent
        });
        cm.root.position.set(0, 0.26, 0);
        cm.root.rotation.y = slot.yaw;
        cm.setWeapon('ar');
        g.add(cm.root);
        lobbyScene.add(g);

        const tagEl = document.createElement('div');
        tagEl.className = 'team-tag blue';
        tagEl.textContent = `${sk.icon || ''} ${meta.name}`;
        if (container) container.appendChild(tagEl);

        entry = { group: g, charMesh: cm, skin: sk.id, name: meta.name, tagEl };
        lobbyOthers.set(meta.id, entry);
      } else {
        entry.name = meta.name;
        entry.tagEl.textContent = `${sk.icon || ''} ${meta.name}`;
      }
      entry.group.position.set(slot.x, 0, slot.z);
    });
  }

  function clearLobbyTags() {
    for (const entry of lobbyOthers.values()) {
      if (entry.tagEl) entry.tagEl.style.display = 'none';
    }
  }

  function buildSkinPicker() {
    const grid = document.getElementById('skin-grid');
    const nameEl = document.getElementById('selected-skin-name');
    if (!grid) return;
    grid.innerHTML = '';

    F.SKINS.forEach((skin) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-card' + (skin.id === selectedSkin.id ? ' selected' : '');
      btn.innerHTML = `<span class="skin-swatch" style="background:${skin.swatch};display:inline-flex;align-items:center;justify-content:center;font-size:13px">${skin.icon || ''}</span><span>${skin.name}</span>`;
      btn.addEventListener('click', () => {
        selectedSkin = skin;
        nameEl.textContent = skin.name;
        grid.querySelectorAll('.skin-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        rebuildLobbyCharacter();
        F.audio.unlock();
        F.audio.hit(false, true);
        if (F.net && F.net.connected) {
          F.net.send({ type: 'meta', skin: selectedSkin.id });
        }
      });
      grid.appendChild(btn);
    });
    nameEl.textContent = selectedSkin.name;
  }

  function initStormWall() {
    const geo = new THREE.CylinderGeometry(1, 1, 90, 48, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9333ea,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    stormWall = new THREE.Mesh(geo, mat);
    stormWall.visible = false;
    scene.add(stormWall);
  }

  function resetStorm(customX, customZ) {
    const cx = typeof customX === 'number' ? customX : F.rand(-38, 38);
    const cz = typeof customZ === 'number' ? customZ : F.rand(-38, 38);
    F.storm = {
      x: 0, z: 0, radius: 150,
      startX: 0, startZ: 0, startRadius: 150,
      targetX: cx, targetZ: cz, targetRadius: STORM_PHASES[0].radius,
      phase: 0,
      shrinking: false,
      timer: STORM_PHASES[0].wait,
      dps: STORM_PHASES[0].dps
    };
    stormTickTimer = 0;
    if (stormWall) {
      stormWall.visible = true;
      stormWall.position.set(0, 32, 0);
      stormWall.scale.set(150, 1, 150);
    }
  }

  function updateStorm(dt) {
    if (!F.storm || mode !== 'playing') return;
    const s = F.storm;
    const ph = STORM_PHASES[Math.min(s.phase, STORM_PHASES.length - 1)];

    s.timer -= dt;
    if (s.shrinking) {
      const t = F.clamp(1 - s.timer / ph.shrink, 0, 1);
      s.x = F.lerp(s.startX, s.targetX, t);
      s.z = F.lerp(s.startZ, s.targetZ, t);
      s.radius = F.lerp(s.startRadius, s.targetRadius, t);

      if (s.timer <= 0) {
        s.shrinking = false;
        if (s.phase < STORM_PHASES.length - 1) {
          s.phase++;
          const next = STORM_PHASES[s.phase];
          s.startX = s.x;
          s.startZ = s.z;
          s.startRadius = s.radius;
          const shift = Math.max(0, s.radius - next.radius) * 0.45;
          const ang = F.rand(0, Math.PI * 2);
          s.targetX = s.x + Math.cos(ang) * shift;
          s.targetZ = s.z + Math.sin(ang) * shift;
          s.targetRadius = next.radius;
          s.timer = next.wait;
          s.dps = next.dps;
          F.ui.showBanner(`SAFE ZONE ${s.phase + 1} MARKED`, 1.8);
        } else {
          s.timer = 999;
        }
      }
    } else if (s.timer <= 0) {
      s.shrinking = true;
      s.startX = s.x;
      s.startZ = s.z;
      s.startRadius = s.radius;
      s.timer = ph.shrink;
      F.ui.showBanner('STORM IS CLOSING!', 2.2);
    }

    if (stormWall) {
      stormWall.visible = s.radius > 0.4;
      stormWall.position.set(s.x, 32, s.z);
      stormWall.scale.set(Math.max(0.1, s.radius), 1, Math.max(0.1, s.radius));
    }

    const playerDist = Math.hypot(player.x - s.x, player.z - s.z);
    F.ui.setStormUI(s.timer, s.shrinking, playerDist > s.radius);

    // Neon Night / Disco Storm atmosphere! Darkens into glowing midnight purple while storm closes
    const targetFog = s.shrinking ? 0x26114d : 0x9fd7f5;
    if (scene.fog) scene.fog.color.lerp(new THREE.Color(targetFog), Math.min(1, dt * 1.4));
    if (scene.background && scene.background.isColor) {
      scene.background.lerp(new THREE.Color(targetFog), Math.min(1, dt * 1.4));
    }

    // Apply periodic storm damage every 1 second (bypasses shield, just like Fortnite!)
    stormTickTimer += dt;
    if (stormTickTimer >= 1.0) {
      stormTickTimer = 0;
      for (const actor of allActors) {
        if (!actor.alive) continue;
        const d = Math.hypot(actor.x - s.x, actor.z - s.z);
        if (d > s.radius) {
          applyStormDamage(actor, s.dps);
        }
      }
    }
  }

  function applyStormDamage(target, dmg) {
    if (!target.alive) return;
    target.hp -= dmg;
    if (target.isPlayer) {
      F.audio.hurt();
      F.ui.flashDamageVignette(0.45);
    }
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      if (target.drivingCar) {
        target.drivingCar.driver = null;
        target.drivingCar.speed = 0;
        target.drivingCar = null;
      }
      if (target.charMesh.root.parent) scene.remove(target.charMesh.root);
      F.ui.addKillFeed('The Storm', target.name, 'Storm', target.isPlayer);
      checkMatchEnd();
    }
  }

  function setReadyState(ready) {
    isReady = ready;
    const btn = document.getElementById('play-btn');
    const status = document.getElementById('ready-status');
    const cdWrap = document.getElementById('lobby-countdown');
    if (ready) {
      readyCountdown = 3.0;
      lastCountdownInt = 4;
      btn.textContent = 'CANCEL';
      btn.classList.add('is-ready');
      status.textContent = 'READY!';
      status.classList.add('is-ready');
      cdWrap.classList.remove('hidden');
      F.audio.unlock();
      F.audio.hit(true, false);
    } else {
      readyCountdown = 0;
      btn.textContent = 'READY UP';
      btn.classList.remove('is-ready');
      status.textContent = 'NOT READY';
      status.classList.remove('is-ready');
      cdWrap.classList.add('hidden');
    }
  }

  function enterLobby() {
    if (document.pointerLockElement) document.exitPointerLock();
    mode = 'title';
    mouseDown = false;
    rightDown = false;
    buildKind = null;
    action = null;
    F.building.hideGhost();
    F.ui.setCrosshair(false, false, false);
    if (player && player.charMesh.root.parent) scene.remove(player.charMesh.root);
    for (const b of bots) {
      if (b.charMesh.root.parent) scene.remove(b.charMesh.root);
    }
    bots = [];
    if (lobbyGroup) lobbyGroup.visible = true;
    syncLobbySquad();
    F.audio.updateEngine(false);
    if (stormWall) stormWall.visible = false;
    if (busGroup) busGroup.visible = false;
    if (gliderMesh) gliderMesh.visible = false;
    busPhase = 'none';
    activeEmote = null;
    emoteMenuOpen = false;
    document.getElementById('bus-prompt').classList.add('hidden');
    document.getElementById('emote-menu').classList.add('hidden');
    specTarget = null;
    document.getElementById('spectator-bar').classList.add('hidden');
    F.ui.setStormUI(20, false, false);
    rebuildLobbyCharacter();
    setReadyState(false);
    F.ui.showScreen('title');
  }

  let playerName = 'YOU';

  function initUsernameInput() {
    const input = document.getElementById('username-input');
    if (!input) return;
    try {
      const saved = localStorage.getItem('fortite_username');
      if (saved) {
        input.value = saved;
        playerName = saved;
      }
    } catch (_) {}
    input.addEventListener('input', () => {
      const val = input.value.trim().slice(0, 16);
      playerName = val || 'YOU';
      try { localStorage.setItem('fortite_username', val); } catch (_) {}
      if (F.net && F.net.connected) {
        F.net.send({ type: 'meta', name: playerName });
      }
    });
  }

  function initTeamSelect() {
    const sel = document.getElementById('team-select');
    if (!sel) return;
    sel.addEventListener('change', () => {
      selectedTeam = sel.value || 'solo';
      if (F.net && F.net.connected) {
        F.net.send({ type: 'meta', team: selectedTeam });
      }
    });
  }

  function setFirstPerson(enabled) {
    firstPerson = !!enabled;
    const lbl = document.getElementById('fpv-label');
    const btn = document.getElementById('fpv-btn');
    const sel = document.getElementById('camera-select');
    if (lbl) lbl.textContent = firstPerson ? '1P' : '3P';
    if (btn) btn.classList.toggle('active-1p', firstPerson);
    if (sel) sel.value = firstPerson ? '1p' : '3p';
  }

  function initCameraToggle() {
    const sel = document.getElementById('camera-select');
    if (sel) {
      sel.addEventListener('change', () => setFirstPerson(sel.value === '1p'));
    }
    const btn = document.getElementById('fpv-btn');
    if (btn) {
      const toggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setFirstPerson(!firstPerson);
      };
      btn.addEventListener('click', toggle);
      btn.addEventListener('touchstart', toggle, { passive: false });
    }
  }

  function initBattleBus() {
    busGroup = new THREE.Group();
    const busBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.35 });
    const busGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, metalness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 7.6), busBlue);
    body.castShadow = true;
    busGroup.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.45, 7.7), busGold);
    stripe.position.y = -0.3;
    busGroup.add(stripe);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.9, 6.2), glass);
    win.position.y = 0.55;
    busGroup.add(win);
    // Giant smiling Santa Claus hot-air balloon on top of the Battle Bus!
    const santaSkin = new THREE.MeshStandardMaterial({ color: 0xf1c2a0, roughness: 0.65 });
    const santaRed = new THREE.MeshStandardMaterial({ color: 0xcc1818, roughness: 0.55 });
    const whiteFur = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const santaHead = new THREE.Mesh(new THREE.SphereGeometry(2.85, 20, 16), santaSkin);
    santaHead.position.y = 5.65;
    busGroup.add(santaHead);

    // Big fluffy white beard & mustache
    const beard = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), whiteFur);
    beard.scale.set(1.02, 0.92, 0.85);
    beard.position.set(0, 4.15, 0.95);
    busGroup.add(beard);

    const stache = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 0.9), whiteFur);
    stache.position.set(0, 5.15, 2.55);
    busGroup.add(stache);

    // Cute rosy nose & twinkling eyes
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.5 }));
    nose.position.set(0, 5.7, 2.75);
    busGroup.add(nose);

    [-0.95, 0.95].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), darkMat);
      eye.position.set(ex, 6.25, 2.52);
      busGroup.add(eye);
    });

    // Big red Santa hat with white fur brim & pom-pom!
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.62, 10, 24), whiteFur);
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.set(0, 7.15, 0);
    busGroup.add(hatBrim);

    const santaHatGroup = new THREE.Group();
    santaHatGroup.position.set(0, 7.25, 0);
    santaHatGroup.rotation.x = -0.25;
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 18), santaRed);
    hatCone.position.set(0, 1.9, 0);
    santaHatGroup.add(hatCone);
    const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), whiteFur);
    hatPom.position.set(0, 4.05, 0);
    santaHatGroup.add(hatPom);
    busGroup.add(santaHatGroup);

    const cordL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 6), busGold);
    cordL.position.set(-1.1, 2.7, 0);
    busGroup.add(cordL);
    const cordR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 6), busGold);
    cordR.position.set(1.1, 2.7, 0);
    busGroup.add(cordR);
    busGroup.visible = false;
    scene.add(busGroup);

    // Real curved striped parachute canopy with suspension cords for the player!
    gliderMesh = createParachuteMesh(selectedUmbrella.colorA, selectedUmbrella.colorB);
    gliderMesh.visible = false;
    scene.add(gliderMesh);
  }

  function createParachuteMesh(colorA = '#0ea5e9', colorB = '#f8fafc') {
    const pg = new THREE.Group();

    // Alternating bold striped parachute dome texture
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const stripes = 8;
    const sw = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, c.height);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;

    const canopyGeo = new THREE.SphereGeometry(1.85, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const canopyMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.y = 2.65;
    canopy.scale.set(1.05, 0.78, 1.05);
    canopy.castShadow = true;
    pg.add(canopy);

    // 8 taut suspension cords angling cleanly from canopy rim down to character harness
    const cordMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
    const numCords = 8;
    for (let i = 0; i < numCords; i++) {
      const ang = (i / numCords) * Math.PI * 2;
      const topPt = new THREE.Vector3(
        Math.cos(ang) * 1.88,
        2.56,
        Math.sin(ang) * 1.88
      );
      const botPt = new THREE.Vector3(
        Math.cos(ang) * 0.28,
        1.32,
        Math.sin(ang) * 0.14
      );
      const lineGeo = new THREE.BufferGeometry().setFromPoints([topPt, botPt]);
      pg.add(new THREE.Line(lineGeo, cordMat));
    }

    return pg;
  }

  function createCarMesh(color) {
    const cg = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.45 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.75 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.7 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 4.4), paint);
    chassis.position.y = 0.78;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    cg.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 2.15), paint);
    cabin.position.set(0, 1.48, 0.18);
    cabin.castShadow = true;
    cg.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 2.2), glass);
    windshield.position.set(0, 1.46, 0.18);
    cg.add(windshield);

    [-0.72, 0.72].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), lightMat);
      hl.position.set(lx, 0.86, -2.21);
      cg.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), tailMat);
      tl.position.set(lx, 0.86, 2.21);
      cg.add(tl);
    });

    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.34, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10);
    rimGeo.rotateZ(Math.PI / 2);
    [[-1.12, -1.35], [1.12, -1.35], [-1.12, 1.35], [1.12, 1.35]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.45, wz);
      wg.add(new THREE.Mesh(wheelGeo, tireMat));
      wg.add(new THREE.Mesh(rimGeo, rimMat));
      cg.add(wg);
      wheels.push(wg);
    });
    return { group: cg, wheels };
  }

  function initCars() {
    for (const c of cars) {
      if (c.mesh && c.mesh.parent) scene.remove(c.mesh);
    }
    cars = [];
    activeCar = null;
    const spots = [
      { x: 14, z: 12, color: 0xdc2626 },
      { x: -26, z: -18, color: 0x2563eb },
      { x: 46, z: -18, color: 0xeab308 },
      { x: -48, z: 24, color: 0x16a34a },
      { x: 24, z: 68, color: 0xf97316 },
      { x: -18, z: -72, color: 0x9333ea },
      { x: 84, z: 42, color: 0x06b6d4 },
      { x: -86, z: -48, color: 0xec4899 }
    ];
    spots.forEach((s) => {
      const built = createCarMesh(s.color);
      const y = F.getTerrainHeight(s.x, s.z);
      built.group.position.set(s.x, y, s.z);
      built.group.rotation.y = F.rand(0, Math.PI * 2);
      scene.add(built.group);
      cars.push({
        x: s.x,
        y,
        z: s.z,
        yaw: built.group.rotation.y,
        speed: 0,
        driver: null,
        mesh: built.group,
        wheels: built.wheels
      });
    });
  }

  function resolveCarCollision(car, isPlayer = false) {
    const r = 1.65;
    let hit = false;

    // Collide with static buildings, ruins, containers, trees & rocks
    for (const c of F.map.colliders) {
      if (car.y > c.maxY - 0.3 || car.y + 1.8 < c.minY) continue;
      if (car.x + r > c.minX && car.x - r < c.maxX &&
          car.z + r > c.minZ && car.z - r < c.maxZ) {
        const overlapL = (car.x + r) - c.minX;
        const overlapR = c.maxX - (car.x - r);
        const overlapF = (car.z + r) - c.minZ;
        const overlapB = c.maxZ - (car.z - r);
        const m = Math.min(overlapL, overlapR, overlapF, overlapB);
        if (m === overlapL) car.x -= overlapL;
        else if (m === overlapR) car.x += overlapR;
        else if (m === overlapF) car.z -= overlapF;
        else car.z += overlapB;
        hit = true;
      }
    }

    // Collide with player-built wooden walls
    const beforeX = car.x, beforeZ = car.z;
    F.building.resolveWallCollision(car, r);
    if (Math.hypot(car.x - beforeX, car.z - beforeZ) > 0.01) hit = true;

    if (hit && Math.abs(car.speed) > 1.5) {
      if (isPlayer) F.audio.crash(Math.abs(car.speed) / 24);
      car.speed = -car.speed * 0.25;
    }
  }
  F.resolveCarCollision = resolveCarCollision;

  function initLaunchPads() {
    for (const p of launchPads) {
      if (p.mesh && p.mesh.parent) scene.remove(p.mesh);
    }
    launchPads = [];
    const spots = [
      [18, -14], [-24, 18], [42, 34], [-42, -32],
      [68, -22], [-68, 22], [10, 62], [-12, -62]
    ];
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    spots.forEach(([x, z]) => {
      const y = F.getTerrainHeight(x, z);
      const pg = new THREE.Group();
      pg.position.set(x, y + 0.08, z);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.24, 20), baseMat);
      pg.add(pad);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.27, 20), glowMat);
      pg.add(disc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.1, 8, 24), rimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.16;
      pg.add(ring);
      scene.add(pg);
      launchPads.push({ x, y, z, mesh: pg, ring });
    });
  }

  function spawnTurboCarNear(x, z, yaw) {
    const built = createCarMesh(0xfacc15);
    const sx = x - Math.sin(yaw) * 6.5;
    const sz = z - Math.cos(yaw) * 6.5;
    const sy = F.getTerrainHeight(sx, sz);
    built.group.position.set(sx, sy, sz);
    built.group.rotation.y = yaw;
    scene.add(built.group);
    cars.push({
      x: sx, y: sy, z: sz, yaw,
      speed: 0, driver: null, isTurbo: true,
      mesh: built.group, wheels: built.wheels
    });
    F.effects.spawnBurst(new THREE.Vector3(sx, sy + 1.4, sz), 0xfacc15, 22, 9);
  }

  function findNearbyCar(x, z, maxDist = 4.6) {
    let best = null, bestD = maxDist;
    for (const c of cars) {
      if (c.driver && c.driver !== player) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  function createBotGlider() {
    const palettes = [
      ['#0ea5e9', '#f8fafc'],
      ['#f59e0b', '#fef3c7'],
      ['#10b981', '#ecfdf5'],
      ['#a855f7', '#faf5ff']
    ];
    const [a, b] = palettes[F.randInt(0, palettes.length - 1)];
    const gg = createParachuteMesh(a, b);
    gg.scale.setScalar(0.9);
    gg.visible = false;
    scene.add(gg);
    return gg;
  }

  function initEmoteMenu() {
    document.querySelectorAll('.emote-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerEmote(btn.dataset.emote);
      });
    });
  }

  function triggerEmote(kind) {
    if (mode !== 'playing' || !player || !player.alive || busPhase !== 'none') return;
    activeEmote = kind;
    emoteMenuOpen = false;
    document.getElementById('emote-menu').classList.add('hidden');
    if (kind === 'dance' || kind === 'floss' || kind === 'wave' || kind === 'spin') {
      F.audio.hit(true, false);
    }
    lockPointer();
  }

  function stopEmote() {
    if (!activeEmote) return;
    activeEmote = null;
    if (player && player.charMesh) {
      player.charMesh.torso.rotation.z = 0;
      player.charMesh.headPivot.rotation.z = 0;
      player.charMesh.leftArm.rotation.z = 0;
      player.charMesh.rightArm.rotation.z = 0;
      player.charMesh.leftLeg.rotation.z = 0;
      player.charMesh.rightLeg.rotation.z = 0;
      if (player.charMesh.gunSlot) player.charMesh.gunSlot.visible = true;
    }
  }

  function initTouchControls() {
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch) return;
    const tc = document.getElementById('touch-controls');
    if (!tc) return;
    tc.classList.remove('hidden');

    const joy = document.getElementById('touch-joy');
    const knob = document.getElementById('touch-knob');
    let joyId = null;
    joy.addEventListener('touchstart', (e) => {
      if (e.changedTouches.length > 0) joyId = e.changedTouches[0].identifier;
    }, { passive: true });
    joy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        const rect = joy.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = F.clamp((t.clientX - cx) / 48, -1, 1);
        const dy = F.clamp((t.clientY - cy) / 48, -1, 1);
        touchMove.x = dx;
        touchMove.z = -dy;
        knob.style.transform = `translate(${dx * 32}px, ${dy * 32}px)`;
      }
    }, { passive: true });
    const resetJoy = () => {
      joyId = null;
      touchMove.x = 0;
      touchMove.z = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };
    joy.addEventListener('touchend', resetJoy);
    joy.addEventListener('touchcancel', resetJoy);

    // Drag right half of screen to look around
    const canvas = document.getElementById('game-canvas');
    let lookId = null, lastLX = 0, lastLY = 0;
    canvas.addEventListener('touchstart', (e) => {
      if (mode !== 'playing') return;
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.4 && lookId === null) {
          lookId = t.identifier;
          lastLX = t.clientX;
          lastLY = t.clientY;
        }
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (mode !== 'playing' || !player) return;
      for (const t of e.changedTouches) {
        if (t.identifier === lookId) {
          player.yaw -= (t.clientX - lastLX) * 0.006;
          player.pitch = F.clamp(player.pitch - (t.clientY - lastLY) * 0.005, -0.95, 0.95);
          lastLX = t.clientX;
          lastLY = t.clientY;
        }
      }
    }, { passive: true });
    canvas.addEventListener('touchend', () => { lookId = null; });

    document.getElementById('t-shoot').addEventListener('touchstart', () => { mouseDown = true; handlePlayerPrimaryAction(); }, { passive: true });
    document.getElementById('t-shoot').addEventListener('touchend', () => { mouseDown = false; }, { passive: true });
    document.getElementById('t-jump').addEventListener('touchstart', () => {
      if (busPhase === 'bus') jumpFromBus();
      else keys['Space'] = true;
    }, { passive: true });
    document.getElementById('t-jump').addEventListener('touchend', () => { keys['Space'] = false; }, { passive: true });
    document.getElementById('t-ads').addEventListener('touchstart', () => { rightDown = !rightDown; }, { passive: true });
    document.getElementById('t-wall').addEventListener('touchstart', () => toggleBuild('wall'), { passive: true });
    document.getElementById('t-ramp').addEventListener('touchstart', () => toggleBuild('ramp'), { passive: true });
    document.getElementById('t-reload').addEventListener('touchstart', () => startReload(), { passive: true });
    document.getElementById('t-emote').addEventListener('touchstart', () => {
      emoteMenuOpen = !emoteMenuOpen;
      document.getElementById('emote-menu').classList.toggle('hidden', !emoteMenuOpen);
    }, { passive: true });
  }

  function jumpFromBus() {
    if (busPhase !== 'bus' || !player) return;
    busPhase = 'glide';
    document.getElementById('bus-prompt').classList.add('hidden');
    player.charMesh.root.visible = true;
    player.vy = -2.0;
    F.audio.jump();
  }

  function updateTeamTags() {
    const container = document.getElementById('damage-numbers');
    if (!container || !player) return;
    for (const [id, tag] of teamTags.entries()) {
      const rp = remotePlayers.get(id);
      if (!rp || !rp.alive || selectedTeam === 'solo' || rp.team !== selectedTeam) {
        tag.remove();
        teamTags.delete(id);
      }
    }
    if (selectedTeam === 'solo') return;
    const w = window.innerWidth, h = window.innerHeight;
    for (const rp of remotePlayers.values()) {
      if (!rp.alive || rp.team !== selectedTeam) continue;
      let tag = teamTags.get(rp.id);
      if (!tag) {
        tag = document.createElement('div');
        tag.className = 'team-tag ' + selectedTeam;
        tag.textContent = `★ ${rp.name}`;
        container.appendChild(tag);
        teamTags.set(rp.id, tag);
      }
      const proj = new THREE.Vector3(rp.x, rp.y + 2.55, rp.z).project(camera);
      if (proj.z > 1) {
        tag.style.display = 'none';
      } else {
        tag.style.display = 'block';
        tag.style.left = ((proj.x * 0.5 + 0.5) * w) + 'px';
        tag.style.top = ((-proj.y * 0.5 + 0.5) * h) + 'px';
      }
    }
  }

  function findSkin(id) {
    return F.SKINS.find((s) => s.id === id) || F.SKINS[0];
  }

  function renderRoster() {
    const el = document.getElementById('online-roster');
    if (!el) return;
    if (!F.net || !F.net.connected || roomRoster.size === 0) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    el.classList.remove('hidden');
    el.innerHTML = '';
    for (const p of roomRoster.values()) {
      const sk = findSkin(p.skin);
      const chip = document.createElement('span');
      chip.className = 'roster-chip';
      chip.textContent = `${sk.icon || ''} ${p.name}${p.id === F.net.myId ? ' (you)' : ''}`;
      el.appendChild(chip);
    }
    syncLobbySquad();
  }

  function spawnRemotePlayer(meta) {
    if (!meta || meta.id === F.net.myId) return;
    removeRemotePlayer(meta.id);
    const sk = findSkin(meta.skin);
    const charMesh = F.createCharacterMesh({
      model: sk.model,
      body: sk.body,
      pants: sk.pants,
      accent: sk.accent
    });
    const y = F.getTerrainHeight(meta.x || 0, meta.z || 12);
    charMesh.root.position.set(meta.x || 0, y, meta.z || 12);
    scene.add(charMesh.root);

    const rp = {
      isRemote: true,
      id: meta.id,
      name: meta.name || 'Player',
      skin: sk.id,
      team: meta.team || 'solo',
      alive: true,
      x: meta.x || 0,
      y,
      z: meta.z || 12,
      tx: meta.x || 0,
      ty: y,
      tz: meta.z || 12,
      yaw: meta.yaw || 0,
      pitch: meta.pitch || 0,
      hp: meta.hp ?? 100,
      shield: meta.shield ?? 50,
      weapon: meta.weapon || 'ar',
      grounded: true,
      charMesh
    };
    remotePlayers.set(meta.id, rp);
    if (mode === 'playing') allActors.push(rp);
  }

  function removeRemotePlayer(id) {
    const rp = remotePlayers.get(id);
    if (rp) {
      if (rp.charMesh && rp.charMesh.root.parent) scene.remove(rp.charMesh.root);
      remotePlayers.delete(id);
      const idx = allActors.indexOf(rp);
      if (idx !== -1) allActors.splice(idx, 1);
    }
  }

  function clearRemotePlayers() {
    for (const id of Array.from(remotePlayers.keys())) removeRemotePlayer(id);
  }

  function initOnlineLobby() {
    const statusEl = document.getElementById('online-status');
    const roomInput = document.getElementById('room-input');
    const joinBtn = document.getElementById('join-room-btn');
    if (!F.net || !joinBtn || !roomInput || !statusEl) return;

    F.net.on('status', (s) => {
      statusEl.textContent = s.text;
      statusEl.classList.toggle('connected', !!s.connected);
    });

    F.net.on('welcome', (msg) => {
      roomRoster.clear();
      (msg.players || []).forEach((p) => roomRoster.set(p.id, p));
      renderRoster();
    });

    F.net.on('player_join', (msg) => {
      if (!msg.player) return;
      roomRoster.set(msg.player.id, msg.player);
      renderRoster();
      if (mode === 'playing') spawnRemotePlayer(msg.player);
    });

    F.net.on('player_meta', (msg) => {
      if (!msg.player) return;
      roomRoster.set(msg.player.id, msg.player);
      renderRoster();
    });

    F.net.on('player_leave', (msg) => {
      roomRoster.delete(msg.id);
      renderRoster();
      removeRemotePlayer(msg.id);
    });

    F.net.on('disconnected', () => {
      roomRoster.clear();
      renderRoster();
      clearRemotePlayers();
    });

    F.net.on('match_start', (msg) => {
      if (Array.isArray(msg.players)) {
        roomRoster.clear();
        msg.players.forEach((p) => roomRoster.set(p.id, p));
        renderRoster();
      }
      startMatch({
        fromNet: true,
        stormX: msg.stormX,
        stormZ: msg.stormZ,
        botCount: msg.botCount
      });
    });

    F.net.on('state', (msg) => {
      const rp = remotePlayers.get(msg.id);
      if (!rp) return;
      rp.tx = Number(msg.x) || 0;
      rp.ty = Number(msg.y) || 0;
      rp.tz = Number(msg.z) || 0;
      rp.yaw = Number(msg.yaw) || 0;
      rp.pitch = Number(msg.pitch) || 0;
      rp.hp = Number(msg.hp) ?? rp.hp;
      rp.shield = Number(msg.shield) ?? rp.shield;
      rp.alive = msg.alive !== false;
      rp.grounded = msg.grounded !== false;
      rp.charMesh.root.visible = rp.alive;
      if (msg.weapon && msg.weapon !== rp.weapon) {
        rp.weapon = msg.weapon;
        rp.charMesh.setWeapon(rp.weapon);
      }
    });

    F.net.on('shoot', (msg) => {
      if (!msg.origin || !msg.end) return;
      const from = new THREE.Vector3(msg.origin[0], msg.origin[1], msg.origin[2]);
      const to = new THREE.Vector3(msg.end[0], msg.end[1], msg.end[2]);
      F.effects.spawnTracer(from, to, msg.color || 0xfef08a, 0.055);
      if (player) {
        const d = F.dist2D(from.x, from.z, player.x, player.z);
        F.audio.shoot(msg.weaponId || 'ar', F.clamp(1 - d / 110, 0, 0.65));
        if (d < 95) F.ui.addGunPing(from.x, from.z);
      }
    });

    F.net.on('hit', (msg) => {
      if (player && msg.targetId === F.net.myId && player.alive) {
        applyDamage(player, Number(msg.dmg) || 15, { name: msg.fromName || 'Enemy', isPlayer: false }, msg.weapon || 'Weapon');
      }
    });

    F.net.on('elim', (msg) => {
      const rp = remotePlayers.get(msg.victimId);
      if (rp) {
        rp.alive = false;
        rp.charMesh.root.visible = false;
        F.effects.spawnBurst(new THREE.Vector3(rp.x, rp.y + 1.0, rp.z), 0xfacc15, 18, 8);
      }
      F.ui.addKillFeed(msg.fromName || 'Enemy', msg.victimName || 'Player', msg.weapon || 'Weapon', false);
      checkMatchEnd();
    });

    F.net.on('build', (msg) => {
      F.building.place(msg.kind, msg.x, msg.y, msg.z, msg.rotY, msg.fromName || 'Enemy');
    });

    F.net.on('chest', (msg) => {
      const c = F.map.chests[msg.index];
      if (c && !c.opened) F.map.openChest(c);
    });

    joinBtn.addEventListener('click', () => {
      F.audio.unlock();
      F.net.connect(roomInput.value, playerName, selectedSkin.id);
    });
  }

  function createPlayer() {
    const sx = 0;
    const sz = 16;
    const sy = F.getTerrainHeight(sx, sz);
    const charMesh = F.createCharacterMesh({
      model: selectedSkin.model,
      hat: selectedHat.id,
      body: selectedSkin.body,
      pants: selectedSkin.pants,
      accent: selectedSkin.accent
    });
    charMesh.root.position.set(sx, sy, sz);
    scene.add(charMesh.root);

    return {
      isPlayer: true,
      name: playerName,
      team: selectedTeam,
      alive: true,
      x: sx,
      y: sy,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0.05,
      grounded: true,
      hp: 100,
      maxHp: 100,
      shield: 50,
      maxShield: 100,
      wood: 120,
      shields: 1,
      medkits: 1,
      slot: 0, // 0=AR, 1=Shotgun, 2=Sniper, 3=Shield, 4=Medkit
      mag: [30, 8, 5],
      fireTimer: 0,
      elims: 0,
      damageDealt: 0,
      buildsPlaced: 0,
      charMesh
    };
  }

  function startMatch(opts = {}) {
    F.audio.unlock();
    const chosenBots = typeof opts.botCount === 'number'
      ? opts.botCount
      : (parseInt(document.getElementById('bot-count-select').value, 10) || 11);

    // If online and we initiated start_match, broadcast to everyone in the room
    if (F.net && F.net.connected && !opts.fromNet) {
      F.net.send({ type: 'start_match', botCount: chosenBots });
      return;
    }

    // Always record match start on /players dashboard (works for Solo AND Online!)
    try {
      fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: playerName || 'Player',
          skin: selectedSkin ? selectedSkin.id : 'soldier',
          room: (F.net && F.net.connected && F.net.room) ? F.net.room : 'SOLO'
        })
      }).catch(() => {});
    } catch (_) {}

    const onlineCount = (F.net && F.net.connected) ? Math.max(1, roomRoster.size) : 1;
    // When online, fill remaining slots with AI bots so matches are always lively
    botCount = (F.net && F.net.connected) ? Math.max(0, chosenBots - (onlineCount - 1)) : chosenBots;
    totalActors = onlineCount + botCount;

    setReadyState(false);
    if (lobbyGroup) lobbyGroup.visible = false;
    clearLobbyTags();
    resetStorm(opts.stormX, opts.stormZ);

    // Clean old characters & reset cars
    if (player && player.charMesh.root.parent) scene.remove(player.charMesh.root);
    for (const b of bots) {
      if (b.charMesh.root.parent) scene.remove(b.charMesh.root);
      if (b.gliderMesh && b.gliderMesh.parent) scene.remove(b.gliderMesh);
    }
    clearRemotePlayers();
    initCars();

    F.building.clear();
    F.map.resetChests();
    F.ui.clearKillFeed();

    player = createPlayer();
    bots = [];
    for (let i = 0; i < botCount; i++) {
      const ang = (i / Math.max(1, botCount)) * Math.PI * 2 + F.rand(-0.2, 0.2);
      const rad = F.rand(36, 95);
      const bot = F.createBot(scene, i, Math.cos(ang) * rad, Math.sin(ang) * rad);
      bot.gliderMesh = createBotGlider();
      bot.charMesh.root.visible = false; // starts on the Battle Bus!
      bots.push(bot);
    }
    allActors = [player, ...bots];

    // Spawn remote online players in the room
    if (F.net && F.net.connected) {
      for (const meta of roomRoster.values()) {
        if (meta.id !== F.net.myId) spawnRemotePlayer(meta);
      }
    }

    buildKind = null;
    action = null;
    matchTime = 0;
    mouseDown = false;
    rightDown = false;
    victoryDancing = false;
    confettiTimer = 0;
    specTarget = null;
    activeEmote = null;
    emoteMenuOpen = false;
    document.getElementById('emote-menu').classList.add('hidden');
    document.getElementById('spectator-bar').classList.add('hidden');
    // Launch on the Battle Bus across the bigger island!
    const ang = F.rand(0, Math.PI * 2);
    busStart = { x: Math.cos(ang) * -135, z: Math.sin(ang) * -135 };
    busEnd = { x: Math.cos(ang) * 135, z: Math.sin(ang) * 135 };
    busT = 0;
    busPhase = 'bus';
    activeCar = null;
    player.inAirDrop = true;
    if (busGroup) busGroup.visible = true;
    if (gliderMesh) gliderMesh.visible = false;
    document.getElementById('bus-prompt').classList.remove('hidden');
    player.charMesh.root.visible = false;
    mode = 'playing';

    F.ui.showScreen('game');
    F.ui.setCrosshair(false, false, false);
    lockPointer();
  }

  function lockPointer() {
    const canvas = document.getElementById('game-canvas');
    if (canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }
  }

  function toggleBuild(kind) {
    if (mode !== 'playing') return;
    action = null;
    buildKind = (buildKind === kind) ? null : kind;
    if (!buildKind) F.building.hideGhost();
  }

  function selectSlot(idx) {
    if (mode !== 'playing' || !player || !player.alive) return;
    stopEmote();
    buildKind = null;
    F.building.hideGhost();
    action = null;
    player.slot = idx;
    if (idx <= 2) {
      player.charMesh.setWeapon(F.WEAPONS[idx].id);
    } else if (idx === 5) {
      player.charMesh.setWeapon('pickaxe');
    }
  }

  function startReload() {
    if (!player || player.slot > 2 || action || buildKind) return;
    const w = F.WEAPONS[player.slot];
    if (player.mag[player.slot] >= w.magSize) return;
    action = { kind: 'reload', time: 0, duration: w.reloadTime, slot: player.slot };
    F.audio.reload();
  }

  function startHeal(isShield) {
    if (!player || action) return;
    if (isShield) {
      if (player.shields <= 0 || player.shield >= player.maxShield) return;
      action = { kind: 'shield', time: 0, duration: 1.5, slot: 3 };
    } else {
      if (player.medkits <= 0 || player.hp >= player.maxHp) return;
      action = { kind: 'med', time: 0, duration: 1.8, slot: 4 };
    }
  }

  function handlePlayerPrimaryAction() {
    if (mode !== 'playing' || !player || !player.alive || busPhase !== 'none') return;
    stopEmote();

    // 0. Pickaxe harvesting (trees, rocks, built walls for free Wood!)
    if (player.slot === 5) {
      if (pickSwingTimer > 0) return;
      pickSwingTimer = 0.38;
      F.audio.build();
      const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const origin = new THREE.Vector3(player.x, player.y + 1.4, player.z);
      const hit = F.effects.castShot(origin, camDir, 4.6, player, allActors);
      if (hit.type === 'map' && hit.collider.destructible) {
        hit.collider.hp -= 35;
        player.wood += 15;
        F.effects.spawnBurst(hit.pos, hit.collider.type === 'tree' ? 0x22c55e : 0x94a3b8, 7, 5);
        F.ui.spawnDamageNumber(hit.pos, 15, 'build');
        if (hit.collider.hp <= 0) F.map.removeCollider(hit.collider, scene);
      } else if (hit.type === 'build') {
        const destroyed = F.building.damagePiece(hit.piece, 55);
        player.wood += 10;
        F.effects.spawnBurst(hit.pos, 0xc28144, destroyed ? 14 : 6, 6);
        F.ui.spawnDamageNumber(hit.pos, 10, 'build');
      } else if (hit.type === 'char') {
        applyDamage(hit.target, 22, player, 'Pickaxe');
        F.audio.hit(false, false);
        F.ui.triggerHitMarker('normal');
      }
      return;
    }

    // 1. Placing a built structure
    if (buildKind) {
      if (player.wood < F.BUILD_COST) return;
      const pl = F.building.computePlacement(buildKind, player.x, player.y, player.z, player.yaw);
      if (F.building.place(buildKind, pl.x, pl.y, pl.z, pl.rotY, playerName)) {
        player.wood -= F.BUILD_COST;
        player.buildsPlaced++;
        F.audio.build();
        if (F.net && F.net.connected) {
          F.net.send({ type: 'build', kind: buildKind, x: pl.x, y: pl.y, z: pl.z, rotY: pl.rotY });
        }
      }
      return;
    }

    // 2. Using Shield Potion or Medkit
    if (player.slot === 3) { startHeal(true); return; }
    if (player.slot === 4) { startHeal(false); return; }

    // 3. Shooting a weapon
    if (action || player.fireTimer > 0) return;
    const w = F.WEAPONS[player.slot];
    if (player.mag[player.slot] <= 0) {
      startReload();
      return;
    }

    player.mag[player.slot]--;
    player.fireTimer = w.fireRate;
    shootAnimTimer = 0.12;
    bloomTimer = 0.14;

    // Compute exact ray from center of screen camera
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const camOrigin = camera.position.clone();
    // Skip behind/at player body when shooting from third-person camera
    const aimHit = F.effects.castShot(camOrigin, camDir, w.range, player, allActors);
    const muzzle = new THREE.Vector3(player.x, player.y + 1.4, player.z)
      .addScaledVector(camDir, 0.7);

    fireWeapon(player, muzzle, aimHit.pos.clone().sub(muzzle).normalize(), w, rightDown);

    // Subtle upward recoil kick
    player.pitch = F.clamp(player.pitch + w.recoil * (rightDown ? 0.55 : 1), -1.1, 1.1);

    if (player.mag[player.slot] === 0) {
      startReload();
    }
  }

  function fireWeapon(shooter, origin, baseDir, weapon, isAds = false) {
    // Spatial audio volume by distance from player
    let vol = 1.0;
    if (!shooter.isPlayer && player) {
      const d = F.dist2D(shooter.x, shooter.z, player.x, player.z);
      vol = F.clamp(1 - d / 110, 0, 0.7);
      if (d < 95) F.ui.addGunPing(shooter.x, shooter.z);
    }
    F.audio.shoot(weapon.id, vol);

    const spread = isAds ? weapon.adsSpread : weapon.spread;
    let didHit = false;
    let hitHead = false;
    let hitShield = false;
    let didKill = false;
    let totalDmg = 0;

    for (let p = 0; p < weapon.pellets; p++) {
      const dir = baseDir.clone();
      dir.x += F.rand(-spread, spread);
      dir.y += F.rand(-spread, spread);
      dir.z += F.rand(-spread, spread);
      dir.normalize();

      const hit = F.effects.castShot(origin, dir, weapon.range, shooter, allActors);
      F.effects.spawnTracer(origin, hit.pos, weapon.color, weapon.tracerWidth);

      if (shooter.isPlayer && F.net && F.net.connected) {
        F.net.send({
          type: 'shoot',
          weaponId: weapon.id,
          color: weapon.color,
          origin: [origin.x, origin.y, origin.z],
          end: [hit.pos.x, hit.pos.y, hit.pos.z]
        });
      }

      if (hit.type === 'char') {
        const botScale = (shooter.isBot && hit.target.isPlayer) ? 0.5 : 1;
        const dmg = Math.max(1, Math.round(weapon.damage * (hit.isHead ? weapon.headMult : 1) * botScale));
        if (hit.target.isRemote && shooter.isPlayer && F.net && F.net.connected) {
          F.net.send({ type: 'hit', targetId: hit.target.id, dmg, weapon: weapon.name });
        }
        const res = applyDamage(hit.target, dmg, shooter, weapon.name);
        didHit = true;
        if (hit.isHead) hitHead = true;
        if (res.shieldHit) hitShield = true;
        if (res.killed) didKill = true;
        totalDmg += dmg;
        F.effects.spawnBurst(hit.pos, res.shieldHit ? 0x38bdf8 : 0xfacc15, 6, 6);
        if (shooter.isPlayer) {
          F.ui.spawnDamageNumber(hit.pos, dmg, hit.isHead ? 'headshot' : res.shieldHit ? 'shield' : 'hp');
        }
      } else if (hit.type === 'build') {
        const destroyed = F.building.damagePiece(hit.piece, weapon.damage * 1.15);
        F.effects.spawnBurst(hit.pos, 0xc28144, destroyed ? 14 : 5, 6);
      } else if (hit.type === 'map' && hit.collider.destructible) {
        hit.collider.hp -= weapon.damage;
        F.effects.spawnBurst(hit.pos, hit.collider.type === 'tree' ? 0x22c55e : 0x94a3b8, 6, 5);
        if (hit.collider.hp <= 0) {
          if (shooter.isPlayer) shooter.wood += hit.collider.woodYield;
          F.map.removeCollider(hit.collider, scene);
        }
      } else if (hit.type !== 'none') {
        F.effects.spawnBurst(hit.pos, 0xe2e8f0, 3, 4);
      }
    }

    if (shooter.isPlayer && didHit) {
      shooter.damageDealt += totalDmg;
      F.audio.hit(hitHead, hitShield);
      F.ui.triggerHitMarker(didKill ? 'kill' : hitHead ? 'headshot' : hitShield ? 'shield' : 'normal');
    }
  }

  function applyDamage(target, amount, attacker, weaponName) {
    if (!target.alive) return { killed: false, shieldHit: false };
    // Protect players while still on the Battle Bus or gliding down!
    if (target.isPlayer && target.inAirDrop) {
      return { killed: false, shieldHit: false };
    }
    // Friendly-fire protection in Duos mode
    if (attacker && attacker.team && attacker.team !== 'solo' && target.team === attacker.team && attacker !== target) {
      return { killed: false, shieldHit: false };
    }

    let rem = amount;
    let shieldHit = false;
    if (target.shield > 0) {
      shieldHit = true;
      const absorbed = Math.min(target.shield, rem);
      target.shield -= absorbed;
      rem -= absorbed;
    }
    if (rem > 0) {
      target.hp -= rem;
    }

    target.charMesh.flashTimer = 0.09;
    if (target.isPlayer) {
      F.audio.hurt();
      F.ui.flashDamageVignette(F.clamp(amount / 45, 0.35, 0.85));
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      if (target.drivingCar) {
        target.drivingCar.driver = null;
        target.drivingCar.speed = 0;
        target.drivingCar = null;
      }
      F.effects.spawnBurst(new THREE.Vector3(target.x, target.y + 1.0, target.z), 0xfacc15, 20, 9);
      F.effects.spawnBurst(new THREE.Vector3(target.x, target.y + 1.0, target.z), 0x38bdf8, 12, 8);
      // Funny spinning ragdoll knockout launch + comic "BONK!"
      if (target.charMesh && target.charMesh.root) {
        F.audio.bonk();
        knockouts.push({
          mesh: target.charMesh.root,
          vx: F.rand(-6, 6),
          vy: F.rand(12, 16),
          vz: F.rand(-6, 6),
          life: 1.6
        });
      }

      const killerName = attacker ? attacker.name : 'The Island';
      F.ui.addKillFeed(killerName, target.name, weaponName, (attacker && attacker.isPlayer) || target.isPlayer);

      if (target.isRemote && attacker && attacker.isPlayer && F.net && F.net.connected) {
        F.net.send({ type: 'elim', victimId: target.id, victimName: target.name, weapon: weaponName });
      }

      if (attacker && attacker.isPlayer && !target.isPlayer) {
        attacker.elims++;
        attacker.wood += 35;
        attacker.shields = Math.min(3, attacker.shields + (Math.random() < 0.65 ? 1 : 0));
        attacker.medkits = Math.min(3, attacker.medkits + (Math.random() < 0.45 ? 1 : 0));
        F.audio.elim();
        if (attacker.elims === 3) {
          spawnTurboCarNear(attacker.x, attacker.z, attacker.yaw);
          F.ui.showBanner('KILLSTREAK x3! GOLDEN TURBO CAR DROPPED!', 3.2);
        } else {
          F.ui.showBanner(`BONK! ELIMINATED ${target.name.toUpperCase()}!`);
        }
      }

      checkMatchEnd();
      return { killed: true, shieldHit };
    }
    return { killed: false, shieldHit };
  }

  function getAliveCount() {
    let n = 0;
    for (const a of allActors) if (a.alive) n++;
    return n;
  }

  function getSpectateCandidates() {
    // Prefer living remote human players first, then living bots
    const humans = Array.from(remotePlayers.values()).filter((p) => p.alive);
    const livingBots = bots.filter((b) => b.alive);
    return humans.concat(livingBots);
  }

  function updateSpectatorTarget(delta = 0) {
    const list = getSpectateCandidates();
    if (list.length === 0) {
      specTarget = null;
      return false;
    }
    if (delta !== 0 || !specTarget || !specTarget.alive) {
      specIndex = ((specIndex + delta) % list.length + list.length) % list.length;
      specTarget = list[specIndex];
    }
    const nameEl = document.getElementById('spec-name');
    if (nameEl && specTarget) {
      nameEl.textContent = specTarget.name + (specTarget.isRemote ? ' (ONLINE)' : '');
    }
    return true;
  }

  function enterSpectatorMode(placement) {
    mode = 'spectating';
    specPlacement = placement;
    specIndex = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    F.ui.setCrosshair(false, false, false);
    F.building.hideGhost();
    document.getElementById('hud').classList.add('hidden');
    if (updateSpectatorTarget(0)) {
      document.getElementById('spectator-bar').classList.remove('hidden');
      F.ui.showBanner(`ELIMINATED (#${placement}) — SPECTATING`, 2.4);
    } else {
      endMatch(false, placement);
    }
  }

  function checkMatchEnd() {
    if (mode !== 'playing' && mode !== 'spectating') return;
    const alive = getAliveCount();
    if (mode === 'playing' && !player.alive) {
      const placement = alive + 1;
      // In online multiplayer, spectate remaining players until the match ends!
      if (F.net && F.net.connected && getSpectateCandidates().length > 0) {
        enterSpectatorMode(placement);
      } else {
        endMatch(false, placement);
      }
    } else if (mode === 'spectating' && alive <= 1) {
      document.getElementById('spectator-bar').classList.add('hidden');
      endMatch(false, specPlacement);
    } else if (mode === 'playing' && alive === 1 && player.alive) {
      endMatch(true, 1);
    }
  }

  function endMatch(victory, placement) {
    mode = 'ended';
    victoryDancing = victory;
    confettiTimer = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    if (victory) {
      F.audio.victory();
      if (player) {
        player.charMesh.root.visible = true;
        F.effects.spawnBurst(new THREE.Vector3(player.x, player.y + 2.2, player.z), 0xfacc15, 24, 9);
        F.effects.spawnBurst(new THREE.Vector3(player.x, player.y + 2.2, player.z), 0x38bdf8, 18, 8);
      }
    }
    F.ui.setCrosshair(false, false, false);
    F.building.hideGhost();
    F.ui.showEndScreen(victory, placement, {
      elims: player.elims,
      damage: player.damageDealt,
      builds: player.buildsPlaced,
      time: matchTime,
      total: totalActors
    });
  }

  function moveAndCollide(ent, dt) {
    // Apply gravity
    ent.vy -= F.GRAVITY * dt;
    ent.x += ent.vx * dt;
    ent.z += ent.vz * dt;
    ent.y += ent.vy * dt;

    // Keep inside island boundary
    const r = Math.hypot(ent.x, ent.z);
    const maxR = F.ISLAND_RADIUS * 0.87;
    if (r > maxR) {
      ent.x = (ent.x / r) * maxR;
      ent.z = (ent.z / r) * maxR;
    }

    // Horizontal collisions with static map boxes
    const pr = F.PLAYER_RADIUS;
    let floorY = F.getTerrainHeight(ent.x, ent.z);

    for (const c of F.map.colliders) {
      if (ent.x + pr > c.minX && ent.x - pr < c.maxX &&
          ent.z + pr > c.minZ && ent.z - pr < c.maxZ) {
        // Can stand on top of box
        if (ent.y >= c.maxY - 0.85) {
          floorY = Math.max(floorY, c.maxY);
        } else if (ent.y + F.PLAYER_HEIGHT > c.minY + 0.15) {
          const overlapL = (ent.x + pr) - c.minX;
          const overlapR = c.maxX - (ent.x - pr);
          const overlapF = (ent.z + pr) - c.minZ;
          const overlapB = c.maxZ - (ent.z - pr);
          const m = Math.min(overlapL, overlapR, overlapF, overlapB);
          if (m === overlapL) ent.x -= overlapL;
          else if (m === overlapR) ent.x += overlapR;
          else if (m === overlapF) ent.z -= overlapF;
          else ent.z += overlapB;
        }
      }
    }

    // Built walls push horizontally; built floors & ramps provide walkable support!
    F.building.resolveWallCollision(ent, pr);
    const buildY = F.building.getSupportY(ent.x, ent.y, ent.z);
    if (buildY > floorY) floorY = buildY;

    if (ent.y <= floorY) {
      ent.y = floorY;
      ent.vy = 0;
      ent.grounded = true;
    } else {
      ent.grounded = false;
    }
  }

  function updatePlayer(dt) {
    if (!player || !player.alive) return;

    player.fireTimer = Math.max(0, player.fireTimer - dt);
    bloomTimer = Math.max(0, bloomTimer - dt);
    shootAnimTimer = Math.max(0, shootAnimTimer - dt);
    pickSwingTimer = Math.max(0, pickSwingTimer - dt);

    // 1. Riding the Battle Bus (bots ride along and drop randomly!)
    if (busPhase === 'bus') {
      busT += dt * 0.075;
      const bx = F.lerp(busStart.x, busEnd.x, busT);
      const bz = F.lerp(busStart.z, busEnd.z, busT);
      const busYaw = Math.atan2(busEnd.x - busStart.x, busEnd.z - busStart.z);
      player.x = bx;
      player.y = 62;
      player.z = bz;
      if (busGroup) {
        busGroup.position.set(bx, 62, bz);
        busGroup.rotation.y = busYaw;
      }
      // Drop any bot whose random jump time has arrived!
      for (const b of bots) {
        if (b.alive && b.airPhase === 'bus' && busT >= b.busJumpT) {
          b.airPhase = 'glide';
          b.x = bx + F.rand(-2.5, 2.5);
          b.y = 58;
          b.z = bz + F.rand(-2.5, 2.5);
          b.yaw = F.rand(0, Math.PI * 2);
          b.charMesh.root.visible = true;
          b.charMesh.root.position.set(b.x, b.y, b.z);
        }
      }
      camera.fov = 68;
      camera.updateProjectionMatrix();
      camera.position.set(bx - Math.sin(busYaw) * 24, 71, bz - Math.cos(busYaw) * 24);
      camera.lookAt(bx, 64, bz);
      if (busT >= 0.98) jumpFromBus();
      F.ui.renderMinimap(player, F.storm);
      return;
    }

    // 1b. Keep Battle Bus flying briefly to drop any remaining bots after player jumps
    if (busT < 1.0 && busGroup && busGroup.visible) {
      busT += dt * 0.075;
      const bx = F.lerp(busStart.x, busEnd.x, busT);
      const bz = F.lerp(busStart.z, busEnd.z, busT);
      const busYaw = Math.atan2(busEnd.x - busStart.x, busEnd.z - busStart.z);
      busGroup.position.set(bx, 62, bz);
      busGroup.rotation.y = busYaw;
      for (const b of bots) {
        if (b.alive && b.airPhase === 'bus' && busT >= b.busJumpT) {
          b.airPhase = 'glide';
          b.x = bx + F.rand(-2.5, 2.5);
          b.y = 58;
          b.z = bz + F.rand(-2.5, 2.5);
          b.yaw = F.rand(0, Math.PI * 2);
          b.charMesh.root.visible = true;
          b.charMesh.root.position.set(b.x, b.y, b.z);
        }
      }
      if (busT >= 1.0) busGroup.visible = false;
    }

    // 1c. Driving a Car!
    if (activeCar) {
      const accel = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
      const steer = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
      const maxSpd = keys['ShiftLeft'] ? 30 : 21;
      if (accel !== 0) {
        activeCar.speed = F.clamp(activeCar.speed + accel * 24 * dt, -10, maxSpd);
      } else {
        activeCar.speed *= Math.pow(0.18, dt);
      }
      if (Math.abs(activeCar.speed) > 0.5) {
        const dirSign = activeCar.speed >= 0 ? 1 : -1;
        activeCar.yaw += steer * 2.1 * dt * dirSign;
      }
      activeCar.x -= Math.sin(activeCar.yaw) * activeCar.speed * dt;
      activeCar.z -= Math.cos(activeCar.yaw) * activeCar.speed * dt;
      resolveCarCollision(activeCar, true);
      const maxR = F.ISLAND_RADIUS * 0.86;
      const cr = Math.hypot(activeCar.x, activeCar.z);
      if (cr > maxR) {
        activeCar.x = (activeCar.x / cr) * maxR;
        activeCar.z = (activeCar.z / cr) * maxR;
        activeCar.speed = 0;
      }
      activeCar.y = F.getTerrainHeight(activeCar.x, activeCar.z);
      // Bouncy launch pads launch cars way into the air too!
      if (padCooldown <= 0) {
        for (const p of launchPads) {
          if (Math.hypot(activeCar.x - p.x, activeCar.z - p.z) < 2.6) {
            activeCar.speed = Math.max(activeCar.speed, activeCar.isTurbo ? 34 : 28);
            padCooldown = 0.9;
            F.audio.bounce();
            F.effects.spawnBurst(new THREE.Vector3(p.x, p.y + 0.8, p.z), 0xfacc15, 16, 8);
            break;
          }
        }
      }
      activeCar.mesh.position.set(activeCar.x, activeCar.y, activeCar.z);
      activeCar.mesh.rotation.y = activeCar.yaw;
      for (const w of activeCar.wheels) w.rotation.x -= activeCar.speed * dt * 1.4;
      F.audio.updateEngine(true, activeCar.speed / 21, !!keys['ShiftLeft']);

      player.x = activeCar.x;
      player.y = activeCar.y + 0.6;
      player.z = activeCar.z;
      player.yaw = activeCar.yaw;
      player.charMesh.root.visible = false;

      const camBackX = Math.sin(activeCar.yaw) * 10.5;
      const camBackZ = Math.cos(activeCar.yaw) * 10.5;
      const cx = activeCar.x + camBackX;
      const cz = activeCar.z + camBackZ;
      const cy = Math.max(F.getTerrainHeight(cx, cz) + 1.2, activeCar.y + 4.4);
      camera.fov = F.lerp(camera.fov, keys['ShiftLeft'] ? 74 : 66, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
      camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 10));
      camera.lookAt(activeCar.x, activeCar.y + 1.4, activeCar.z);

      F.ui.updateHUD(player, getAliveCount(), null, 0, '', true, 'Exit Car');
      F.ui.renderMinimap(player, F.storm);
      return;
    }

    if (!activeCar) F.audio.updateEngine(false);
    padCooldown = Math.max(0, padCooldown - dt);

    // Check if player steps onto a glowing bouncy turbo Launch Pad!
    if (busPhase === 'none' && padCooldown <= 0) {
      for (const p of launchPads) {
        if (Math.hypot(player.x - p.x, player.z - p.z) < 2.2 && Math.abs(player.y - p.y) < 2.0) {
          player.vy = 25;
          player.grounded = false;
          padCooldown = 0.8;
          F.audio.bounce();
          F.effects.spawnBurst(new THREE.Vector3(p.x, p.y + 0.6, p.z), 0x22d3ee, 14, 7);
          break;
        }
      }
    }

    // 2. Movement input (WASD + Arrow Keys + Mobile Joystick)
    let ix = touchMove.x;
    let iz = touchMove.z;
    if (keys['KeyW'] || keys['ArrowUp']) iz += 1;
    if (keys['KeyS'] || keys['ArrowDown']) iz -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;

    if ((Math.abs(ix) > 0.1 || Math.abs(iz) > 0.1) && activeEmote) {
      stopEmote();
    }

    const fwdX = -Math.sin(player.yaw);
    const fwdZ = -Math.cos(player.yaw);
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);

    let mx = fwdX * iz + rightX * ix;
    let mz = fwdZ * iz + rightZ * ix;
    const mLen = Math.hypot(mx, mz);
    const sprinting = keys['ShiftLeft'] && !rightDown && !action;
    const moveSpeed = (rightDown || action) ? 5.2 : sprinting ? 10.6 : 7.8;

    if (mLen > 0.01) {
      player.vx = (mx / mLen) * moveSpeed;
      player.vz = (mz / mLen) * moveSpeed;
    } else {
      player.vx = 0;
      player.vz = 0;
    }

    if (keys['Space'] && player.grounded) {
      player.vy = 11.4;
      player.grounded = false;
      F.audio.jump();
    }

    moveAndCollide(player, dt);

    // Glider slow descent & auto-stow on landing
    if (busPhase === 'glide') {
      if (player.grounded) {
        busPhase = 'none';
        player.inAirDrop = false;
        if (gliderMesh) gliderMesh.visible = false;
        if (busGroup) busGroup.visible = false;
      } else {
        player.inAirDrop = true;
        player.vy = Math.max(player.vy, -8.5);
        if (gliderMesh) {
          gliderMesh.visible = true;
          gliderMesh.position.set(player.x, player.y, player.z);
          gliderMesh.rotation.y = player.yaw;
        }
      }
    }

    // Update character model (hide in First-Person or Sniper Scope so head/pack never blocks view)
    player.charMesh.root.position.set(player.x, player.y, player.z);
    player.charMesh.root.rotation.y = player.yaw;
    const isScope = rightDown && !buildKind && player.slot === 2;
    player.charMesh.root.visible = !isScope && !firstPerson;
    if (activeEmote) {
      F.animateEmote(player.charMesh, activeEmote, clock.elapsedTime);
    } else {
      F.animateCharacter(player.charMesh, Math.hypot(player.vx, player.vz), player.grounded, dt, player.pitch, shootAnimTimer > 0 || pickSwingTimer > 0.15);
    }
    updateTeamTags();

    // Auto-fire for AR when holding left mouse button
    if (mouseDown && !buildKind && player.slot === 0 && !action) {
      handlePlayerPrimaryAction();
    }

    // Active reload / heal progress
    let actionProg = 0;
    let actionLabel = '';
    if (action) {
      action.time += dt;
      actionProg = action.time / action.duration;
      actionLabel = action.kind === 'reload' ? 'Reloading...' : action.kind === 'shield' ? 'Drinking Shield...' : 'Applying Medkit...';
      if (action.time >= action.duration) {
        if (action.kind === 'reload') {
          player.mag[action.slot] = F.WEAPONS[action.slot].magSize;
        } else if (action.kind === 'shield') {
          player.shield = Math.min(player.maxShield, player.shield + 50);
          player.shields--;
          F.audio.heal(true);
        } else if (action.kind === 'med') {
          player.hp = Math.min(player.maxHp, player.hp + 50);
          player.medkits--;
          F.audio.heal(false);
        }
        action = null;
        actionProg = 0;
      }
    }

    // Building blueprint preview
    F.building.updateGhost(buildKind, player, player.wood >= F.BUILD_COST);

    // Third-person over-the-shoulder camera (zooms smoothly on ADS/Scope)
    const targetFov = (rightDown && !buildKind && player.slot <= 2) ? F.WEAPONS[player.slot].fov : 65;
    camera.fov = F.lerp(camera.fov, targetFov, Math.min(1, dt * 12));
    camera.updateProjectionMatrix();

    if (isScope || firstPerson) {
      camera.position.set(player.x, player.y + F.PLAYER_EYE + 0.05, player.z);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
      camera.quaternion.copy(q);
    } else {
      const camDist = rightDown ? 3.2 : 5.4;
      const shoulder = rightDown ? 0.95 : 1.15;
      const backX = Math.sin(player.yaw) * Math.cos(player.pitch);
      const backZ = Math.cos(player.yaw) * Math.cos(player.pitch);
      const backY = -Math.sin(player.pitch);

      const cx = player.x + rightX * shoulder + backX * camDist;
      const cz = player.z + rightZ * shoulder + backZ * camDist;
      const cy = Math.max(
        F.getTerrainHeight(cx, cz) + 0.8,
        player.y + 2.0 + backY * camDist
      );
      camera.position.set(cx, cy, cz);

      const lookX = player.x + rightX * 0.55 - Math.sin(player.yaw) * 14 * Math.cos(player.pitch);
      const lookY = player.y + 1.55 + Math.sin(player.pitch) * 14;
      const lookZ = player.z + rightZ * 0.55 - Math.cos(player.yaw) * 14 * Math.cos(player.pitch);
      camera.lookAt(lookX, lookY, lookZ);
    }

    F.ui.setCrosshair(rightDown && !buildKind, isScope, bloomTimer > 0);

    // Nearby chest or car prompt
    const nearbyCar = findNearbyCar(player.x, player.z, 4.6);
    const nearbyChest = F.map.findNearbyChest(player.x, player.y, player.z, 3.6);
    const promptObj = nearbyChest || nearbyCar;
    const promptText = nearbyChest ? 'Open Chest' : nearbyCar ? 'Drive Car' : 'Open Chest';
    F.ui.updateHUD(player, getAliveCount(), buildKind, actionProg, actionLabel, promptObj, promptText);
    F.ui.renderMinimap(player, F.storm);
  }

  function bindEvents() {
    document.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && (mode === 'playing' || mode === 'spectating')) {
        e.preventDefault();
      }
      keys[e.code] = true;
      if (mode === 'spectating') {
        if (e.code === 'ArrowRight' || e.code === 'KeyD') updateSpectatorTarget(1);
        else if (e.code === 'ArrowLeft' || e.code === 'KeyA') updateSpectatorTarget(-1);
        return;
      }
      if (mode !== 'playing') return;

      if (e.code === 'Digit1') { if (emoteMenuOpen) triggerEmote('dance'); else selectSlot(0); }
      else if (e.code === 'Digit2') { if (emoteMenuOpen) triggerEmote('floss'); else selectSlot(1); }
      else if (e.code === 'Digit3') { if (emoteMenuOpen) triggerEmote('wave'); else selectSlot(2); }
      else if (e.code === 'Digit4') { if (emoteMenuOpen) triggerEmote('spin'); else selectSlot(3); }
      else if (e.code === 'Digit5') selectSlot(4);
      else if (e.code === 'KeyV' || e.code === 'Digit0') selectSlot(5);
      else if (e.code === 'KeyF') setFirstPerson(!firstPerson);
      else if (e.code === 'KeyT') {
        emoteMenuOpen = !emoteMenuOpen;
        document.getElementById('emote-menu').classList.toggle('hidden', !emoteMenuOpen);
        if (emoteMenuOpen && document.pointerLockElement) document.exitPointerLock();
        else if (!emoteMenuOpen) lockPointer();
      }
      else if (e.code === 'Space' && busPhase === 'bus') {
        jumpFromBus();
      }
      else if (e.code === 'KeyR') startReload();
      else if (e.code === 'KeyQ') toggleBuild('wall');
      else if (e.code === 'KeyC') toggleBuild('ramp');
      else if (e.code === 'KeyX') toggleBuild('floor');
      else if (e.code === 'KeyE') {
        if (activeCar) {
          // Hop out to the side of the car
          const rx = Math.cos(activeCar.yaw) * 2.4;
          const rz = -Math.sin(activeCar.yaw) * 2.4;
          player.x = activeCar.x + rx;
          player.z = activeCar.z + rz;
          player.y = F.getTerrainHeight(player.x, player.z);
          player.charMesh.root.visible = !firstPerson;
          activeCar.driver = null;
          activeCar = null;
          F.audio.updateEngine(false);
          return;
        }
        const chest = F.map.findNearbyChest(player.x, player.y, player.z, 3.8);
        if (chest) {
          const chestIdx = F.map.chests.indexOf(chest);
          const loot = F.map.openChest(chest);
          if (loot) {
            if (F.net && F.net.connected && chestIdx >= 0) {
              F.net.send({ type: 'chest', index: chestIdx });
            }
            player.wood += loot.wood;
            player.shields = Math.min(5, player.shields + loot.shields);
            player.medkits = Math.min(5, player.medkits + loot.medkits);
            F.audio.chestOpen();
            F.effects.spawnBurst(new THREE.Vector3(chest.x, chest.y + 0.8, chest.z), 0xfacc15, 16, 7);
            F.ui.showBanner(`+${loot.wood} WOOD${loot.shields ? ' • +1 SHIELD' : ''}${loot.medkits ? ' • +1 MEDKIT' : ''}`, 1.8);
          }
          return;
        }
        const car = findNearbyCar(player.x, player.z, 4.8);
        if (car && busPhase === 'none') {
          activeCar = car;
          car.driver = player;
          buildKind = null;
          F.building.hideGhost();
          stopEmote();
          F.audio.build();
        }
      }
    });

    document.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (mode === 'title' && lobbyDragging) {
        lobbySpinYaw += (e.clientX - lobbyLastX) * 0.014;
        lobbyLastX = e.clientX;
        return;
      }
      if (mode !== 'playing' || document.pointerLockElement !== document.getElementById('game-canvas')) return;
      const sens = (rightDown && player.slot === 2) ? 0.00095 : rightDown ? 0.0018 : 0.0024;
      player.yaw -= e.movementX * sens;
      player.pitch = F.clamp(player.pitch - e.movementY * sens, -0.95, 0.95);
    });

    document.addEventListener('mousedown', (e) => {
      if (mode === 'title' && e.target.id === 'game-canvas') {
        lobbyDragging = true;
        lobbyLastX = e.clientX;
        return;
      }
      if (mode !== 'playing') return;
      if (document.pointerLockElement !== document.getElementById('game-canvas')) {
        lockPointer();
        return;
      }
      if (e.button === 0) {
        mouseDown = true;
        handlePlayerPrimaryAction();
      } else if (e.button === 2) {
        rightDown = true;
      }
    });

    document.addEventListener('mouseup', (e) => {
      lobbyDragging = false;
      if (e.button === 0) mouseDown = false;
      else if (e.button === 2) rightDown = false;
    });

    document.addEventListener('wheel', (e) => {
      if (mode !== 'playing' || !player) return;
      const next = (player.slot + (e.deltaY > 0 ? 1 : 4)) % 5;
      selectSlot(next);
    });

    document.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      if (mode === 'playing' && !emoteMenuOpen && !document.pointerLockElement) {
        mode = 'paused';
        mouseDown = false;
        rightDown = false;
        F.ui.showScreen('pause');
      }
    });

    document.getElementById('play-btn').addEventListener('click', () => {
      if (mode !== 'title') return;
      setReadyState(!isReady);
    });
    document.getElementById('play-again-btn').addEventListener('click', startMatch);
    document.getElementById('restart-pause-btn').addEventListener('click', startMatch);
    document.getElementById('lobby-pause-btn').addEventListener('click', enterLobby);
    document.getElementById('lobby-end-btn').addEventListener('click', enterLobby);
    document.getElementById('spec-lobby-btn').addEventListener('click', enterLobby);
    document.getElementById('spec-prev-btn').addEventListener('click', () => updateSpectatorTarget(-1));
    document.getElementById('spec-next-btn').addEventListener('click', () => updateSpectatorTarget(1));

    // Make hotbar weapon/heal/pickaxe slots & build buttons clickable and tappable on touchscreens!
    document.querySelectorAll('#hotbar .slot').forEach((slotEl) => {
      const idx = parseInt(slotEl.dataset.slot, 10);
      const handler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectSlot(idx);
      };
      slotEl.addEventListener('click', handler);
      slotEl.addEventListener('touchstart', handler, { passive: false });
    });

    [['bk-wall', 'wall'], ['bk-ramp', 'ramp'], ['bk-floor', 'floor']].forEach(([id, kind]) => {
      const bEl = document.getElementById(id);
      if (!bEl) return;
      const handler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleBuild(kind);
      };
      bEl.addEventListener('click', handler);
      bEl.addEventListener('touchstart', handler, { passive: false });
    });
    document.getElementById('resume-btn').addEventListener('click', () => {
      if (mode === 'paused') {
        mode = 'playing';
        F.ui.showScreen('game');
        lockPointer();
      }
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    F.map.update(dt, time);
    F.effects.update(dt);

    // Animate spinning comic knockout ragdolls & pulsing launch pads!
    for (let i = knockouts.length - 1; i >= 0; i--) {
      const k = knockouts[i];
      k.life -= dt;
      k.vy -= F.GRAVITY * 0.75 * dt;
      k.mesh.position.x += k.vx * dt;
      k.mesh.position.y += k.vy * dt;
      k.mesh.position.z += k.vz * dt;
      k.mesh.rotation.x += dt * 9.5;
      k.mesh.rotation.z += dt * 7.2;
      if (k.life <= 0) {
        if (k.mesh.parent) scene.remove(k.mesh);
        knockouts.splice(i, 1);
      }
    }
    for (const p of launchPads) {
      p.ring.scale.setScalar(1 + Math.sin(time * 5 + p.x) * 0.08);
    }

    if (mode === 'title') {
      // Dedicated blue Fortnite-style lobby scene with your squad standing side-by-side!
      if (lobbyGroup && lobbyChar) {
        if (!lobbyDragging) lobbySpinYaw += dt * 0.22;
        lobbyChar.root.rotation.y = lobbySpinYaw;
        lobbyChar.torso.position.y = 1.06 + Math.sin(time * 2.4) * 0.02;
        lobbyChar.headPivot.position.y = 1.46 + Math.sin(time * 2.4) * 0.02;
        lobbyChar.rightArm.rotation.x = 0.25 + Math.sin(time * 1.8) * 0.04;
        lobbyChar.leftArm.rotation.x = Math.sin(time * 1.6) * 0.05;

        const w = window.innerWidth, h = window.innerHeight;
        const count = lobbyOthers.size;
        const camZ = count >= 3 ? 8.2 : count >= 1 ? 6.9 : 5.4;
        const camY = count >= 1 ? 2.25 : 1.95;
        camera.fov = F.lerp(camera.fov, 46, Math.min(1, dt * 8));
        camera.updateProjectionMatrix();
        camera.position.set(0, camY, camZ);
        camera.lookAt(0, 1.32, count >= 1 ? -0.5 : 0);

        // Animate teammates standing next to you + project nameplates
        for (const entry of lobbyOthers.values()) {
          entry.charMesh.torso.position.y = 1.06 + Math.sin(time * 2.2 + entry.group.position.x) * 0.02;
          entry.charMesh.headPivot.position.y = 1.46 + Math.sin(time * 2.2 + entry.group.position.x) * 0.02;
          entry.charMesh.rightArm.rotation.x = 0.25 + Math.sin(time * 1.7 + entry.group.position.x) * 0.04;
          if (entry.tagEl) {
            const p = new THREE.Vector3(entry.group.position.x, 2.38, entry.group.position.z).project(camera);
            if (p.z > 1) {
              entry.tagEl.style.display = 'none';
            } else {
              entry.tagEl.style.display = 'block';
              entry.tagEl.style.left = ((p.x * 0.5 + 0.5) * w) + 'px';
              entry.tagEl.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
            }
          }
        }
      }

      if (isReady) {
        readyCountdown -= dt;
        const cInt = Math.max(1, Math.ceil(readyCountdown));
        if (cInt !== lastCountdownInt && readyCountdown > 0) {
          lastCountdownInt = cInt;
          document.getElementById('countdown-num').textContent = cInt;
          F.audio.hit(false, false);
        }
        if (readyCountdown <= 0) {
          startMatch();
        }
      }
      renderer.render(lobbyScene, camera);
      return;
    } else if (mode === 'playing') {
      matchTime += dt;
      updateStorm(dt);
      updatePlayer(dt);
      for (const b of bots) {
        F.updateBot(b, dt, allActors, fireWeapon, moveAndCollide, cars);
      }
      // Smoothly interpolate remote online players & stream our state
      for (const rp of remotePlayers.values()) {
        if (!rp.alive) continue;
        const oldX = rp.x, oldZ = rp.z;
        rp.x = F.lerp(rp.x, rp.tx, Math.min(1, dt * 14));
        rp.y = F.lerp(rp.y, rp.ty, Math.min(1, dt * 14));
        rp.z = F.lerp(rp.z, rp.tz, Math.min(1, dt * 14));
        rp.charMesh.root.position.set(rp.x, rp.y, rp.z);
        rp.charMesh.root.rotation.y = rp.yaw;
        const spd = Math.hypot(rp.x - oldX, rp.z - oldZ) / Math.max(dt, 0.001);
        F.animateCharacter(rp.charMesh, spd, rp.grounded, dt, rp.pitch, false);
      }
      if (F.net && F.net.connected && player) {
        netSendTimer += dt;
        if (netSendTimer >= 0.06) {
          netSendTimer = 0;
          F.net.send({
            type: 'state',
            x: Math.round(player.x * 100) / 100,
            y: Math.round(player.y * 100) / 100,
            z: Math.round(player.z * 100) / 100,
            yaw: Math.round(player.yaw * 1000) / 1000,
            pitch: Math.round(player.pitch * 1000) / 1000,
            weapon: player.slot <= 2 ? F.WEAPONS[player.slot].id : 'ar',
            hp: Math.round(player.hp),
            shield: Math.round(player.shield),
            grounded: player.grounded,
            alive: player.alive
          });
        }
      }
      F.ui.updateEffects(dt, camera);
    } else if (mode === 'spectating') {
      matchTime += dt;
      updateStorm(dt);
      for (const b of bots) {
        F.updateBot(b, dt, allActors, fireWeapon, moveAndCollide, cars);
      }
      for (const rp of remotePlayers.values()) {
        if (!rp.alive) continue;
        const oldX = rp.x, oldZ = rp.z;
        rp.x = F.lerp(rp.x, rp.tx, Math.min(1, dt * 14));
        rp.y = F.lerp(rp.y, rp.ty, Math.min(1, dt * 14));
        rp.z = F.lerp(rp.z, rp.tz, Math.min(1, dt * 14));
        rp.charMesh.root.position.set(rp.x, rp.y, rp.z);
        rp.charMesh.root.rotation.y = rp.yaw;
        const spd = Math.hypot(rp.x - oldX, rp.z - oldZ) / Math.max(dt, 0.001);
        F.animateCharacter(rp.charMesh, spd, rp.grounded, dt, rp.pitch, false);
      }
      if (!updateSpectatorTarget(0)) {
        document.getElementById('spectator-bar').classList.add('hidden');
        endMatch(false, specPlacement);
      } else if (specTarget) {
        const rightX = Math.cos(specTarget.yaw);
        const rightZ = -Math.sin(specTarget.yaw);
        const backX = Math.sin(specTarget.yaw);
        const backZ = Math.cos(specTarget.yaw);
        const cx = specTarget.x + rightX * 0.9 + backX * 6.0;
        const cz = specTarget.z + rightZ * 0.9 + backZ * 6.0;
        const cy = Math.max(F.getTerrainHeight(cx, cz) + 0.9, specTarget.y + 2.5);
        camera.fov = F.lerp(camera.fov, 65, Math.min(1, dt * 8));
        camera.updateProjectionMatrix();
        camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 10));
        camera.lookAt(specTarget.x, specTarget.y + 1.45, specTarget.z);
      }
      F.ui.updateEffects(dt, camera);
    } else if (mode === 'ended' && victoryDancing && player) {
      // Heroic orbiting victory camera watching the player dance!
      F.animateVictoryDance(player.charMesh, time);
      player.charMesh.root.rotation.y += dt * 0.9;

      const ang = time * 0.55;
      const dist = 5.4;
      const cx = player.x + Math.sin(ang) * dist;
      const cz = player.z + Math.cos(ang) * dist;
      const cy = Math.max(F.getTerrainHeight(cx, cz) + 0.9, player.y + 1.9);
      camera.fov = F.lerp(camera.fov, 55, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
      camera.position.set(cx, cy, cz);
      camera.lookAt(player.x, player.y + 1.25, player.z);

      confettiTimer -= dt;
      if (confettiTimer <= 0) {
        confettiTimer = 0.75;
        const colors = [0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6];
        const col = colors[F.randInt(0, colors.length - 1)];
        F.effects.spawnBurst(
          new THREE.Vector3(player.x + F.rand(-1.8, 1.8), player.y + 2.8, player.z + F.rand(-1.8, 1.8)),
          col, 12, 7
        );
      }
    }

    renderer.render(scene, camera);
  }

  initThree();
  bindEvents();
  animate();
})(window.FORTITE);
