window.FORTITE = window.FORTITE || {};

(function (F) {
  F.ISLAND_RADIUS = 165;
  F.GRID_SIZE = 4;
  F.WALL_HEIGHT = 3.6;
  F.GRAVITY = 28;
  F.PLAYER_RADIUS = 0.65;
  F.PLAYER_HEIGHT = 1.9;
  F.PLAYER_EYE = 1.6;
  F.BUILD_COST = 10;

  F.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };

  F.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  F.rand = function (lo, hi) {
    return lo + Math.random() * (hi - lo);
  };

  F.randInt = function (lo, hi) {
    return Math.floor(F.rand(lo, hi + 1));
  };

  F.dist2D = function (ax, az, bx, bz) {
    const dx = ax - bx;
    const dz = az - bz;
    return Math.sqrt(dx * dx + dz * dz);
  };

  F.angleDiff = function (a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  // Smooth deterministic terrain heightmap for the island
  F.getTerrainHeight = function (x, z) {
    const r = Math.sqrt(x * x + z * z);
    const norm = r / F.ISLAND_RADIUS;

    // Gentle rolling hills across the island
    const h1 = Math.sin(x * 0.042 + 0.5) * Math.cos(z * 0.038 - 0.3) * 3.8;
    const h2 = Math.sin(x * 0.085 - z * 0.06) * 1.45;
    const h3 = Math.cos((x + z) * 0.028) * 1.8;

    // Two notable scenic high-ground hills (NE and SW)
    const hill1 = 9.5 * Math.exp(-((x - 46) * (x - 46) + (z + 40) * (z + 40)) / 950);
    const hill2 = 8.0 * Math.exp(-((x + 50) * (x + 50) + (z - 36) * (z - 36)) / 1050);

    // Flatten the very center plaza slightly for the central fort POI
    const centerFlat = F.clamp((r - 12) / 18, 0, 1);

    let y = 2.6 + (h1 + h2 + h3 + hill1 + hill2) * centerFlat;

    // Smoothly slope down to a sandy beach and into the ocean at the edge
    if (norm > 0.78) {
      const t = F.clamp((norm - 0.78) / 0.24, 0, 1);
      y = F.lerp(y, -3.2, t * t);
    }

    return y;
  };

  F.BOT_NAMES = [
    'Nova', 'Rex', 'Vex', 'Kairo', 'Luna', 'Blaze', 'Jett', 'Milo',
    'Zara', 'Echo', 'Sora', 'Dax', 'Rift', 'Koda', 'Nyx', 'Pulse',
    'Apex', 'Bree', 'Dash', 'Finn', 'Gale', 'Hawk', 'Iris', 'Knox'
  ];

  F.BOT_COLORS = [
    { body: 0xef4444, pants: 0x1e293b, accent: 0xfacc15 },
    { body: 0x22c55e, pants: 0x14532d, accent: 0x86efac },
    { body: 0xa855f7, pants: 0x3b0764, accent: 0xf472b6 },
    { body: 0xf97316, pants: 0x431407, accent: 0xfde047 },
    { body: 0xec4899, pants: 0x500724, accent: 0xf9a8d4 },
    { body: 0x14b8a6, pants: 0x134e4a, accent: 0x5eead4 },
    { body: 0x6366f1, pants: 0x1e1b4b, accent: 0x93c5fd },
    { body: 0xeab308, pants: 0x422006, accent: 0xffffff }
  ];

  F.SKINS = [
    { id: 'soldier',   name: 'Soldier',    icon: '🪖', model: 'soldier',   swatch: '#0ea5e9', body: 0x0ea5e9, pants: 0x1e293b, accent: 0xfacc15 },
    { id: 'banana',    name: 'Banana',     icon: '🍌', model: 'banana',    swatch: '#facc15', body: 0xffc800, pants: 0xca8a04, accent: 0x5c3310 },
    { id: 'girl',      name: 'Sparkle',    icon: '👩', model: 'girl',      swatch: '#ec4899', body: 0xec4899, pants: 0x1e293b, accent: 0x22d3ee },
    { id: 'hotdog',    name: 'Hot Dog',    icon: '🌭', model: 'hotdog',    swatch: '#f97316', body: 0xb91c1c, pants: 0xd97706, accent: 0xfacc15 },
    { id: 'robot',     name: 'Mecha',      icon: '🤖', model: 'robot',     swatch: '#94a3b8', body: 0x64748b, pants: 0x334155, accent: 0x38bdf8 },
    { id: 'ninja',     name: 'Ninja',      icon: '🥷', model: 'ninja',     swatch: '#1e293b', body: 0x0f172a, pants: 0x1e293b, accent: 0xef4444 },
    { id: 'shark',     name: 'Shark',      icon: '🦈', model: 'shark',     swatch: '#0284c7', body: 0x0284c7, pants: 0x0c4a6e, accent: 0xe2e8f0 },
    { id: 'knight',    name: 'Knight',     icon: '🛡️', model: 'knight',    swatch: '#a8a29e', body: 0x94a3b8, pants: 0x475569, accent: 0xf59e0b },
    { id: 'santa',     name: 'Santa',      icon: '🎅', model: 'santa',     swatch: '#dc2626', body: 0xcc1818, pants: 0xb91c1c, accent: 0xffffff },
    { id: 'grouch',    name: 'Grouch',     icon: '🎄', model: 'grouch',    swatch: '#4d9e1f', body: 0x52b81f, pants: 0x3f8f18, accent: 0xdc2626 },
    { id: 'spongey',   name: 'Spongey',    icon: '🧽', model: 'spongey',   swatch: '#ffc800', body: 0xffc800, pants: 0x78350f, accent: 0xdc2626 },
    { id: 'irontitan', name: 'Iron Titan', icon: '🔴', model: 'irontitan', swatch: '#b91c1c', body: 0xb91c1c, pants: 0x991b1b, accent: 0xf59e0b },
    { id: 'starguard', name: 'Star Guard', icon: '⭐', model: 'starguard', swatch: '#1d4ed8', body: 0x1d4ed8, pants: 0x1e3a8a, accent: 0xdc2626 },
    { id: 'megasmash', name: 'Mega Smash', icon: '💪', model: 'megasmash', swatch: '#16a34a', body: 0x1e9e35, pants: 0x6b21a8, accent: 0x14532d },
    { id: 'shelfelf',  name: 'Shelf Elf',  icon: '🧝', model: 'shelfelf',  swatch: '#ef4444', body: 0xdc2626, pants: 0xdc2626, accent: 0xf8fafc },
    { id: 'lorddoom',  name: 'Lord Doom',  icon: '🎭', model: 'lorddoom',  swatch: '#15803d', body: 0x166534, pants: 0x475569, accent: 0xf59e0b },
    { id: 'pickle',    name: 'Pickle',     icon: '🥒', model: 'pickle',    swatch: '#4d7c0f', body: 0x4d7c0f, pants: 0x365314, accent: 0x84cc16 },
    { id: 'starry',    name: 'Starry',     icon: '⭐', model: 'starry',    swatch: '#f472b6', body: 0xf472b6, pants: 0x84cc16, accent: 0x9333ea },
    { id: 'boxy',      name: 'Boxy',       icon: '📦', model: 'boxy',      swatch: '#b08968', body: 0x16a34a, pants: 0x2f4b8a, accent: 0xb08968 },
    { id: 'cr7',       name: 'Ronaldo #7', icon: '🐐', model: 'cr7',       swatch: '#dc2626', body: 0xb91c1c, pants: 0x166534, accent: 0xfacc15 },
    { id: 'leo10',     name: 'Messi #10',  icon: '⚽', model: 'leo10',     swatch: '#38bdf8', body: 0x38bdf8, pants: 0x0f172a, accent: 0xf8fafc },
    { id: 'trump',     name: 'Trump',      icon: '🇺🇸', model: 'trump',     swatch: '#1e3a8a', body: 0x1e3a8a, pants: 0x1e293b, accent: 0xdc2626 }
  ];

  F.UMBRELLAS = [
    { id: 'crimson', name: 'Crimson',    icon: '🔴', colorA: '#ef4444', colorB: '#f8fafc' },
    { id: 'royal',   name: 'Royal Blue', icon: '🔵', colorA: '#2563eb', colorB: '#e0f2fe' },
    { id: 'gold',    name: 'Victory Gold', icon: '👑', colorA: '#f59e0b', colorB: '#fef3c7' },
    { id: 'emerald', name: 'Emerald',    icon: '🟢', colorA: '#10b981', colorB: '#d1fae5' },
    { id: 'galaxy',  name: 'Galaxy',     icon: '🟣', colorA: '#7c3aed', colorB: '#f472b6' },
    { id: 'candy',   name: 'Candy Cane', icon: '🍬', colorA: '#ec4899', colorB: '#ffffff' },
    { id: 'stealth', name: 'Stealth',    icon: '⚫', colorA: '#1e293b', colorB: '#38bdf8' },
    { id: 'sunset',  name: 'Sunset',     icon: '🟠', colorA: '#f97316', colorB: '#fde047' }
  ];

  F.HATS = [
    { id: 'none',     name: 'None',      icon: '✖️', swatch: '#475569' },
    { id: 'crown',    name: 'Crown',     icon: '👑', swatch: '#facc15' },
    { id: 'santahat', name: 'Santa Hat', icon: '🎅', swatch: '#dc2626' },
    { id: 'tophat',   name: 'Top Hat',   icon: '🎩', swatch: '#0f172a' },
    { id: 'halo',     name: 'Halo',      icon: '😇', swatch: '#fde047' },
    { id: 'party',    name: 'Party Hat', icon: '🥳', swatch: '#ec4899' },
    { id: 'horns',    name: 'Horns',     icon: '😈', swatch: '#991b1b' },
    { id: 'propeller',name: 'Propeller', icon: '🧢', swatch: '#38bdf8' },
    { id: 'poop',     name: 'Poop Hat',  icon: '💩', swatch: '#78350f' }
  ];

  F.WEAPONS = [
    {
      id: 'ar',
      name: 'Assault Rifle',
      short: 'AR',
      damage: 22,
      headMult: 1.65,
      fireRate: 0.135,
      magSize: 30,
      reloadTime: 1.6,
      range: 130,
      spread: 0.022,
      adsSpread: 0.006,
      pellets: 1,
      auto: true,
      color: 0xfef08a,
      tracerWidth: 0.055,
      recoil: 0.011,
      fov: 50
    },
    {
      id: 'shotgun',
      name: 'Pump Shotgun',
      short: 'SHOTGUN',
      damage: 16, // x7 pellets = up to 112
      headMult: 1.5,
      fireRate: 0.78,
      magSize: 8,
      reloadTime: 2.0,
      range: 28,
      spread: 0.095,
      adsSpread: 0.068,
      pellets: 7,
      auto: false,
      color: 0xfdba74,
      tracerWidth: 0.045,
      recoil: 0.038,
      fov: 58
    },
    {
      id: 'sniper',
      name: 'Bolt Sniper',
      short: 'SNIPER',
      damage: 92,
      headMult: 2.0,
      fireRate: 1.25,
      magSize: 5,
      reloadTime: 2.2,
      range: 220,
      spread: 0.045,
      adsSpread: 0.001,
      pellets: 1,
      auto: false,
      color: 0x93c5fd,
      tracerWidth: 0.085,
      recoil: 0.055,
      fov: 18
    }
  ];
})(window.FORTITE);
