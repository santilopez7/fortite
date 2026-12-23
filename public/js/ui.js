(function (F) {
  const el = (id) => document.getElementById(id);

  F.ui = {
    hitTimer: 0,
    bannerTimer: 0,
    pings: [], // { x, z, life }
    dmgNums: [], // { el, worldPos, life, vy }

    init() {
      this.minimapCanvas = el('minimap');
      this.mmCtx = this.minimapCanvas.getContext('2d');
      this.dmgContainer = el('damage-numbers');
    },

    showScreen(name) {
      el('title-screen').classList.toggle('hidden', name !== 'title');
      el('pause-screen').classList.toggle('hidden', name !== 'pause');
      el('end-screen').classList.toggle('hidden', name !== 'end');
      el('hud').classList.toggle('hidden', name !== 'game');
    },

    updateHUD(player, aliveCount, buildKind, actionProgress, actionLabel, nearbyChest, interactText = 'Open Chest') {
      el('alive-count').textContent = aliveCount;
      el('elim-count').textContent = player.elims;

      const hpPct = F.clamp((player.hp / player.maxHp) * 100, 0, 100);
      const shPct = F.clamp((player.shield / player.maxShield) * 100, 0, 100);
      el('hp-fill').style.width = hpPct + '%';
      el('hp-text').textContent = Math.ceil(player.hp);
      el('shield-fill').style.width = shPct + '%';
      el('shield-text').textContent = Math.ceil(player.shield);

      // Hotbar active slot & counts
      document.querySelectorAll('#hotbar .slot').forEach((s) => {
        const idx = parseInt(s.dataset.slot, 10);
        s.classList.toggle('active', !buildKind && idx === player.slot);
      });

      el('slot-ammo-0').textContent = player.mag[0];
      el('slot-ammo-1').textContent = player.mag[1];
      el('slot-ammo-2').textContent = player.mag[2];
      el('slot-ammo-3').textContent = player.shields;
      el('slot-ammo-4').textContent = player.medkits;

      // Wood & Build mode highlights
      el('wood-count').textContent = player.wood;
      el('bk-wall').classList.toggle('active', buildKind === 'wall');
      el('bk-ramp').classList.toggle('active', buildKind === 'ramp');
      el('bk-floor').classList.toggle('active', buildKind === 'floor');

      // Action bar (reload / shield / medkit)
      const abWrap = el('action-bar-wrap');
      if (actionProgress > 0) {
        abWrap.classList.remove('hidden');
        el('action-label').textContent = actionLabel;
        el('action-fill').style.width = Math.min(100, actionProgress * 100) + '%';
      } else {
        abWrap.classList.add('hidden');
      }

      // Interact prompt
      el('interact-prompt').classList.toggle('hidden', !nearbyChest);
      if (nearbyChest && el('interact-text')) el('interact-text').textContent = interactText;
    },

    setCrosshair(isAds, isSniperScope, bloom = false) {
      const ch = el('crosshair');
      ch.classList.toggle('ads', isAds);
      ch.classList.toggle('bloom', bloom);
      ch.classList.toggle('hidden', isSniperScope);
      el('scope-overlay').classList.toggle('hidden', !isSniperScope);
    },

    triggerHitMarker(kind = 'normal') {
      const hm = el('hit-marker');
      hm.className = kind === 'kill' ? 'kill' : kind === 'headshot' ? 'headshot' : kind === 'shield' ? 'shield' : '';
      hm.style.opacity = '1';
      this.hitTimer = kind === 'kill' ? 0.28 : 0.14;
    },

    flashDamageVignette(intensity = 0.7) {
      const v = el('damage-vignette');
      v.style.opacity = String(F.clamp(intensity, 0, 0.85));
      setTimeout(() => { v.style.opacity = '0'; }, 140);
    },

    showBanner(text, duration = 2.0) {
      const b = el('elim-banner');
      b.textContent = text;
      b.classList.remove('hidden');
      this.bannerTimer = duration;
    },

    addKillFeed(killer, victim, weaponName, isPlayerInvolved) {
      const feed = el('kill-feed');
      const div = document.createElement('div');
      div.className = 'kill-item' + (isPlayerInvolved ? ' player-kill' : '');
      div.innerHTML = `${killer} <span class="k-weapon">[${weaponName}]</span> ${victim}`;
      feed.prepend(div);
      while (feed.children.length > 4) feed.removeChild(feed.lastChild);
      setTimeout(() => {
        div.style.opacity = '0';
        setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 400);
      }, 5500);
    },

    clearKillFeed() {
      el('kill-feed').innerHTML = '';
    },

    addGunPing(x, z) {
      this.pings.push({ x, z, life: 1.8 });
    },

    spawnDamageNumber(worldPos, amount, kind = 'hp') {
      const d = document.createElement('div');
      d.className = 'dmg-num ' + kind;
      d.textContent = Math.round(amount);
      this.dmgContainer.appendChild(d);
      this.dmgNums.push({
        el: d,
        worldPos: worldPos.clone().add(new THREE.Vector3(F.rand(-0.3, 0.3), 0.35, F.rand(-0.3, 0.3))),
        life: 0.75,
        vy: 2.2
      });
    },

    updateEffects(dt, camera) {
      if (this.hitTimer > 0) {
        this.hitTimer -= dt;
        if (this.hitTimer <= 0) el('hit-marker').style.opacity = '0';
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) el('elim-banner').classList.add('hidden');
      }
      for (let i = this.pings.length - 1; i >= 0; i--) {
        this.pings[i].life -= dt;
        if (this.pings[i].life <= 0) this.pings.splice(i, 1);
      }

      // Project floating damage numbers onto screen
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = this.dmgNums.length - 1; i >= 0; i--) {
        const dn = this.dmgNums[i];
        dn.life -= dt;
        dn.worldPos.y += dn.vy * dt;
        dn.vy *= 0.92;
        const proj = dn.worldPos.clone().project(camera);
        if (proj.z > 1 || dn.life <= 0) {
          dn.el.remove();
          this.dmgNums.splice(i, 1);
          continue;
        }
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        dn.el.style.left = sx + 'px';
        dn.el.style.top = sy + 'px';
        dn.el.style.opacity = String(F.clamp(dn.life * 2, 0, 1));
      }
    },

    setStormUI(timeLeft, shrinking, inStorm) {
      const m = Math.floor(Math.max(0, timeLeft) / 60);
      const s = Math.floor(Math.max(0, timeLeft) % 60);
      el('storm-timer').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
      el('storm-label').textContent = shrinking ? 'CLOSING' : 'STORM';
      el('storm-pill').classList.toggle('shrinking', shrinking);
      el('storm-vignette').style.opacity = inStorm ? '1' : '0';
    },

    renderMinimap(player, storm) {
      const ctx = this.mmCtx;
      const size = this.minimapCanvas.width;
      const half = size / 2;
      const scale = half / (F.ISLAND_RADIUS * 1.08);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, size, size);

      // Island circle
      ctx.fillStyle = '#4d9e42';
      ctx.beginPath();
      ctx.arc(half, half, F.ISLAND_RADIUS * 0.88 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Sand rim
      ctx.strokeStyle = '#eed39b';
      ctx.lineWidth = 4;
      ctx.stroke();

      // POIs
      for (const p of F.map.poiMarkers) {
        ctx.fillStyle = p.color;
        ctx.fillRect(
          half + (p.x - p.w / 2) * scale,
          half + (p.z - p.h / 2) * scale,
          Math.max(4, p.w * scale),
          Math.max(4, p.h * scale)
        );
      }

      // Unopened chests (tiny gold dots)
      ctx.fillStyle = '#facc15';
      for (const c of F.map.chests) {
        if (c.opened) continue;
        ctx.fillRect(half + c.x * scale - 1.5, half + c.z * scale - 1.5, 3, 3);
      }

      // Gunfire pings (red pulsing circles)
      for (const ping of this.pings) {
        const px = half + ping.x * scale;
        const pz = half + ping.z * scale;
        const r = 3 + (1.8 - ping.life) * 4;
        ctx.strokeStyle = `rgba(239,68,68,${F.clamp(ping.life / 1.8, 0, 1)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, pz, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Storm circle overlay (purple shading outside current circle + white dashed next zone)
      if (storm) {
        const sx = half + storm.x * scale;
        const sz = half + storm.z * scale;
        const sr = Math.max(0, storm.radius * scale);

        ctx.save();
        ctx.fillStyle = 'rgba(147, 51, 234, 0.36)';
        ctx.beginPath();
        ctx.rect(0, 0, size, size);
        if (sr > 0.5) ctx.arc(sx, sz, sr, 0, Math.PI * 2, true);
        ctx.fill('evenodd');

        // Current purple storm wall border
        if (sr > 0.5) {
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sz, sr, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Next safe zone white dashed circle
        if (storm.targetRadius > 0.5) {
          const tx = half + storm.targetX * scale;
          const tz = half + storm.targetZ * scale;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(tx, tz, storm.targetRadius * scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // Player directional arrow
      const px = half + player.x * scale;
      const pz = half + player.z * scale;
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-player.yaw);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },

    showEndScreen(victory, placement, stats) {
      const endOverlay = el('end-screen');
      endOverlay.classList.toggle('victory-mode', victory);
      el('end-placement').textContent = '#' + placement;
      const title = el('end-title');
      if (victory) {
        title.textContent = 'VICTORY ROYALE!';
        title.className = 'end-title victory';
        el('end-subtitle').textContent = 'You were the last player standing!';
      } else {
        title.textContent = 'ELIMINATED';
        title.className = 'end-title defeat';
        el('end-subtitle').textContent = `Finished #${placement} out of ${stats.total}. Drop back in!`;
      }
      el('stat-elims').textContent = stats.elims;
      el('stat-damage').textContent = Math.round(stats.damage);
      el('stat-builds').textContent = stats.builds;
      const m = Math.floor(stats.time / 60);
      const s = Math.floor(stats.time % 60);
      el('stat-time').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
      this.showScreen('end');
    }
  };
})(window.FORTITE);
