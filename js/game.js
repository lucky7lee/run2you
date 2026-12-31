// RUN 2 YOU · Overdrive — Core Game Engine
// Retina DPR rendering, 50-Stage (15-min) runner balance with rhythmic pacing waves,
// Normal / Pro (1.5x) / Master (2.25x) tiers, Aegis Shield, Flow Combo, and 5x 7s Hyper-Jet runs.

const MASTERY_TIERS = [
  { index: 0, id: 'normal', name: 'NORMAL', badge: 'NORMAL', obstacleMult: 1.0, color: '#38bdf8' },
  { index: 1, id: 'pro', name: 'PRO', badge: 'PRO 1.5×', obstacleMult: 1.5, color: '#fb923c' },
  { index: 2, id: 'master', name: 'MASTER', badge: 'MASTER 2.25×', obstacleMult: 2.25, color: '#f472b6' }
];

class Run2YouGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.road = new window.NeonRoad();
    this.bike = new window.NeonBike();
    this.effects = new window.EffectsManager();

    this.obstacles = [];
    this.projectiles = [];
    this.items = [];
    this.shards = [];

    // State: 'menu' | 'playing' | 'paused' | 'gameover' | 'victory'
    this.state = 'menu';

    // Persistent profile
    this.bestMeters = this.loadInt('run2you_best_meters', 0);
    this.unlockedTier = this.loadInt('run2you_unlocked_tier', 0);
    this.tierIndex = 0;
    this.selectedSkin = this.loadInt('run2you_skin', 0);
    this.bike.setSkin(this.selectedSkin);

    this.bestAtRunStart = this.bestMeters;
    this.hasCelebratedNewRecord = false;
    this.currentMeters = 0;
    this.destroyedCount = 0;
    this.runTimeSeconds = 0;

    // Flow Combo & 1-Hit Aegis Shield
    this.combo = 0;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.shieldCharge = 0;

    // Starting loadout: 9 Pulse rounds + 1 Nova Bazooka
    this.bulletAmmo = 9;
    this.bazookaAmmo = 1;
    this.bulletCooldown = 0;
    this.bazookaCooldown = 0;

    // 50-Stage progression & speed state
    this.level = 1;
    this.maxLevel = 50;
    this.speedPx = 300;
    this.currentBiomeId = 0;

    // Procedural director cursors & fairness memory
    this.nextObstacleWx = 760;
    this.nextItemWx = 2600;
    this.nextShardClusterWx = 500;
    this.airplaneSpawnWxQueue = [];
    this.spawnCounter = 0;
    this.lastSpawnedWasGround = false;
    this.lastSpawnedWasTallOverhead = false;
    this.lastSpawnedWidth = 0;

    // Cinematic feedback timers
    this.hitstopTimer = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.celebrationTimer = 0;
    this.fireworkIntervalTimer = 0;
    this.bannerTimeout = null;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;
    this.lastFrameTime = performance.now();

    this.initDOM();
    this.initInput();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 150));

    this.resetRunState();
    this.state = 'menu';
    this.syncTitleSelectors();
    this.updateHUD();
    requestAnimationFrame((t) => this.loop(t));
  }

  getCurrentTier() {
    return MASTERY_TIERS[this.tierIndex] || MASTERY_TIERS[0];
  }

  loadInt(key, fallback = 0) {
    try {
      const val = localStorage.getItem(key);
      const parsed = parseInt(val, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  saveInt(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  initDOM() {
    this.elHudTop = document.getElementById('hud-top');
    this.elTouchControls = document.getElementById('touch-controls');
    this.elStageProgressFill = document.getElementById('stage-progress-fill');

    this.elDistance = document.getElementById('hud-distance');
    this.elBest = document.getElementById('hud-best');
    this.elTierTag = document.getElementById('hud-tier-tag');
    this.elLevel = document.getElementById('hud-level');
    this.elSpeed = document.getElementById('hud-speed');
    this.elBiome = document.getElementById('hud-biome');

    this.elComboPill = document.getElementById('hud-combo-pill');
    this.elComboVal = document.getElementById('hud-combo-val');
    this.elShieldWrap = document.getElementById('hud-shield-wrap');
    this.elShieldFill = document.getElementById('hud-shield-fill');
    this.elShieldText = document.getElementById('hud-shield-text');

    this.elStagePill = document.getElementById('hud-stage-pill');
    this.elAirHudBar = document.getElementById('airplane-hud-bar');
    this.elAirHudFill = document.getElementById('airplane-hud-fill');
    this.elAirHudSec = document.getElementById('airplane-hud-sec');

    this.elPadBulletAmmo = document.getElementById('pad-bullet-ammo');
    this.elPadBazookaAmmo = document.getElementById('pad-bazooka-ammo');
    this.elJumpRingFill = document.getElementById('jump-ring-fill');
    this.elJumpModeTag = document.getElementById('jump-mode-tag');

    this.btnJump = document.getElementById('btn-jump');
    this.btnBullet = document.getElementById('btn-bullet');
    this.btnBazooka = document.getElementById('btn-bazooka');

    this.elBanner = document.getElementById('center-banner');
    this.elBannerEyebrow = document.getElementById('banner-eyebrow');
    this.elBannerTitle = document.getElementById('banner-title');
    this.elBannerSub = document.getElementById('banner-sub');

    this.modalStart = document.getElementById('start-modal');
    this.modalGuide = document.getElementById('guide-modal');
    this.modalPause = document.getElementById('pause-modal');
    this.modalGameOver = document.getElementById('gameover-modal');
    this.btnNextTier = document.getElementById('btn-next-tier');

    this.elStartBest = document.getElementById('start-best-score');
    this.elStartBest.textContent = `${this.bestMeters.toLocaleString()} m`;

    // Bike Skin Picker
    document.querySelectorAll('#skin-picker .skin-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.skin, 10) || 0;
        this.selectedSkin = idx;
        this.bike.setSkin(idx);
        this.saveInt('run2you_skin', idx);
        this.syncTitleSelectors();
        window.soundManager.playShard(idx + 2);
      });
    });

    // Difficulty Tier Picker
    document.querySelectorAll('#tier-picker .tier-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.tier, 10) || 0;
        if (idx > this.unlockedTier) {
          const reqName = idx === 1 ? 'NORMAL' : 'PRO';
          this.showBanner('TIER LOCKED', `Clear ${reqName} Stage 50`, 'Complete all 50 stages to unlock this tier', '#fb923c', 1900);
          return;
        }
        this.tierIndex = idx;
        this.syncTitleSelectors();
        window.soundManager.playShard(idx + 4);
      });
    });

    // How to Play Modal
    document.getElementById('btn-open-guide').addEventListener('click', () => {
      this.modalGuide.classList.remove('hidden');
    });
    document.getElementById('btn-close-guide').addEventListener('click', () => {
      this.modalGuide.classList.add('hidden');
    });
    document.getElementById('btn-guide-ok').addEventListener('click', () => {
      this.modalGuide.classList.add('hidden');
      window.soundManager.init();
      this.tryLockLandscape();
      this.startGame();
    });

    // Start / Retry / Back to Title
    document.getElementById('btn-start-game').addEventListener('click', () => {
      window.soundManager.init();
      this.tryLockLandscape();
      this.startGame();
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      window.soundManager.init();
      this.startGame();
    });

    const goBackToTitle = () => {
      this.modalPause.classList.add('hidden');
      this.modalGameOver.classList.add('hidden');
      this.modalStart.classList.remove('hidden');
      this.elHudTop.classList.add('is-hidden');
      this.elTouchControls.classList.add('is-hidden');
      window.soundManager.stopMusic();
      this.resetRunState();
      this.state = 'menu';
      this.syncTitleSelectors();
    };
    document.getElementById('btn-back-title').addEventListener('click', goBackToTitle);
    document.getElementById('btn-back-title-pause').addEventListener('click', goBackToTitle);

    // Tier Promotion Button after clearing Stage 50
    if (this.btnNextTier) {
      this.btnNextTier.addEventListener('click', () => {
        window.soundManager.init();
        if (this.tierIndex < MASTERY_TIERS.length - 1) {
          this.tierIndex++;
        }
        this.startGame();
      });
    }

    // Pause / Resume / Restart
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.state === 'playing') this.pauseGame();
      else if (this.state === 'paused') this.resumeGame();
    });
    document.getElementById('btn-resume').addEventListener('click', () => this.resumeGame());
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      this.modalPause.classList.add('hidden');
      this.startGame();
    });

    // Left / Right Thumb Swap
    const toggleHandLayout = () => {
      this.elTouchControls.classList.toggle('swapped');
    };
    document.getElementById('btn-swap-hand').addEventListener('click', toggleHandLayout);
    document.getElementById('btn-toggle-hand-modal').addEventListener('click', toggleHandLayout);

    // Music & SFX toggles
    document.getElementById('btn-music').addEventListener('click', () => {
      const on = window.soundManager.toggleMusic();
      document.getElementById('ico-music-on').classList.toggle('hidden', !on);
      document.getElementById('ico-music-off').classList.toggle('hidden', on);
    });

    document.getElementById('btn-sound').addEventListener('click', () => {
      const on = window.soundManager.toggle();
      document.getElementById('ico-sfx-on').classList.toggle('hidden', !on);
      document.getElementById('ico-sfx-off').classList.toggle('hidden', on);
    });
  }

  syncTitleSelectors() {
    document.querySelectorAll('#skin-picker .skin-dot').forEach((btn) => {
      const idx = parseInt(btn.dataset.skin, 10) || 0;
      btn.classList.toggle('active', idx === this.selectedSkin);
    });
    document.querySelectorAll('#tier-picker .tier-btn').forEach((btn) => {
      const idx = parseInt(btn.dataset.tier, 10) || 0;
      btn.classList.toggle('active', idx === this.tierIndex);
      btn.classList.toggle('locked', idx > this.unlockedTier);
    });
    this.elStartBest.textContent = `${this.bestMeters.toLocaleString()} m`;
  }

  tryLockLandscape() {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  }

  initInput() {
    const onJumpStart = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state !== 'playing') return;
      this.btnJump.classList.add('active');
      this.bike.requestJump();
    };

    const onJumpEnd = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      this.btnJump.classList.remove('active');
      this.bike.releaseJump();
    };

    this.btnJump.addEventListener('pointerdown', onJumpStart);
    this.btnJump.addEventListener('pointerup', onJumpEnd);
    this.btnJump.addEventListener('pointercancel', onJumpEnd);
    this.btnJump.addEventListener('pointerleave', onJumpEnd);

    this.btnBullet.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state !== 'playing') return;
      this.btnBullet.classList.add('active');
      this.fireBullet();
      setTimeout(() => this.btnBullet.classList.remove('active'), 95);
    });

    this.btnBazooka.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state !== 'playing') return;
      this.btnBazooka.classList.add('active');
      this.fireBazooka();
      setTimeout(() => this.btnBazooka.classList.remove('active'), 120);
    });

    // Direct half-screen tap fallback for fast thumb play
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      const isSwapped = this.elTouchControls.classList.contains('swapped');
      const rect = this.canvas.getBoundingClientRect();
      let normalizedX = (e.clientX - rect.left) / rect.width;
      if (document.body.classList.contains('force-landscape')) {
        normalizedX = (e.clientY - rect.top) / rect.height;
      }
      const isJumpSide = isSwapped ? normalizedX > 0.5 : normalizedX <= 0.5;
      if (isJumpSide) {
        this.btnJump.classList.add('active');
        this.bike.requestJump();
      } else {
        this.fireBullet();
      }
    });

    window.addEventListener('pointerup', () => {
      if (this.bike.isHoldingJump) {
        this.btnJump.classList.remove('active');
        this.bike.releaseJump();
      }
    });

    // Desktop keyboard support
    window.addEventListener('keydown', (e) => {
      if (this.state !== 'playing') return;
      if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) {
        this.btnJump.classList.add('active');
        this.bike.requestJump();
      } else if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') {
        this.fireBullet();
      } else if (e.code === 'KeyK' || e.code === 'KeyX') {
        this.fireBazooka();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        this.pauseGame();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.btnJump.classList.remove('active');
        this.bike.releaseJump();
      }
    });
  }

  // Automatic landscape + Retina DPR canvas resize + logical compact-height classes
  resize() {
    const isPortrait = window.innerHeight > window.innerWidth;
    document.body.classList.toggle('force-landscape', isPortrait);

    const wrapper = document.getElementById('app-wrapper');
    // Use logical landscape dimensions (even when rotated 90deg from portrait)
    const w = wrapper.clientWidth || Math.max(window.innerWidth, window.innerHeight);
    const h = wrapper.clientHeight || Math.min(window.innerWidth, window.innerHeight);

    document.body.classList.toggle('compact-height', h <= 450);
    document.body.classList.toggle('ultra-compact', h <= 355);
    document.body.classList.toggle('compact-width', w <= 700);

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  // Schedule 5 random Hyper-Jet relics across the 15-minute 50-stage run
  buildAirplaneSchedule() {
    this.airplaneSpawnWxQueue = [];
    const totalPx = this.road.totalClearPx;
    const zones = [
      [0.03, 0.14],
      [0.19, 0.35],
      [0.39, 0.56],
      [0.61, 0.78],
      [0.82, 0.96]
    ];
    for (const [startRatio, endRatio] of zones) {
      const ratio = startRatio + Math.random() * (endRatio - startRatio);
      this.airplaneSpawnWxQueue.push(Math.round(320 + totalPx * ratio));
    }
  }

  resetRunState() {
    this.obstacles = [];
    this.projectiles = [];
    this.items = [];
    this.shards = [];
    this.effects.clear();

    this.bike.reset(this.road, this.height || 400);
    this.bike.setSkin(this.selectedSkin);

    this.currentMeters = 0;
    this.destroyedCount = 0;
    this.runTimeSeconds = 0;
    this.bestAtRunStart = this.bestMeters;
    this.hasCelebratedNewRecord = false;
    this.celebrationTimer = 0;

    this.combo = 0;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.shieldCharge = 0;

    // Starting loadout: 9 Pulse rounds + 1 Nova Bazooka
    this.bulletAmmo = 9;
    this.bazookaAmmo = 1;
    this.bulletCooldown = 0;
    this.bazookaCooldown = 0;

    this.level = 1;
    this.speedPx = 300;
    this.currentBiomeId = 0;

    this.nextObstacleWx = 780;
    this.nextItemWx = 2400 + Math.random() * 1800;
    this.nextShardClusterWx = 460;
    this.spawnCounter = 0;
    this.lastSpawnedWasGround = false;
    this.lastSpawnedWasTallOverhead = false;
    this.lastSpawnedWidth = 0;
    this.buildAirplaneSchedule();

    this.hitstopTimer = 0;
    this.flashAlpha = 0;
    this.shakeTime = 0;
    this.updateHUD();
  }

  startGame() {
    this.resetRunState();
    this.modalStart.classList.add('hidden');
    this.modalGuide.classList.add('hidden');
    this.modalPause.classList.add('hidden');
    this.modalGameOver.classList.add('hidden');
    this.elHudTop.classList.remove('is-hidden');
    this.elTouchControls.classList.remove('is-hidden');
    this.state = 'playing';

    window.soundManager.startMusic();
    window.soundManager.setMusicState(1, false);

    const tier = this.getCurrentTier();
    this.showBanner(
      `${tier.badge} · 50 STAGES`,
      'STAGE 01',
      'SUNSET COAST · 15-MIN CHALLENGE',
      tier.color,
      2000
    );
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.bike.releaseJump();
    window.soundManager.stopMusic();
    this.modalPause.classList.remove('hidden');
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.modalPause.classList.add('hidden');
    this.state = 'playing';
    this.lastFrameTime = performance.now();
    window.soundManager.startMusic();
  }

  formatTime(sec) {
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  addFlowAndShield(amountShield, comboDelta = 1) {
    if (comboDelta > 0) {
      this.combo += comboDelta;
      this.comboTimer = 4.2;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    }
    if (!this.bike.hasShield && amountShield > 0) {
      this.shieldCharge = Math.min(100, this.shieldCharge + amountShield);
      if (this.shieldCharge >= 100) {
        this.bike.hasShield = true;
        window.soundManager.playShieldReady();
        this.flashScreen('#34d399', 0.22);
        this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 46, 'SHIELD READY!', '#34d399');
      }
    }
  }

  flashScreen(color, alpha = 0.28) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  triggerGameOver(obstacle, isFinalClear = false) {
    this.state = isFinalClear ? 'victory' : 'gameover';
    this.bike.releaseJump();
    window.soundManager.stopMusic();
    const tier = this.getCurrentTier();

    if (isFinalClear) {
      window.soundManager.playNewRecord();
      this.celebrationTimer = 15.0;
      this.flashScreen('#34d399', 0.35);
      this.effects.spawnExplosion(this.bike.worldX, this.bike.y - 24, '#34d399', 42, true);
      this.effects.spawnExplosion(this.bike.worldX + 80, this.bike.y - 70, '#fde047', 38, true);

      if (this.tierIndex < MASTERY_TIERS.length - 1 && this.unlockedTier < this.tierIndex + 1) {
        this.unlockedTier = this.tierIndex + 1;
        this.saveInt('run2you_unlocked_tier', this.unlockedTier);
      }
    } else {
      window.soundManager.playCrash();
      this.hitstopTimer = 0.05;
      this.flashScreen('#f43f5e', 0.34);
      this.triggerShake(0.45, 14);
      this.effects.spawnExplosion(this.bike.worldX, this.bike.y - 12, '#fb7185', 34, true);
    }

    const isNewBest = this.currentMeters > this.bestAtRunStart && this.currentMeters > 0;
    if (this.currentMeters > this.bestMeters) {
      this.bestMeters = this.currentMeters;
      this.saveInt('run2you_best_meters', this.bestMeters);
    }

    const ribbon = document.getElementById('new-record-ribbon');
    const eyebrowEl = document.getElementById('result-eyebrow');
    const headingEl = document.getElementById('result-heading');
    const reasonEl = document.getElementById('crash-reason');
    const retryBtn = document.getElementById('btn-retry');

    // Stage progress strip inside result modal
    const lvData = this.road.getLevelDataByMeters(this.currentMeters);
    const totalPct = isFinalClear
      ? 100
      : Math.min(99, Math.round(((this.level - 1 + lvData.levelProgress) / this.maxLevel) * 100));
    document.getElementById('res-stage-progress-lbl').textContent = `STAGE ${String(this.level).padStart(2, '0')} / 50 (${totalPct}%)`;
    document.getElementById('res-next-goal-lbl').textContent = isFinalClear
      ? 'ALL 50 STAGES CLEARED!'
      : `NEXT GOAL: LV.${String(Math.min(50, this.level + 1)).padStart(2, '0')}`;
    document.getElementById('res-stage-progress-fill').style.width = `${totalPct}%`;

    if (isFinalClear) {
      ribbon.classList.remove('hidden');
      if (this.tierIndex === 0) {
        ribbon.textContent = 'STAGE 50 CLEARED · PRO TIER UNLOCKED';
        eyebrowEl.textContent = 'CONGRATULATIONS';
        headingEl.textContent = 'NORMAL CLEAR!';
        headingEl.style.color = '#34d399';
        reasonEl.textContent = 'You conquered all 50 stages! Step into PRO Tier with 1.5× obstacle density.';
        this.btnNextTier.textContent = 'Enter PRO Tier (1.5× Obstacles · Stages 1–50)';
        this.btnNextTier.classList.remove('hidden');
        retryBtn.textContent = 'Replay Normal';
      } else if (this.tierIndex === 1) {
        ribbon.textContent = 'PRO TIER CLEARED · MASTER TIER UNLOCKED';
        eyebrowEl.textContent = 'UNSTOPPABLE RIDER';
        headingEl.textContent = 'PRO CLEAR!';
        headingEl.style.color = '#fde047';
        reasonEl.textContent = 'You mastered PRO Stage 50! Face the ultimate MASTER Tier with 2.25× obstacle density.';
        this.btnNextTier.textContent = 'Enter MASTER Tier (2.25× Obstacles · Stages 1–50)';
        this.btnNextTier.classList.remove('hidden');
        retryBtn.textContent = 'Replay Pro';
      } else {
        ribbon.textContent = 'GRAND MASTER · TRUE LEGEND';
        eyebrowEl.textContent = 'ULTIMATE VICTORY';
        headingEl.textContent = 'MASTER CLEAR!';
        headingEl.style.color = '#f472b6';
        reasonEl.textContent = 'You conquered NORMAL, PRO, and MASTER across all 50 stages. You own the skyline!';
        this.btnNextTier.classList.add('hidden');
        retryBtn.textContent = 'Replay Master';
      }
    } else {
      this.btnNextTier.classList.add('hidden');
      retryBtn.textContent = 'Ride Again';
      eyebrowEl.textContent = `${tier.badge} · TIME ${this.formatTime(this.runTimeSeconds)}`;
      headingEl.textContent = 'CRASHED';
      headingEl.style.color = '#fb7185';

      if (isNewBest) {
        ribbon.textContent = 'NEW PERSONAL BEST';
        ribbon.classList.remove('hidden');
      } else {
        ribbon.classList.add('hidden');
      }

      if (obstacle) {
        if (obstacle.isTallOverhead) {
          reasonEl.textContent = `Hit ${obstacle.label}. Stay grounded and ride underneath towering sky gates!`;
        } else if (obstacle.isOverhead) {
          reasonEl.textContent = `Hit ${obstacle.label}. Slip smoothly underneath or hold Jump to vault cleanly over.`;
        } else {
          reasonEl.textContent = `Hit ${obstacle.label}. Hold Jump longer for wide clusters, or blast through with Pulse / Nova.`;
        }
      } else {
        reasonEl.textContent = 'Collided with an obstacle.';
      }
    }

    document.getElementById('res-distance').textContent = `${this.currentMeters.toLocaleString()} m`;
    document.getElementById('res-best').textContent = `${this.bestMeters.toLocaleString()} m`;
    const kmh = Math.round(this.speedPx * 0.36);
    document.getElementById('res-level').textContent = `${kmh} km/h`;
    document.getElementById('res-destroyed').textContent = `${this.destroyedCount} · ×${this.maxCombo}`;
    this.syncTitleSelectors();

    this.updateHUD();
    setTimeout(() => {
      if (this.state === 'gameover' || this.state === 'victory') {
        this.modalGameOver.classList.remove('hidden');
      }
    }, 520);
  }

  getTargetFireHeight() {
    const aheadObs = this.obstacles.find((o) => o.worldX + o.width > this.bike.worldX);
    if (aheadObs && aheadObs.isOverhead) {
      return aheadObs.bottomClearance + Math.min(20, aheadObs.height * 0.5);
    }
    return Math.max(14, Math.min(38, this.bike.airHeight + 14));
  }

  fireBullet() {
    if (this.bulletCooldown > 0) return;
    if (this.bulletAmmo <= 0) {
      this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 38, 'NO AMMO', '#fbbf24');
      return;
    }

    this.bulletAmmo--;
    this.bulletCooldown = 0.13;
    this.bike.muzzleFlashTimer = 0.08;
    this.projectiles.push(new window.Projectile(this.bike.worldX + 18, this.getTargetFireHeight(), 'bullet'));
    window.soundManager.playBulletFire();
    this.updateHUD();
  }

  fireBazooka() {
    if (this.bazookaCooldown > 0) return;
    if (this.bazookaAmmo <= 0) {
      this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 38, 'NO NOVA', '#f472b6');
      return;
    }

    this.bazookaAmmo--;
    this.bazookaCooldown = 0.34;
    this.bike.muzzleFlashTimer = 0.16;
    this.projectiles.push(new window.Projectile(this.bike.worldX + 20, this.getTargetFireHeight(), 'bazooka'));
    window.soundManager.playBazookaFire();
    this.triggerShake(0.14, 5);
    this.updateHUD();
  }

  triggerShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  showBanner(eyebrow, title, sub, color = '#38bdf8', durationMs = 2000) {
    this.elBannerEyebrow.textContent = eyebrow;
    this.elBannerEyebrow.style.color = color;
    this.elBannerTitle.textContent = title;
    this.elBannerSub.textContent = sub;
    this.elBanner.classList.remove('hidden');

    if (this.bannerTimeout) clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      this.elBanner.classList.add('hidden');
    }, durationMs);
  }

  updateDifficultyAndSpeed(dt) {
    this.runTimeSeconds += dt;
    this.currentMeters = Math.floor(this.road.worldXToMeters(this.bike.worldX - 120));

    const lvData = this.road.getLevelDataByMeters(this.currentMeters);
    const tier = this.getCurrentTier();

    if (lvData.isClearedAll) {
      this.level = 50;
      this.triggerGameOver(null, true);
      return;
    }

    if (lvData.level > this.level) {
      this.level = lvData.level;
      const theme = lvData.theme;
      const biomeChanged = theme.id !== this.currentBiomeId;
      this.currentBiomeId = theme.id;
      window.soundManager.playStageUp();

      // Scenic micro-breather (tension & release!) on stage transitions so players catch rhythm & enjoy new biomes
      const cameraX = this.bike.worldX - this.width * this.bike.screenXRatio;
      const breatherTarget = cameraX + this.width + this.speedPx * 0.95;
      if (this.nextObstacleWx < breatherTarget) {
        this.nextObstacleWx = breatherTarget;
      }

      this.showBanner(
        biomeChanged ? `NEW BIOME · ${tier.badge}` : `STAGE UP · ${tier.badge}`,
        `LEVEL ${String(this.level).padStart(2, '0')} / 50`,
        `${theme.sectorName} · ${theme.styleName}`,
        theme.mainColor,
        1850
      );
    }

    const targetSpeed = lvData.speedPx;
    this.speedPx += (targetSpeed - this.speedPx) * Math.min(1, dt * 2.5);

    // Dynamic forward camera lead: widens reaction horizon smoothly as speed climbs toward LV.50
    const speedRatio = Math.max(0, Math.min(1, (this.speedPx - 300) / 585));
    const targetScreenRatio = 0.22 - speedRatio * 0.075;
    this.bike.screenXRatio += (targetScreenRatio - this.bike.screenXRatio) * Math.min(1, dt * 3);

    window.soundManager.setMusicState(this.level, this.bike.isAirplaneMode());

    if (this.currentMeters > this.bestMeters) {
      this.bestMeters = this.currentMeters;
      this.saveInt('run2you_best_meters', this.bestMeters);

      if (this.bestAtRunStart > 0 && !this.hasCelebratedNewRecord) {
        this.hasCelebratedNewRecord = true;
        window.soundManager.playNewRecord();
        this.flashScreen('#fde047', 0.22);
        this.showBanner(
          'PERSONAL BEST BROKEN',
          'NEW RECORD!',
          `Surpassed previous best of ${this.bestAtRunStart.toLocaleString()}m`,
          '#fde047',
          2400
        );
      }
    }
  }

  spawnWorldEntities(cameraX) {
    const spawnHorizon = cameraX + this.width + 360;
    const tier = this.getCurrentTier();

    // 1. Fair, rhythmic obstacle choreography (Normal 1.0x -> Pro 1.5x -> Master 2.25x)
    while (this.nextObstacleWx < spawnHorizon) {
      const specOrArray = this.pickObstacleSpecForLevel(this.level);
      const obs = new window.Obstacle(this.nextObstacleWx, specOrArray);

      // Anti-impossible-trap guard:
      // If previous obstacle required a jump (ground) and this one is a tall overhead (fatal mid-air),
      // push it forward slightly so the player always has clean room to touch down first!
      if (this.lastSpawnedWasGround && obs.isTallOverhead) {
        const extraLandRoom = Math.round(this.speedPx * 0.34);
        obs.worldX += extraLandRoom;
        this.nextObstacleWx = obs.worldX;
      }

      this.obstacles.push(obs);
      this.spawnCounter++;

      // Guiding Prism Shard jump arcs over ground obstacles (~44% chance)
      if (!obs.isOverhead && Math.random() < 0.44) {
        const count = obs.width > 100 ? 5 : 3;
        const span = Math.max(obs.width + 24, 92);
        const startX = obs.worldX + obs.width * 0.5 - span * 0.5;
        for (let k = 0; k < count; k++) {
          const t = count === 1 ? 0.5 : k / (count - 1);
          const arcH = obs.height + 24 + Math.sin(t * Math.PI) * 34;
          this.shards.push(new window.PrismShard(startX + t * span, arcH));
        }
      }

      // Rhythmic pacing wave: every 4th obstacle gives a crisp micro-recovery beat for exhilarating flow
      const isRecoveryBeat = this.spawnCounter % 4 === 0;
      const recoveryBonus = isRecoveryBeat ? this.speedPx * 0.28 : 0;

      // Smooth tightness progression across all 50 levels (welcoming early, intense at LV.50)
      const lvNorm = (this.level - 1) / 49;
      const timeGapBase = 1.08 - lvNorm * 0.28; // 1.08s reaction cadence at LV.1 -> 0.80s at LV.50
      const randomVariance = (0.14 + Math.random() * (0.42 - lvNorm * 0.16)) * this.speedPx;
      const wideRecovery = obs.width >= 115 ? this.speedPx * 0.14 : 0;

      const normalBaseSpan = this.speedPx * timeGapBase + obs.width + randomVariance + recoveryBonus + wideRecovery;
      const scaledSpan = normalBaseSpan / tier.obstacleMult;

      // Physical fairness guarantee scaled to speed-dilated jump airtime (playable even in Master 2.25x!)
      const jumpTimeScale = 1 + Math.max(0, Math.min(1, (this.speedPx - 300) / 585)) * 0.28;
      const minAirRecoverySec = 0.52 / jumpTimeScale;
      const minPhysicalLandingGap = this.speedPx * minAirRecoverySec + obs.width + 52;

      this.nextObstacleWx += Math.max(minPhysicalLandingGap, scaledSpan);

      this.lastSpawnedWasGround = !obs.isOverhead;
      this.lastSpawnedWasTallOverhead = obs.isTallOverhead;
      this.lastSpawnedWidth = obs.width;
    }

    // 2. Standalone Prism Shard ribbons along hill crests
    while (this.nextShardClusterWx < spawnHorizon) {
      const hasObsNearby = this.obstacles.some(
        (o) => this.nextShardClusterWx >= o.worldX - 100 && this.nextShardClusterWx <= o.worldX + o.width + 100
      );
      if (!hasObsNearby) {
        const count = 3 + Math.floor(Math.random() * 2);
        const highArc = Math.random() < 0.35;
        for (let k = 0; k < count; k++) {
          const sx = this.nextShardClusterWx + k * 34;
          const h = highArc ? 34 + Math.sin((k / (count - 1)) * Math.PI) * 36 : 24;
          this.shards.push(new window.PrismShard(sx, h));
        }
      }
      this.nextShardClusterWx += 620 + Math.random() * 440;
    }

    // 3. 5 Random Hyper-Jet Relics (7s invincible flight) across the 15-minute run
    while (this.airplaneSpawnWxQueue.length > 0 && this.airplaneSpawnWxQueue[0] < spawnHorizon) {
      const airplaneWx = this.airplaneSpawnWxQueue.shift();
      this.items.push(new window.WeaponItem(airplaneWx, 'airplane', 50));
    }

    // 4. Rare (~10% density) Pulse (+5) & Nova Bazooka (+1) Supply Orbs
    while (this.nextItemWx < spawnHorizon) {
      const itemType = Math.random() < 0.25 ? 'bazooka' : 'bullet';
      const overlappingObs = this.obstacles.find(
        (o) => this.nextItemWx >= o.worldX - 65 && this.nextItemWx <= o.worldX + o.width + 65
      );

      let spawnWx = this.nextItemWx;
      let floatH = 38;

      if (overlappingObs) {
        if (overlappingObs.isOverhead) {
          spawnWx = overlappingObs.worldX - 95;
          floatH = 22;
        } else if (Math.random() < 0.55) {
          spawnWx = overlappingObs.worldX - 105;
          floatH = 36;
        } else {
          spawnWx = overlappingObs.worldX + overlappingObs.width * 0.5;
          floatH = overlappingObs.height + 50;
        }
      } else {
        floatH = Math.random() < 0.35 ? 74 : 36;
      }

      this.items.push(new window.WeaponItem(spawnWx, itemType, floatH));
      this.nextItemWx += 3400 + Math.random() * 2900;
    }
  }

  // Smoothly staged unlock & mix-up cadence from Stage 1 all the way through Stage 50
  pickObstacleSpecForLevel(level) {
    // 1) Overhead hazards: unlock gently at LV.2 (low drones), tall laser gates at LV.5, sky monoliths at LV.12
    const overheadChance = level < 2 ? 0 : Math.min(0.25, 0.14 + level * 0.004);
    if (!this.lastSpawnedWasTallOverhead && Math.random() < overheadChance) {
      const overheadPool = ['overhead_drone'];
      if (level >= 5) overheadPool.push('overhead_tall_laser');
      if (level >= 7) overheadPool.push('overhead_saw');
      if (level >= 12) overheadPool.push('overhead_tall_monolith');
      return overheadPool[Math.floor(Math.random() * overheadPool.length)];
    }

    // 2) Linked 2-piece & 3-piece ground clusters (ramp gradually with level)
    const clusterRoll = Math.random();
    const compactPool = ['short_spike', 'saw_blade'];
    if (level >= 3) compactPool.push('laser_hurdle');
    if (level >= 6) compactPool.push('medium_crate');

    // 3-piece linked clusters unlock at LV.9 and rise gently to 18%
    if (level >= 9 && clusterRoll < Math.min(0.18, 0.05 + (level - 9) * 0.0035)) {
      const s1 = compactPool[Math.floor(Math.random() * 2)];
      const s2 = compactPool[Math.floor(Math.random() * 2)];
      const s3 = compactPool[Math.floor(Math.random() * 2)];
      return [s1, s2, s3];
    }

    // 2-piece linked clusters unlock at LV.3 and rise gently to 38%
    if (level >= 3 && clusterRoll < Math.min(0.38, 0.12 + (level - 3) * 0.006)) {
      const s1 = compactPool[Math.floor(Math.random() * compactPool.length)];
      const s2 = compactPool[Math.floor(Math.random() * compactPool.length)];
      return [s1, s2];
    }

    // 3) Single ground obstacles — new shapes keep unlocking through Stage 26!
    const pool = ['short_spike', 'saw_blade'];
    if (level >= 2) pool.push('laser_hurdle');
    if (level >= 3) pool.push('medium_crate');
    if (level >= 5) pool.push('flame_geyser');
    if (level >= 7) pool.push('long_trench');
    if (level >= 9) pool.push('crystal_cluster');
    if (level >= 15) pool.push('tall_pylon');
    if (level >= 20) pool.push('spider_mech');
    if (level >= 26) pool.push('mega_fortress');

    if (Math.random() < 0.35 && pool.length >= 3) {
      const recentSlice = pool.slice(-3);
      return recentSlice[Math.floor(Math.random() * recentSlice.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  updateHUD() {
    this.elDistance.textContent = this.currentMeters.toLocaleString();
    this.elBest.textContent = this.bestMeters.toLocaleString();

    const lvData = this.road.getLevelDataByMeters(this.currentMeters);
    const theme = lvData.theme;
    const tier = this.getCurrentTier();

    const totalProgress = Math.min(100, ((this.level - 1 + lvData.levelProgress) / this.maxLevel) * 100);
    this.elStageProgressFill.style.width = `${totalProgress.toFixed(2)}%`;

    this.elTierTag.textContent = tier.badge;
    this.elTierTag.style.color = tier.color;
    this.elTierTag.style.background = `${tier.color}26`;

    this.elLevel.innerHTML = `LV.${String(this.level).padStart(2, '0')}<small>/50</small>`;
    const effectiveSpeed = this.bike.isAirplaneMode() ? this.speedPx * 1.32 : this.speedPx;
    const kmh = Math.round(effectiveSpeed * 0.36);
    this.elSpeed.innerHTML = `${kmh} <small>km/h</small>`;
    this.elBiome.textContent = theme.sectorName;
    this.elBiome.style.color = theme.mainColor;

    if (this.bike.isAirplaneMode()) {
      this.elStagePill.classList.add('hidden');
      this.elAirHudBar.classList.remove('hidden');
      const ratio = Math.max(0, Math.min(1, this.bike.airplaneTimer / this.bike.airplaneMaxDuration));
      this.elAirHudFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      this.elAirHudSec.textContent = `${this.bike.airplaneTimer.toFixed(1)}s`;
    } else {
      this.elStagePill.classList.remove('hidden');
      this.elAirHudBar.classList.add('hidden');
    }

    if (this.combo >= 2 && this.state === 'playing') {
      this.elComboPill.classList.remove('hidden');
      this.elComboVal.textContent = `×${this.combo}`;
    } else {
      this.elComboPill.classList.add('hidden');
    }

    if (this.bike.hasShield) {
      this.elShieldWrap.classList.add('ready');
      this.elShieldFill.style.width = '100%';
      this.elShieldText.textContent = 'ON';
    } else {
      this.elShieldWrap.classList.remove('ready');
      this.elShieldFill.style.width = `${Math.round(this.shieldCharge)}%`;
      this.elShieldText.textContent = `${Math.round(this.shieldCharge)}%`;
    }

    this.elPadBulletAmmo.textContent = this.bulletAmmo;
    this.elPadBazookaAmmo.textContent = this.bazookaAmmo;
    this.btnBullet.classList.toggle('disabled-pad', this.bulletAmmo <= 0);
    this.btnBazooka.classList.toggle('disabled-pad', this.bazookaAmmo <= 0);

    if (!this.bike.isGrounded && !this.bike.isAirplaneMode() && this.state === 'playing') {
      const ratio = this.bike.getJumpHoldRatio();
      const dashOffset = 283 - 283 * Math.max(0.15, ratio);
      this.elJumpRingFill.style.strokeDashoffset = `${dashOffset.toFixed(1)}`;
      if (ratio >= 0.72) {
        this.elJumpRingFill.style.stroke = '#fde047';
        this.elJumpModeTag.textContent = 'MAX BOOST';
      } else if (ratio >= 0.32) {
        this.elJumpRingFill.style.stroke = '#34d399';
        this.elJumpModeTag.textContent = 'LONG JUMP';
      } else {
        this.elJumpRingFill.style.stroke = '#38bdf8';
        this.elJumpModeTag.textContent = 'SHORT HOP';
      }
    } else {
      this.elJumpRingFill.style.strokeDashoffset = '283';
      this.elJumpRingFill.style.stroke = '#38bdf8';
      this.elJumpModeTag.textContent = 'TAP · HOLD';
    }
  }

  update(dt) {
    this.road.update(dt, this.width, this.height);

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.state === 'menu') {
      this.bike.update(dt, 240, this.road, this.height);
      return;
    }

    if (this.state !== 'playing') {
      if (this.state === 'victory' && this.celebrationTimer > 0) {
        this.celebrationTimer -= dt;
        this.fireworkIntervalTimer -= dt;
        if (this.fireworkIntervalTimer <= 0) {
          this.fireworkIntervalTimer = 0.28;
          const cameraX = this.bike.worldX - this.width * this.bike.screenXRatio;
          const fwWx = cameraX + this.width * (0.15 + Math.random() * 0.7);
          const fwY = this.height * (0.14 + Math.random() * 0.44);
          const fwColors = ['#fde047', '#38bdf8', '#f472b6', '#34d399', '#fb923c'];
          this.effects.spawnExplosion(fwWx, fwY, fwColors[Math.floor(Math.random() * fwColors.length)], 28, true);
        }
      }
      this.effects.update(dt);
      if (this.shakeTime > 0) this.shakeTime -= dt;
      return;
    }

    if (this.bulletCooldown > 0) this.bulletCooldown -= dt;
    if (this.bazookaCooldown > 0) this.bazookaCooldown -= dt;
    if (this.shakeTime > 0) this.shakeTime -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.updateDifficultyAndSpeed(dt);
    if (this.state !== 'playing') return;

    this.bike.update(dt, this.speedPx, this.road, this.height);

    if (this.bike.justLanded) {
      window.soundManager.playLand();
      this.effects.spawnLandingSparks(this.bike.worldX, this.bike.y, this.bike.getSkin().primary);
    }

    const cameraX = this.bike.worldX - this.width * this.bike.screenXRatio;
    this.spawnWorldEntities(cameraX);

    // 1. Projectiles vs. Obstacles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(dt, this.speedPx);

      if (!proj.active) {
        this.projectiles.splice(i, 1);
        continue;
      }

      for (let j = this.obstacles.length - 1; j >= 0; j--) {
        const obs = this.obstacles[j];
        if (obs.destroyed) continue;

        if (proj.worldX + 10 >= obs.worldX && proj.worldX - 10 <= obs.worldX + obs.width) {
          proj.active = false;
          const isDestroyed = obs.takeDamage(proj.damage);
          const obsCenterWx = obs.worldX + obs.width * 0.5;
          const obsGroundY = this.road.getRoadY(obsCenterWx, this.height);
          const effectY = obs.isOverhead
            ? obsGroundY - obs.bottomClearance - Math.min(30, obs.height * 0.5)
            : obsGroundY - obs.height * 0.5;

          if (isDestroyed) {
            this.destroyedCount++;
            this.addFlowAndShield(2.2, 1);
            const isBazooka = proj.type === 'bazooka';
            window.soundManager.playExplosion(isBazooka);
            if (isBazooka) {
              this.hitstopTimer = 0.032;
              this.flashScreen('#f472b6', 0.24);
            }
            this.triggerShake(isBazooka ? 0.28 : 0.14, isBazooka ? 11 : 5);
            this.effects.spawnExplosion(
              obsCenterWx,
              effectY,
              isBazooka ? '#f472b6' : obs.color,
              isBazooka ? 32 : 18,
              isBazooka
            );
            this.effects.spawnFloatingText(
              obsCenterWx,
              effectY - 18,
              isBazooka ? 'NOVA BLAST!' : 'SHATTERED!',
              isBazooka ? '#f472b6' : '#fde047'
            );
            this.obstacles.splice(j, 1);
          } else {
            window.soundManager.playBulletHit(obs.hp);
            this.effects.spawnExplosion(proj.worldX, effectY, '#fbbf24', 7, false);
          }
          break;
        }
      }

      if (!proj.active) this.projectiles.splice(i, 1);
    }

    const bikeScreenPos = {
      sx: this.bike.worldX - cameraX,
      sy: this.bike.y - 11
    };

    // 2. Prism Shard collection (+3.3% Shield)
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.update(dt);
      const { sx, sy } = sh.getScreenPos(cameraX, this.road, this.height);
      const dist = Math.hypot(bikeScreenPos.sx - sx, bikeScreenPos.sy - sy);
      if (dist < (this.bike.isAirplaneMode() ? 64 : 33)) {
        this.addFlowAndShield(3.3, 1);
        window.soundManager.playShard(this.combo);
        this.effects.spawnExplosion(sh.worldX, sy, '#34d399', 6, false);
        this.shards.splice(i, 1);
        continue;
      }
      if (sx < -60) this.shards.splice(i, 1);
    }

    // 3. Weapon & Hyper-Jet Relic pickups
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.update(dt);
      const { sx, sy } = item.getScreenPos(cameraX, this.road, this.height);
      const dist = Math.hypot(bikeScreenPos.sx - sx, bikeScreenPos.sy - sy);

      if (dist < 40) {
        if (item.type === 'airplane') {
          window.soundManager.playPickup('airplane');
          this.bike.activateAirplane(7.0);
          this.hitstopTimer = 0.035;
          this.flashScreen('#fde047', 0.30);
          this.effects.spawnExplosion(item.worldX, sy, '#fde047', 28, true);
          this.showBanner('HYPER JET MODE', '7s INVINCIBLE FLIGHT', 'Auto-piloting through all hazards at supersonic speed!', '#fde047', 2400);
        } else if (item.type === 'bazooka') {
          window.soundManager.playPickup('bazooka');
          this.bazookaAmmo += 1;
          this.effects.spawnFloatingText(item.worldX, sy - 16, '+1 NOVA BAZOOKA', '#f472b6');
          this.effects.spawnExplosion(item.worldX, sy, '#f472b6', 14, false);
        } else {
          window.soundManager.playPickup('bullet');
          this.bulletAmmo += 5;
          this.effects.spawnFloatingText(item.worldX, sy - 16, '+5 PULSE AMMO', '#38bdf8');
          this.effects.spawnExplosion(item.worldX, sy, '#38bdf8', 14, false);
        }
        this.items.splice(i, 1);
        continue;
      }
      if (sx < -100) this.items.splice(i, 1);
    }

    // 4. Obstacle collision, Aegis Shield save, Hyper-Jet smash, & Style Flow bonuses
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.update(dt);

      if (this.bike.isInvincible()) {
        if (obs.worldX <= this.bike.worldX + 46 && obs.worldX + obs.width >= this.bike.worldX - 30) {
          this.destroyedCount++;
          this.addFlowAndShield(0, 1);
          window.soundManager.playExplosion(false);
          const obsCenterWx = obs.worldX + obs.width * 0.5;
          const obsGroundY = this.road.getRoadY(obsCenterWx, this.height);
          this.effects.spawnExplosion(obsCenterWx, obsGroundY - 24, '#fde047', 18, false);
          this.obstacles.splice(i, 1);
          continue;
        }
      } else if (obs.checkCollision(this.bike)) {
        if (this.bike.hasShield) {
          this.bike.hasShield = false;
          this.shieldCharge = 0;
          this.bike.postFlightShieldTimer = 1.4;
          this.hitstopTimer = 0.04;
          this.flashScreen('#34d399', 0.34);
          this.triggerShake(0.28, 10);
          window.soundManager.playShieldBreak();
          const obsCenterWx = obs.worldX + obs.width * 0.5;
          const obsGroundY = this.road.getRoadY(obsCenterWx, this.height);
          this.effects.spawnExplosion(obsCenterWx, obsGroundY - 24, '#34d399', 26, true);
          this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 44, 'SHIELD SAVED!', '#34d399');
          this.obstacles.splice(i, 1);
          continue;
        } else {
          this.triggerGameOver(obs, false);
          return;
        }
      }

      if (!obs.scoredPass && this.bike.worldX > obs.worldX + obs.width + 6) {
        obs.scoredPass = true;
        if (obs.isOverhead && this.bike.isGrounded) {
          this.addFlowAndShield(2.2, 1);
          window.soundManager.playNearMiss();
          this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 42, 'SLIPSTREAM', '#34d399');
        } else if (!obs.isOverhead && !this.bike.isAirplaneMode()) {
          this.addFlowAndShield(1.3, 1);
          if (this.combo > 0 && this.combo % 3 === 0) {
            window.soundManager.playNearMiss();
            this.effects.spawnFloatingText(this.bike.worldX, this.bike.y - 42, `CLEAN JUMP ×${this.combo}`, '#38bdf8');
          }
        }
      }

      if (obs.worldX + obs.width < cameraX - 120) {
        this.obstacles.splice(i, 1);
      }
    }

    this.effects.update(dt);
    this.updateHUD();
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const cameraX = this.bike.worldX - this.width * this.bike.screenXRatio;

    ctx.save();
    if (this.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    this.road.render(
      ctx,
      cameraX,
      this.width,
      this.height,
      this.bestAtRunStart,
      this.currentMeters,
      this.speedPx,
      this.bike.isAirplaneMode()
    );

    for (const sh of this.shards) {
      sh.render(ctx, cameraX, this.road, this.height);
    }

    for (const item of this.items) {
      item.render(ctx, cameraX, this.road, this.height);
    }

    for (const obs of this.obstacles) {
      obs.render(ctx, cameraX, this.road, this.height);
    }

    for (const proj of this.projectiles) {
      proj.render(ctx, cameraX, this.road, this.height);
    }

    this.bike.render(ctx, cameraX, this.road, this.height);
    this.effects.render(ctx, cameraX);

    ctx.restore();

    if (this.flashAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new Run2YouGame();
});
