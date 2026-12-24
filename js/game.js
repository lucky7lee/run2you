// RUN 2 YOU · Overdrive 메인 게임 엔진
// 레티나 고해상도 렌더링, 50단계(15분 완주) · 일반/고수(1.5×)/달인(2.25×), 프리즘 실드/콤보 플로우, 비행기 5회(7초 무적)

const MASTERY_TIERS = [
  { index: 0, id: 'normal', name: '일반', badge: '일반', obstacleMult: 1.0, color: '#38bdf8' },
  { index: 1, id: 'gosu', name: '고수', badge: '고수 1.5×', obstacleMult: 1.5, color: '#fb923c' },
  { index: 2, id: 'dalin', name: '달인', badge: '달인 2.25×', obstacleMult: 2.25, color: '#f472b6' }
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

    // 상태: 'menu' | 'playing' | 'paused' | 'gameover' | 'victory'
    this.state = 'menu';

    // 저장 데이터 로드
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

    // 콤보 플로우 & 에이지스 1회 방어 실드
    this.combo = 0;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.shieldCharge = 0;

    // 시작 무장: 총알 9발, 노바 바주카 1발
    this.bulletAmmo = 9;
    this.bazookaAmmo = 1;
    this.bulletCooldown = 0;
    this.bazookaCooldown = 0;

    this.level = 1;
    this.maxLevel = 50;
    this.speedPx = 310;
    this.currentBiomeId = 0;

    // 스폰 커서
    this.nextObstacleWx = 720;
    this.nextItemWx = 2600;
    this.nextShardClusterWx = 560;
    this.airplaneSpawnWxQueue = [];

    // 연출 타이머 (히트스톱, 화면 플래시, 흔들림, 폭죽)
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

    // 강제 가로 회전 버튼
    const btnForceLandscape = document.getElementById('btn-force-landscape');
    if (btnForceLandscape) {
      btnForceLandscape.addEventListener('click', () => {
        document.body.classList.add('force-landscape');
        this.tryLockLandscape();
        setTimeout(() => this.resize(), 80);
      });
    }

    // 스킨 선택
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

    // 등급(일반 / 고수 / 달인) 선택
    document.querySelectorAll('#tier-picker .tier-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.tier, 10) || 0;
        if (idx > this.unlockedTier) {
          const reqName = idx === 1 ? '일반' : '고수';
          this.showBanner('LOCKED TIER', `${reqName} 50단계 완주 시 해금됩니다`, '#fb923c', 1800);
          return;
        }
        this.tierIndex = idx;
        this.syncTitleSelectors();
        window.soundManager.playShard(idx + 4);
      });
    });

    // 가이드 시트 열기/닫기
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

    // 시작 / 재시작 / 타이틀 복귀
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

    // 50단계 완주 후 상위 등급 진출
    if (this.btnNextTier) {
      this.btnNextTier.addEventListener('click', () => {
        window.soundManager.init();
        if (this.tierIndex < MASTERY_TIERS.length - 1) {
          this.tierIndex++;
        }
        this.startGame();
      });
    }

    // 일시정지 / 재개
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.state === 'playing') this.pauseGame();
      else if (this.state === 'paused') this.resumeGame();
    });
    document.getElementById('btn-resume').addEventListener('click', () => this.resumeGame());
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      this.modalPause.classList.add('hidden');
      this.startGame();
    });

    // 좌우 컨트롤 전환
    const toggleHandLayout = () => {
      this.elTouchControls.classList.toggle('swapped');
    };
    document.getElementById('btn-swap-hand').addEventListener('click', toggleHandLayout);
    document.getElementById('btn-toggle-hand-modal').addEventListener('click', toggleHandLayout);

    // BGM & SFX 개별 토글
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

    // 캔버스 여백 터치 (점프 쪽 반화면 = 점프, 반대쪽 = 펄스 발사)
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

    // 키보드 보조 지원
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

  // 레티나 고해상도 DPR 대응 리사이즈
  resize() {
    const wrapper = document.getElementById('app-wrapper');
    const w = wrapper.clientWidth || window.innerWidth;
    const h = wrapper.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  // 15분(50레벨) 코스 중 비행기 변신 아이템(7초 무적) 5회 랜덤 배치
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

    // 시작 무장: 총알 9발, 바주카 1발
    this.bulletAmmo = 9;
    this.bazookaAmmo = 1;
    this.bulletCooldown = 0;
    this.bazookaCooldown = 0;

    this.level = 1;
    this.speedPx = 310;
    this.currentBiomeId = 0;

    this.nextObstacleWx = 760;
    this.nextItemWx = 2400 + Math.random() * 1800;
    this.nextShardClusterWx = 480;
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
      'SUNSET COAST · 15분 완주 챌린지',
      tier.color,
      2100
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

      // 다음 등급 영구 해금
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

    if (isFinalClear) {
      ribbon.classList.remove('hidden');
      if (this.tierIndex === 0) {
        ribbon.textContent = 'STAGE 50 CLEAR · 고수 등급 해금';
        eyebrowEl.textContent = 'CONGRATULATIONS';
        headingEl.textContent = 'NORMAL CLEAR!';
        headingEl.style.color = '#34d399';
        reasonEl.textContent = `15분 대장정을 완주했습니다! 이제 장애물이 1.5배로 늘어나는 "고수" 단계에 도전하세요.`;
        this.btnNextTier.textContent = '"고수" 단계로 도전하기 (장애물 1.5× · 1~50단계)';
        this.btnNextTier.classList.remove('hidden');
        retryBtn.textContent = '일반 다시 달리기';
      } else if (this.tierIndex === 1) {
        ribbon.textContent = 'MASTER CLEAR · 달인 등급 해금';
        eyebrowEl.textContent = 'UNSTOPPABLE RIDER';
        headingEl.textContent = '고수 정복 완료!';
        headingEl.style.color = '#fde047';
        reasonEl.textContent = `고수 50단계마저 돌파했습니다! 고수 대비 장애물 1.5배(총 2.25배)의 최종 "달인" 단계에 도전하세요.`;
        this.btnNextTier.textContent = '"달인" 단계로 도전하기 (고수 대비 장애물 1.5×)';
        this.btnNextTier.classList.remove('hidden');
        retryBtn.textContent = '고수 다시 달리기';
      } else {
        ribbon.textContent = 'GRAND MASTER · LEGEND';
        eyebrowEl.textContent = 'ULTIMATE VICTORY';
        headingEl.textContent = '달인 50단계 정복!';
        headingEl.style.color = '#f472b6';
        reasonEl.textContent = `일반·고수·달인 50단계를 모두 정복한 진정한 RUN 2 YOU 달인입니다!`;
        this.btnNextTier.classList.add('hidden');
        retryBtn.textContent = '달인 다시 달리기';
      }
    } else {
      this.btnNextTier.classList.add('hidden');
      retryBtn.textContent = '다시 질주하기';
      eyebrowEl.textContent = `${tier.badge} · ${this.formatTime(this.runTimeSeconds)}`;
      headingEl.textContent = 'CRASHED';
      headingEl.style.color = '#fb7185';

      if (isNewBest) {
        ribbon.textContent = 'NEW BEST RECORD';
        ribbon.classList.remove('hidden');
      } else {
        ribbon.classList.add('hidden');
      }

      if (obstacle) {
        if (obstacle.isTallOverhead) {
          reasonEl.textContent = `초고층 공중 장애물과 충돌했습니다. 점프하지 않고 밑으로 달려 통과하세요.`;
        } else if (obstacle.isOverhead) {
          reasonEl.textContent = `공중 장애물과 충돌했습니다. 밑으로 지나가거나 높게 점프해 뛰어넘으세요.`;
        } else {
          reasonEl.textContent = `${obstacle.label}에 충돌했습니다. 프리즘 조각을 모으면 1회 방어 실드가 충전됩니다.`;
        }
      } else {
        reasonEl.textContent = '장애물과 충돌했습니다.';
      }
    }

    document.getElementById('res-distance').textContent = `${this.currentMeters.toLocaleString()} m`;
    document.getElementById('res-best').textContent = `${this.bestMeters.toLocaleString()} m`;
    const kmh = Math.round(this.speedPx * 0.36);
    document.getElementById('res-level').textContent = `LV.${this.level}/50 · ${kmh}km/h`;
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
      this.showBanner(
        biomeChanged ? `NEW BIOME · ${tier.badge}` : `STAGE UP · ${tier.badge}`,
        `LEVEL ${String(this.level).padStart(2, '0')} / 50`,
        `${theme.sectorName} · ${theme.styleName}`,
        theme.mainColor,
        1900
      );
    }

    const targetSpeed = lvData.speedPx;
    this.speedPx += (targetSpeed - this.speedPx) * Math.min(1, dt * 2.5);

    // 고속 주행 시 전방 시야 자동 확장 (LV.1: 0.22 -> LV.50: 0.155)
    const speedRatio = Math.max(0, Math.min(1, (this.speedPx - 310) / 600));
    const targetScreenRatio = 0.22 - speedRatio * 0.065;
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
          `이전 최고 기록 ${this.bestAtRunStart.toLocaleString()}m 돌파`,
          '#fde047',
          2400
        );
      }
    }
  }

  spawnWorldEntities(cameraX) {
    const spawnHorizon = cameraX + this.width + 320;
    const tier = this.getCurrentTier();

    // 1. 장애물 스폰 (일반 1.0× -> 고수 1.5× -> 달인 2.25×)
    while (this.nextObstacleWx < spawnHorizon) {
      const specOrArray = this.pickObstacleSpecForLevel(this.level);
      const obs = new window.Obstacle(this.nextObstacleWx, specOrArray);
      this.obstacles.push(obs);

      // 지상 장애물 위에 매력적인 점프 궤적 프리즘 조각 아치 배치 (약 42% 확률)
      if (!obs.isOverhead && Math.random() < 0.42) {
        const count = obs.width > 100 ? 5 : 3;
        const span = Math.max(obs.width + 24, 90);
        const startX = obs.worldX + obs.width * 0.5 - span * 0.5;
        for (let k = 0; k < count; k++) {
          const t = count === 1 ? 0.5 : k / (count - 1);
          const arcH = obs.height + 24 + Math.sin(t * Math.PI) * 34;
          this.shards.push(new window.PrismShard(startX + t * span, arcH));
        }
      }

      const levelTightness = Math.max(110, 290 - this.level * 3.4);
      const normalBaseSpan = this.speedPx * 0.92 + obs.width + 210 + Math.random() * levelTightness;
      const scaledSpan = normalBaseSpan / tier.obstacleMult;
      const minPhysicalLandingGap = this.speedPx * 0.39 + obs.width + 46;
      this.nextObstacleWx += Math.max(minPhysicalLandingGap, scaledSpan);
    }

    // 2. 언덕 구간 독립 프리즘 조각 라인 (리듬감 & 실드 충전 유도)
    while (this.nextShardClusterWx < spawnHorizon) {
      const hasObsNearby = this.obstacles.some(
        (o) => Math.abs(o.worldX - this.nextShardClusterWx) < 120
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

    // 3. 15분 코스 중 비행기 변신 아이템(7초 무적) 5회 랜덤 출현
    while (this.airplaneSpawnWxQueue.length > 0 && this.airplaneSpawnWxQueue[0] < spawnHorizon) {
      const airplaneWx = this.airplaneSpawnWxQueue.shift();
      this.items.push(new window.WeaponItem(airplaneWx, 'airplane', 50));
    }

    // 4. 총알(+5) / 바주카(+1) 보급 오브 스폰 (전체 대비 10% 희귀 빈도)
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

  pickObstacleSpecForLevel(level) {
    if (level >= 2 && Math.random() < 0.24) {
      const overheadPool = ['overhead_drone', 'overhead_saw'];
      if (level >= 3) overheadPool.push('overhead_tall_laser');
      if (level >= 6) overheadPool.push('overhead_tall_monolith');
      return overheadPool[Math.floor(Math.random() * overheadPool.length)];
    }

    const clusterRoll = Math.random();
    const compactPool = ['short_spike', 'saw_blade'];
    if (level >= 2) compactPool.push('laser_hurdle');
    if (level >= 4) compactPool.push('medium_crate');

    if (level >= 4 && clusterRoll < Math.min(0.22, 0.08 + level * 0.003)) {
      const s1 = compactPool[Math.floor(Math.random() * Math.min(2, compactPool.length))];
      const s2 = compactPool[Math.floor(Math.random() * Math.min(2, compactPool.length))];
      const s3 = compactPool[Math.floor(Math.random() * Math.min(2, compactPool.length))];
      return [s1, s2, s3];
    }

    if (level >= 2 && clusterRoll < Math.min(0.46, 0.22 + level * 0.005)) {
      const s1 = compactPool[Math.floor(Math.random() * compactPool.length)];
      const s2 = compactPool[Math.floor(Math.random() * compactPool.length)];
      return [s1, s2];
    }

    const pool = ['short_spike', 'saw_blade'];
    if (level >= 2) pool.push('laser_hurdle');
    if (level >= 3) pool.push('medium_crate');
    if (level >= 5) pool.push('flame_geyser');
    if (level >= 7) pool.push('long_trench');
    if (level >= 10) pool.push('crystal_cluster');
    if (level >= 14) pool.push('tall_pylon');
    if (level >= 18) pool.push('spider_mech');
    if (level >= 24) pool.push('mega_fortress');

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

    // 최상단 초슬림 스테이지 진행 게이지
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

    // 비행기 무적 전용 바 전환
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

    // 콤보 필
    if (this.combo >= 2 && this.state === 'playing') {
      this.elComboPill.classList.remove('hidden');
      this.elComboVal.textContent = `×${this.combo}`;
    } else {
      this.elComboPill.classList.add('hidden');
    }

    // 실드 게이지
    if (this.bike.hasShield) {
      this.elShieldWrap.classList.add('ready');
      this.elShieldFill.style.width = '100%';
      this.elShieldText.textContent = 'ON';
    } else {
      this.elShieldWrap.classList.remove('ready');
      this.elShieldFill.style.width = `${Math.round(this.shieldCharge)}%`;
      this.elShieldText.textContent = `${Math.round(this.shieldCharge)}%`;
    }

    // 무기 버튼 탄약 표시
    this.elPadBulletAmmo.textContent = this.bulletAmmo;
    this.elPadBazookaAmmo.textContent = this.bazookaAmmo;
    this.btnBullet.classList.toggle('disabled-pad', this.bulletAmmo <= 0);
    this.btnBazooka.classList.toggle('disabled-pad', this.bazookaAmmo <= 0);

    // 원형 점프 충전 링 실시간 업데이트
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

    // 히트스톱 (임팩트 프레임 프리즈)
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

    // 착지 시 사운드 + 스파크 피드백
    if (this.bike.justLanded) {
      window.soundManager.playLand();
      this.effects.spawnLandingSparks(this.bike.worldX, this.bike.y, this.bike.getSkin().primary);
    }

    const cameraX = this.bike.worldX - this.width * this.bike.screenXRatio;
    this.spawnWorldEntities(cameraX);

    // 1. 발사체 이동 및 장애물 명중 판정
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

    // 2. 프리즘 조각 수집 판정 (콤보 + 실드 충전)
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.update(dt);
      const { sx, sy } = sh.getScreenPos(cameraX, this.road, this.height);
      const dist = Math.hypot(bikeScreenPos.sx - sx, bikeScreenPos.sy - sy);
      if (dist < (this.bike.isAirplaneMode() ? 64 : 32)) {
        this.addFlowAndShield(3.3, 1);
        window.soundManager.playShard(this.combo);
        this.effects.spawnExplosion(sh.worldX, sy, '#34d399', 6, false);
        this.shards.splice(i, 1);
        continue;
      }
      if (sx < -60) this.shards.splice(i, 1);
    }

    // 3. 무기 / 비행기 보급 오브 획득 판정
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
          this.showBanner('HYPER JET MODE', '7초 무적 자동 비행', '모든 장애물을 돌파하며 초음속 질주!', '#fde047', 2400);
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

    // 4. 장애물 충돌, 에이지스 실드 방어, 비행기 격파, 클린 점프/슬립스트림 보너스 판정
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
        // 에이지스 실드가 활성화되어 있으면 1회 충돌을 극적으로 방어!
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

      // 깔끔한 회피/슬립스트림 콤보 보너스 부여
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

    // 1. 대기 바이옴, 패럴랙스 배경 & 루미너스 에너지 리본 도로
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

    // 2. 프리즘 조각
    for (const sh of this.shards) {
      sh.render(ctx, cameraX, this.road, this.height);
    }

    // 3. 무기 & 비행기 보급 오브
    for (const item of this.items) {
      item.render(ctx, cameraX, this.road, this.height);
    }

    // 4. 장애물
    for (const obs of this.obstacles) {
      obs.render(ctx, cameraX, this.road, this.height);
    }

    // 5. 발사체
    for (const proj of this.projectiles) {
      proj.render(ctx, cameraX, this.road, this.height);
    }

    // 6. 주인공 바이크 & 라이더 (또는 하이퍼 제트 비행기)
    this.bike.render(ctx, cameraX, this.road, this.height);

    // 7. 스파크, 파편, 충격파, 플로팅 텍스트 VFX
    this.effects.render(ctx, cameraX);

    ctx.restore();

    // 8. 시네마틱 임팩트 스크린 플래시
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
