// 리디자인된 슈퍼바이크 & 사이버 라이더(4종 스킨 + 물리 스카프 + 서스펜션), 14종 모던 장애물, 프리즘 조각, 홀로그램 보급품 & VFX 모듈

const BIKE_SKINS = [
  {
    id: 0,
    name: 'Cyber Nova',
    primary: '#38bdf8',
    secondary: '#f472b6',
    visor: '#fef08a',
    bodyTop: '#1e293b',
    bodyBot: '#090f20',
    scarfStart: '#f472b6',
    scarfEnd: '#38bdf8'
  },
  {
    id: 1,
    name: 'Solar Flare',
    primary: '#fb923c',
    secondary: '#f43f5e',
    visor: '#ffffff',
    bodyTop: '#2a1622',
    bodyBot: '#100810',
    scarfStart: '#fde047',
    scarfEnd: '#f43f5e'
  },
  {
    id: 2,
    name: 'Aurora Mint',
    primary: '#34d399',
    secondary: '#22d3ee',
    visor: '#fef08a',
    bodyTop: '#102c36',
    bodyBot: '#06141b',
    scarfStart: '#a7f3d0',
    scarfEnd: '#38bdf8'
  },
  {
    id: 3,
    name: 'Royal Gold',
    primary: '#fbbf24',
    secondary: '#fde047',
    visor: '#38bdf8',
    bodyTop: '#2c2210',
    bodyBot: '#120d06',
    scarfStart: '#ffffff',
    scarfEnd: '#f59e0b'
  }
];

class NeonBike {
  constructor() {
    this.worldX = 120;
    this.screenXRatio = 0.21;
    this.y = 0;
    this.airHeight = 0;
    this.vy = 0;
    this.angle = 0;
    this.wheelRot = 0;
    this.animTimer = 0;

    // 스킨 인덱스
    this.skinIndex = 0;

    // 점프 물리 파라미터
    this.isGrounded = true;
    this.isHoldingJump = false;
    this.jumpHoldTime = 0;
    this.maxJumpHoldTime = 0.34;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    // 서스펜션 착지 탄성 & 스쿼시-스트레치
    this.squashY = 1;
    this.squashVel = 0;
    this.justLanded = false;

    // 비행기 무적 모드(7초) & 1회 충돌 방어 에이지스 실드
    this.airplaneTimer = 0;
    this.airplaneMaxDuration = 7.0;
    this.postFlightShieldTimer = 0;
    this.hasShield = false;

    this.scale = 0.64;
    this.width = 36;
    this.height = 20;

    this.trail = [];
    this.scarfPoints = [];
    this.muzzleFlashTimer = 0;
  }

  getSkin() {
    return BIKE_SKINS[this.skinIndex] || BIKE_SKINS[0];
  }

  setSkin(idx) {
    this.skinIndex = Math.max(0, Math.min(BIKE_SKINS.length - 1, idx));
  }

  reset(road, canvasHeight) {
    this.worldX = 120;
    this.airHeight = 0;
    this.y = road.getRoadY(this.worldX, canvasHeight);
    this.vy = 0;
    this.angle = 0;
    this.isGrounded = true;
    this.isHoldingJump = false;
    this.jumpHoldTime = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.squashY = 1;
    this.squashVel = 0;
    this.justLanded = false;
    this.airplaneTimer = 0;
    this.postFlightShieldTimer = 0;
    this.hasShield = false;
    this.animTimer = 0;
    this.trail = [];
    this.scarfPoints = [];
    this.muzzleFlashTimer = 0;
  }

  activateAirplane(durationSec = 7.0) {
    this.airplaneMaxDuration = durationSec;
    this.airplaneTimer = durationSec;
    this.isGrounded = false;
    this.isHoldingJump = false;
    this.jumpBufferTimer = 0;
  }

  isAirplaneMode() {
    return this.airplaneTimer > 0;
  }

  isInvincible() {
    return this.airplaneTimer > 0 || this.postFlightShieldTimer > 0;
  }

  requestJump() {
    if (this.isAirplaneMode()) return;
    this.jumpBufferTimer = 0.14;
    this.isHoldingJump = true;
  }

  releaseJump() {
    if (this.isHoldingJump) {
      this.isHoldingJump = false;
      // Snappy release cut: crisp short hop (~42px peak) cleanly clears spikes & saws
      if (!this.isGrounded && !this.isAirplaneMode() && this.vy > 110) {
        this.vy *= 0.50;
      }
    }
  }

  executeJump(road, canvasHeight) {
    const roadAngle = road.getRoadAngle(this.worldX, canvasHeight);
    const slopeBonus = roadAngle < 0 ? Math.abs(roadAngle) * 68 : 0;
    this.vy = 450 + slopeBonus;
    this.airHeight = 1;
    this.isGrounded = false;
    this.jumpHoldTime = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.squashY = 1.15;
    this.squashVel = 0;
    window.soundManager.playJump(false);
  }

  getJumpHoldRatio() {
    if (this.isGrounded || this.isAirplaneMode()) return 0;
    return Math.min(1, this.jumpHoldTime / this.maxJumpHoldTime);
  }

  update(dt, speedPx, road, canvasHeight) {
    this.animTimer += dt;
    this.justLanded = false;

    const effectiveSpeed = this.isAirplaneMode() ? speedPx * 1.32 : speedPx;
    this.worldX += effectiveSpeed * dt;
    this.wheelRot += (effectiveSpeed * dt) / 8.5;

    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.postFlightShieldTimer > 0) this.postFlightShieldTimer -= dt;

    // 스프링 서스펜션 복원 물리
    const springK = 190;
    const damping = 16;
    this.squashVel += ((1 - this.squashY) * springK - this.squashVel * damping) * dt;
    this.squashY += this.squashVel * dt;

    const groundY = road.getRoadY(this.worldX, canvasHeight);
    const groundAngle = road.getRoadAngle(this.worldX, canvasHeight);

    if (this.airplaneTimer > 0) {
      this.airplaneTimer -= dt;
      this.isGrounded = false;
      const targetCruiseHeight = 80 + Math.sin(this.worldX * 0.009) * 10;
      this.airHeight += (targetCruiseHeight - this.airHeight) * Math.min(1, dt * 6.5);
      this.vy = 0;
      const targetJetAngle = groundAngle * 0.55 + Math.cos(this.worldX * 0.009) * 0.07;
      this.angle += (targetJetAngle - this.angle) * Math.min(1, dt * 10);

      if (this.airplaneTimer <= 0) {
        this.airplaneTimer = 0;
        this.postFlightShieldTimer = 1.6;
      }
    } else {
      if (this.isGrounded) {
        this.coyoteTimer = 0.10;
      } else if (this.coyoteTimer > 0) {
        this.coyoteTimer -= dt;
      }

      if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) {
        this.executeJump(road, canvasHeight);
      }

      if (!this.isGrounded) {
        // Speed-scaled vertical time dilation: keeps exact jump height while making high-speed arcs tighter & snappier
        const speedNorm = Math.max(0, Math.min(1, (speedPx - 300) / 585));
        const vDt = dt * (1 + speedNorm * 0.28);

        if (this.isHoldingJump && this.jumpHoldTime < this.maxJumpHoldTime && this.vy > 0) {
          const prevHold = this.jumpHoldTime;
          this.jumpHoldTime += vDt;
          this.vy += 1160 * vDt;
          if (prevHold < 0.13 && this.jumpHoldTime >= 0.13) {
            window.soundManager.playJump(true);
          }
        }

        const gravity = this.vy > 0 ? 1520 : 1900;
        this.vy -= gravity * vDt;
        this.airHeight += this.vy * vDt;

        if (this.airHeight <= 0) {
          this.airHeight = 0;
          this.vy = 0;
          this.isGrounded = true;
          this.justLanded = true;
          this.angle = groundAngle;
          // 착지 서스펜션 눌림
          this.squashY = 0.80;
          this.squashVel = 0;
        } else {
          const targetAirAngle = groundAngle * 0.45 + Math.max(-0.42, Math.min(0.32, -this.vy * 0.00072 - 0.1));
          this.angle += (targetAirAngle - this.angle) * Math.min(1, dt * 10);
        }
      } else {
        this.airHeight = 0;
        this.vy = 0;
        this.angle += (groundAngle - this.angle) * Math.min(1, dt * 18);
      }
    }

    this.y = groundY - this.airHeight;

    // 1. 빛 리본 배기 궤적 저장
    this.trail.push({
      wx: this.worldX - 16,
      y: this.y - (this.isAirplaneMode() ? 2 : 7),
      alpha: 0.92,
      isAirplane: this.isAirplaneMode(),
      isLongJump: !this.isGrounded && this.jumpHoldTime > 0.12
    });
    if (this.trail.length > 22) this.trail.shift();
    for (const t of this.trail) t.alpha -= dt * 3.0;

    // 2. 물리 기반 라이더 스카프 리본 노드 업데이트
    const neckOffsetX = -2 * this.scale;
    const neckOffsetY = -27 * this.scale;
    const cosA = Math.cos(this.angle);
    const sinA = Math.sin(this.angle);
    const anchorWx = this.worldX + (neckOffsetX * cosA - neckOffsetY * sinA);
    const anchorY = this.y + (neckOffsetX * sinA + neckOffsetY * cosA);

    this.scarfPoints.unshift({
      wx: anchorWx,
      y: anchorY,
      wave: Math.sin(this.animTimer * 18) * 1.4
    });
    if (this.scarfPoints.length > 10) this.scarfPoints.pop();
    for (let i = 1; i < this.scarfPoints.length; i++) {
      this.scarfPoints[i].y += Math.sin(this.animTimer * 20 - i * 0.85) * 18 * dt;
    }
  }

  render(ctx, cameraX, road, canvasHeight) {
    const sx = this.worldX - cameraX;
    const sy = this.y;
    const skin = this.getSkin();

    // 1. 공중 점프 시 미니멀 광선 착지 가이드
    if (!this.isGrounded && !this.isAirplaneMode()) {
      ctx.save();
      const groundY = road.getRoadY(this.worldX, canvasHeight);
      const guideGrad = ctx.createLinearGradient(sx, sy, sx, groundY);
      guideGrad.addColorStop(0, 'rgba(255,255,255,0)');
      guideGrad.addColorStop(1, this.jumpHoldTime > 0.12 ? 'rgba(52, 211, 153, 0.5)' : 'rgba(56, 189, 248, 0.4)');
      ctx.strokeStyle = guideGrad;
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, groundY);
      ctx.stroke();

      // 착지 지점 빛 링
      ctx.setLineDash([]);
      ctx.fillStyle = this.jumpHoldTime > 0.12 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(56, 189, 248, 0.4)';
      ctx.beginPath();
      ctx.ellipse(sx, groundY, 10, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 부드러운 에너지 리본 트레일
    if (this.trail.length > 2) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];
        if (p1.alpha <= 0) continue;
        const ratio = i / this.trail.length;
        ctx.beginPath();
        ctx.moveTo(p0.wx - cameraX, p0.y);
        ctx.lineTo(p1.wx - cameraX, p1.y);
        ctx.globalAlpha = Math.max(0, p1.alpha * 0.72);
        if (p1.isAirplane) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.5 + ratio * 5.5;
        } else {
          ctx.strokeStyle = p1.isLongJump ? '#34d399' : skin.primary;
          ctx.lineWidth = 1 + ratio * (p1.isLongJump ? 4.2 : 2.8);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. 하이퍼 제트 비행기 모드
    if (this.isAirplaneMode()) {
      this.renderAirplane(ctx, sx, sy);
      return;
    }

    // 4. 물리 시뮬레이션 흐르는 에너지 스카프 (오토바이 본체 뒤쪽에 렌더링)
    if (this.scarfPoints.length > 2) {
      ctx.save();
      const first = this.scarfPoints[0];
      const last = this.scarfPoints[this.scarfPoints.length - 1];
      const sg = ctx.createLinearGradient(first.wx - cameraX, first.y, last.wx - cameraX, last.y);
      sg.addColorStop(0, skin.scarfStart);
      sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = skin.scarfStart;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let i = 0; i < this.scarfPoints.length; i++) {
        const sp = this.scarfPoints[i];
        const px = sp.wx - cameraX;
        if (i === 0) ctx.moveTo(px, sp.y);
        else ctx.lineTo(px, sp.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. 조각된 모던 사이버 슈퍼바이크 & 라이더 본체
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.angle);

    // 1회 충돌 방어 에이지스 실드 또는 비행 후 임시 보호막
    if (this.hasShield || this.postFlightShieldTimer > 0) {
      const shieldColor = this.postFlightShieldTimer > 0 ? '#fde047' : '#34d399';
      const pulse = 0.8 + Math.sin(this.animTimer * 8) * 0.2;
      ctx.save();
      ctx.strokeStyle = shieldColor;
      ctx.fillStyle = shieldColor === '#34d399' ? 'rgba(52, 211, 153, 0.10)' : 'rgba(253, 224, 71, 0.12)';
      ctx.globalAlpha = 0.72 * pulse;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -13, 27, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 서스펜션 스쿼시/스트레치 적용 (지면에 닿은 바퀴 축 기준으로 자연스럽게 눌림)
    const squashX = 1 + (1 - this.squashY) * 0.45;
    ctx.scale(this.scale * squashX, this.scale * this.squashY);

    const wheelRadius = 11.5;
    const rearWheelX = -20;
    const frontWheelX = 21;
    const wheelY = -wheelRadius;

    // 헤드라이트 볼류메트릭 광원 콘
    const beamGrad = ctx.createLinearGradient(frontWheelX + 4, wheelY - 14, frontWheelX + 115, wheelY - 6);
    beamGrad.addColorStop(0, skin.primary + '70');
    beamGrad.addColorStop(0.4, skin.primary + '1f');
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(frontWheelX + 4, wheelY - 17);
    ctx.lineTo(frontWheelX + 115, wheelY - 35);
    ctx.lineTo(frontWheelX + 115, wheelY + 6);
    ctx.closePath();
    ctx.fill();

    // 앞뒤 허브리스 네온 터빈 휠
    this.drawModernWheel(ctx, rearWheelX, wheelY, wheelRadius, skin, false);
    this.drawModernWheel(ctx, frontWheelX, wheelY, wheelRadius, skin, true);

    // 차체 메탈릭 에어로 페어링 (다층 그라데이션 + 스페큘러 하이라이트)
    ctx.save();
    const cowlGrad = ctx.createLinearGradient(0, wheelY - 26, 0, wheelY - 2);
    cowlGrad.addColorStop(0, skin.bodyTop);
    cowlGrad.addColorStop(1, skin.bodyBot);

    ctx.fillStyle = cowlGrad;
    ctx.strokeStyle = skin.primary;
    ctx.shadowColor = skin.primary;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(rearWheelX + 2, wheelY - 1);
    ctx.lineTo(-5, wheelY - 5);
    ctx.lineTo(10, wheelY - 5);
    ctx.lineTo(frontWheelX - 1, wheelY - 1);
    ctx.lineTo(19, wheelY - 13);
    ctx.lineTo(25, wheelY - 17); // 날렵한 에어로 노즈
    ctx.quadraticCurveTo(18, wheelY - 25, 11, wheelY - 23); // 윈드실드
    ctx.lineTo(2, wheelY - 21); // 연료 탱크 라인
    ctx.lineTo(-9, wheelY - 17); // 시트
    ctx.lineTo(-19, wheelY - 22); // 치솟은 테일 스포일러
    ctx.lineTo(-24, wheelY - 17);
    ctx.lineTo(-13, wheelY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 상단 스페큘러 라이트 엣지 (매끈한 유광 바디 느낌)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(23, wheelY - 17);
    ctx.quadraticCurveTo(17, wheelY - 23.5, 11, wheelY - 22);
    ctx.lineTo(3, wheelY - 20);
    ctx.stroke();

    // 사이드 액센트 에너지 스트라이프 & 엔진 코어
    const corePulse = 0.75 + Math.sin(this.animTimer * 12) * 0.25;
    ctx.fillStyle = skin.secondary;
    ctx.shadowColor = skin.secondary;
    ctx.shadowBlur = 10 * corePulse;
    ctx.beginPath();
    ctx.roundRect(-5, wheelY - 14, 13, 4.5, 2.2);
    ctx.fill();

    // 리어 테일램프
    ctx.fillStyle = '#fb7185';
    ctx.shadowColor = '#fb7185';
    ctx.shadowBlur = 8;
    ctx.fillRect(-23, wheelY - 19.5, 4.5, 2.2);
    ctx.restore();

    // 스타일리시 풀-턱 레이서 캐릭터 (조각된 자켓 실루엣 + 헬멧 + 바이저)
    ctx.save();
    // 1) 다리 & 부츠
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = skin.primary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, wheelY - 17);
    ctx.lineTo(0, wheelY - 14);
    ctx.lineTo(-7, wheelY - 6);
    ctx.lineTo(-12, wheelY - 7);
    ctx.lineTo(-6, wheelY - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2) 에어로 레이싱 자켓 몸통 (실루엣 폴리곤)
    const jacketGrad = ctx.createLinearGradient(-12, wheelY - 28, 6, wheelY - 15);
    jacketGrad.addColorStop(0, '#334155');
    jacketGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = jacketGrad;
    ctx.strokeStyle = skin.secondary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, wheelY - 17);
    ctx.quadraticCurveTo(-5, wheelY - 27, 5, wheelY - 24);
    ctx.lineTo(7, wheelY - 19);
    ctx.lineTo(-6, wheelY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 척추 발광 라인
    ctx.strokeStyle = skin.primary;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, wheelY - 19);
    ctx.quadraticCurveTo(-3, wheelY - 24.5, 3, wheelY - 22.5);
    ctx.stroke();

    // 3) 팔 & 핸들 그립
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, wheelY - 22);
    ctx.lineTo(9, wheelY - 17.5);
    ctx.lineTo(14, wheelY - 19);
    ctx.stroke();

    // 4) 모던 에어로 풀페이스 헬멧 + 곡선 글로잉 바이저
    const hx = 4.5;
    const hy = wheelY - 29.5;
    ctx.fillStyle = '#090f20';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - 6.5, hy + 2.5);
    ctx.quadraticCurveTo(hx - 7.5, hy - 5.5, hx + 1, hy - 6.5);
    ctx.quadraticCurveTo(hx + 7.5, hy - 6, hx + 7.2, hy + 1.5);
    ctx.lineTo(hx + 3, hy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 글로잉 바이저
    ctx.fillStyle = skin.visor;
    ctx.shadowColor = skin.visor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(hx + 1.5, hy - 3.2);
    ctx.quadraticCurveTo(hx + 6.5, hy - 3.0, hx + 6.8, hy + 0.4);
    ctx.lineTo(hx + 2.2, hy + 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 총구 발사 섬광
    if (this.muzzleFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(frontWheelX + 7, wheelY - 16);
      ctx.lineTo(frontWheelX + 30, wheelY - 21);
      ctx.lineTo(frontWheelX + 22, wheelY - 15);
      ctx.lineTo(frontWheelX + 32, wheelY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // 세련된 하이퍼 스텔스 제트 비행기 (7초 무적 변신)
  renderAirplane(ctx, sx, sy) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.angle);

    // 1. 음속 마하 충격 원뿔 (Mach Cone Glow)
    ctx.save();
    const coneGrad = ctx.createLinearGradient(34, 0, -28, 0);
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    coneGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.strokeStyle = coneGrad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(38, -2, -22, 22);
    ctx.stroke();
    ctx.restore();

    // 2. 트윈 플라즈마 애프터버너
    const jetLen = 20 + Math.random() * 14;
    const flameGrad = ctx.createLinearGradient(-20, 0, -20 - jetLen, 0);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.35, '#fde047');
    flameGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(-20 - jetLen, -2);
    ctx.lineTo(-20, 2);
    ctx.closePath();
    ctx.fill();

    // 3. 스텔스 델타 기체 본체
    const bodyGrad = ctx.createLinearGradient(0, -18, 0, 14);
    bodyGrad.addColorStop(0, '#f8fafc');
    bodyGrad.addColorStop(0.55, '#38bdf8');
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#fde047';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(32, -2);
    ctx.lineTo(10, -8);
    ctx.lineTo(-10, -20);
    ctx.lineTo(-22, -18);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-24, -4);
    ctx.lineTo(-24, 2);
    ctx.lineTo(-10, 5);
    ctx.lineTo(-18, 15);
    ctx.lineTo(-4, 13);
    ctx.lineTo(12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. 골드 글래스 조종석 캐노피
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(9, -4.5, 8.5, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawModernWheel(ctx, x, y, r, skin, isFront) {
    ctx.save();
    ctx.translate(x, y);

    // 캘리퍼
    ctx.strokeStyle = skin.secondary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, isFront ? Math.PI * 0.75 : Math.PI * 1.55, isFront ? Math.PI * 1.15 : Math.PI * 1.95);
    ctx.stroke();

    ctx.rotate(this.wheelRot);

    // 다크 러버 타이어 외곽
    ctx.strokeStyle = '#060a14';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 발광 네온 림
    ctx.strokeStyle = skin.primary;
    ctx.shadowColor = skin.primary;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 회전하는 에어로 블레이드 아크 (속도감 극대화)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, a, a + 0.65);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// 10 Ground Obstacles + 4 Overhead Obstacles (2 Low pass/vault + 2 Tall underpass-only, 40px headroom clearance)
const OBSTACLE_TYPES = {
  short_spike: {
    key: 'short_spike',
    label: 'Plasma Spikes',
    width: 38,
    height: 29,
    color: '#fb7185',
    core: '#f43f5e',
    isOverhead: false
  },
  saw_blade: {
    key: 'saw_blade',
    label: 'Rotary Saw',
    width: 42,
    height: 32,
    color: '#fb923c',
    core: '#f43f5e',
    isOverhead: false
  },
  laser_hurdle: {
    key: 'laser_hurdle',
    label: 'Laser Hurdle',
    width: 58,
    height: 35,
    color: '#f43f5e',
    core: '#fda4af',
    isOverhead: false
  },
  medium_crate: {
    key: 'medium_crate',
    label: 'Obsidian Barricade',
    width: 68,
    height: 34,
    color: '#fb7185',
    core: '#fb923c',
    isOverhead: false
  },
  flame_geyser: {
    key: 'flame_geyser',
    label: 'Thermal Vent',
    width: 76,
    height: 38,
    color: '#fb923c',
    core: '#fef08a',
    isOverhead: false
  },
  long_trench: {
    key: 'long_trench',
    label: 'Spike Trench',
    width: 126,
    height: 30,
    color: '#f43f5e',
    core: '#fb7185',
    isOverhead: false
  },
  crystal_cluster: {
    key: 'crystal_cluster',
    label: 'Crimson Crystals',
    width: 134,
    height: 36,
    color: '#f43f5e',
    core: '#fda4af',
    isOverhead: false
  },
  tall_pylon: {
    key: 'tall_pylon',
    label: 'Arc Tesla Coil',
    width: 46,
    height: 52,
    color: '#fb7185',
    core: '#fde047',
    isOverhead: false
  },
  spider_mech: {
    key: 'spider_mech',
    label: 'Sentry Turret',
    width: 94,
    height: 42,
    color: '#fb923c',
    core: '#f43f5e',
    isOverhead: false
  },
  mega_fortress: {
    key: 'mega_fortress',
    label: 'Obsidian Fortress',
    width: 160,
    height: 40,
    color: '#f43f5e',
    core: '#fb923c',
    isOverhead: false
  },

  // Overhead Hazards — 40px headroom clearance so grounded riders never clip their helmet
  overhead_drone: {
    key: 'overhead_drone',
    label: 'Hover Drone',
    width: 52,
    height: 22,
    bottomClearance: 40,
    color: '#fb923c',
    core: '#fef08a',
    isOverhead: true,
    isTallOverhead: false
  },
  overhead_saw: {
    key: 'overhead_saw',
    label: 'Aerial Twin-Saw',
    width: 56,
    height: 23,
    bottomClearance: 40,
    color: '#fbbf24',
    core: '#fb7185',
    isOverhead: true,
    isTallOverhead: false
  },
  overhead_tall_laser: {
    key: 'overhead_tall_laser',
    label: 'Orbital Laser Gate',
    width: 62,
    height: 170,
    bottomClearance: 40,
    color: '#f43f5e',
    core: '#fda4af',
    isOverhead: true,
    isTallOverhead: true
  },
  overhead_tall_monolith: {
    key: 'overhead_tall_monolith',
    label: 'Sky Monolith',
    width: 74,
    height: 176,
    bottomClearance: 40,
    color: '#fb7185',
    core: '#f43f5e',
    isOverhead: true,
    isTallOverhead: true
  }
};

class Obstacle {
  constructor(worldX, typeOrSubTypes) {
    const subKeys = Array.isArray(typeOrSubTypes) ? typeOrSubTypes : [typeOrSubTypes];
    this.subSpecs = subKeys.map((k) => OBSTACLE_TYPES[k] || OBSTACLE_TYPES.short_spike);
    this.clusterCount = this.subSpecs.length;

    const first = this.subSpecs[0];
    this.worldX = worldX;
    this.typeKey = first.key;
    this.isOverhead = Boolean(first.isOverhead);
    this.isTallOverhead = Boolean(first.isTallOverhead);
    this.bottomClearance = first.bottomClearance || 0;

    this.width = this.subSpecs.reduce((sum, s) => sum + s.width, 0);
    this.height = Math.max(...this.subSpecs.map((s) => s.height));
    this.color = first.color;
    this.core = first.core || '#ffffff';
    this.label = first.label;

    this.maxHp = 3;
    this.hp = 3;
    this.hitFlashTimer = 0;
    this.animTimer = Math.random() * 10;
    this.destroyed = false;
    this.scoredPass = false; // 회피/슬립스트림 콤보 보너스 체크용
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.12;
    if (this.hp <= 0) this.destroyed = true;
    return this.destroyed;
  }

  update(dt) {
    this.animTimer += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
  }

  checkCollision(bike) {
    const bikeHalfW = 10;
    const bikeLeft = bike.worldX - bikeHalfW;
    const bikeRight = bike.worldX + bikeHalfW;
    const obsLeft = this.worldX + 3;
    const obsRight = this.worldX + this.width - 3;

    if (bikeRight < obsLeft || bikeLeft > obsRight) return false;

    if (this.isOverhead) {
      // 바이크가 땅을 달릴 때(airHeight == 0)는 40px 통로로 여유 있게 통과.
      // 점프로 머리(약 25px)가 40px 구역에 닿는 높이(airHeight >= 14)부터 충돌!
      // 낮은 공중 장애물(topLimit ~ 62px)은 더 높이 점프하면 위로 완전 통과!
      // 초고층 공중 장애물(topLimit ~ 216px)은 점프 시 무조건 충돌!
      const bottomLimit = 14;
      const topLimit = this.bottomClearance + this.height;
      return bike.airHeight >= bottomLimit && bike.airHeight <= topLimit;
    }

    return bike.airHeight < this.height - 5;
  }

  // 세련된 옵시디언 메탈릭 + 코랄 글로우 베이스 (구식 노란 빗금 제거!)
  drawModernAnchorBase(ctx, sx, groundY, width) {
    ctx.save();
    ctx.fillStyle = '#0f0a18';
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(sx - 1, groundY - 4.5, width + 2, 5, 2.5);
    ctx.fill();
    ctx.stroke();

    // 중앙 위험 발광 슬릿
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(sx + 6, groundY - 3, Math.max(4, width - 12), 1.6);
    ctx.restore();
  }

  renderSingleGroundShape(ctx, spec, subWorldX, cameraX, road, canvasHeight) {
    const sx = subWorldX - cameraX;
    const w = spec.width;
    const h = spec.height;
    const centerWx = subWorldX + w * 0.5;
    const centerGroundY = road.getRoadY(centerWx, canvasHeight);
    const isHit = this.hitFlashTimer > 0;

    const bodyGrad = ctx.createLinearGradient(sx, centerGroundY - h, sx, centerGroundY);
    bodyGrad.addColorStop(0, isHit ? '#ffffff' : '#2e162c');
    bodyGrad.addColorStop(1, isHit ? '#fda4af' : '#110918');

    ctx.strokeStyle = isHit ? '#ffffff' : spec.color;
    ctx.fillStyle = bodyGrad;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = isHit ? 18 : 8;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';

    if (spec.key === 'short_spike') {
      // 모던 크리스탈 에너지 스파이크 (좌우 면 명암 분할)
      const count = 2;
      const stepW = w / count;
      for (let i = 0; i < count; i++) {
        const wx1 = subWorldX + i * stepW;
        const wxMid = wx1 + stepW * 0.5;
        const wx2 = wx1 + stepW;
        const x1 = wx1 - cameraX;
        const xm = wxMid - cameraX;
        const x2 = wx2 - cameraX;
        const y1 = road.getRoadY(wx1, canvasHeight);
        const ym = road.getRoadY(wxMid, canvasHeight) - h;
        const y2 = road.getRoadY(wx2, canvasHeight);

        ctx.beginPath();
        ctx.moveTo(x1 + 1, y1);
        ctx.lineTo(xm, ym);
        ctx.lineTo(x2 - 1, y2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 밝은 반사 패싯
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.moveTo(xm, ym + 2);
        ctx.lineTo(x2 - 3, y2 - 2);
        ctx.lineTo(xm, y1 - 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (spec.key === 'saw_blade') {
      const cx = sx + w * 0.5;
      const cy = centerGroundY - h * 0.44;
      const r = h * 0.52;
      const teeth = 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.animTimer * 8);
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.66;
        const a = (i * Math.PI) / teeth;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = spec.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (spec.key === 'laser_hurdle') {
      const leftY = road.getRoadY(subWorldX + 4, canvasHeight);
      const rightY = road.getRoadY(subWorldX + w - 4, canvasHeight);
      ctx.beginPath();
      ctx.roundRect(sx, leftY - h, 8, h, 3);
      ctx.roundRect(sx + w - 8, rightY - h, 8, h, 3);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.4;
      for (let b = 1; b <= 3; b++) {
        const hRatio = (b / 4) * h;
        const jitter = Math.sin(this.animTimer * 26 + b * 2) * 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + 8, leftY - hRatio);
        ctx.lineTo(sx + w * 0.5, (leftY + rightY) * 0.5 - hRatio + jitter);
        ctx.lineTo(sx + w - 8, rightY - hRatio);
        ctx.stroke();
      }
      ctx.restore();
    } else if (spec.key === 'medium_crate') {
      const boxes = 2;
      const bw = w / boxes;
      for (let i = 0; i < boxes; i++) {
        const bx = subWorldX + i * bw;
        const by = road.getRoadY(bx + bw * 0.5, canvasHeight);
        const rx = bx - cameraX + 2;
        const ry = by - h;
        const rw = bw - 4;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, h, 5);
        ctx.fill();
        ctx.stroke();

        // 중앙 다이아몬드 코어
        ctx.save();
        ctx.fillStyle = spec.core;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(rx + rw * 0.5, ry + 8);
        ctx.lineTo(rx + rw - 8, ry + h * 0.5);
        ctx.lineTo(rx + rw * 0.5, ry + h - 8);
        ctx.lineTo(rx + 8, ry + h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (spec.key === 'flame_geyser') {
      const nozzles = 3;
      const nw = w / nozzles;
      for (let i = 0; i < nozzles; i++) {
        const nx = sx + i * nw + nw * 0.5;
        const ny = road.getRoadY(subWorldX + (i + 0.5) * nw, canvasHeight);
        const flameH = h * (0.82 + Math.sin(this.animTimer * 16 + i * 2) * 0.18);
        const fGrad = ctx.createLinearGradient(nx, ny - flameH, nx, ny);
        fGrad.addColorStop(0, '#fef08a');
        fGrad.addColorStop(0.5, '#fb923c');
        fGrad.addColorStop(1, '#f43f5e');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(nx - nw * 0.34, ny - 4);
        ctx.quadraticCurveTo(nx - nw * 0.18, ny - flameH * 0.65, nx, ny - flameH);
        ctx.quadraticCurveTo(nx + nw * 0.18, ny - flameH * 0.65, nx + nw * 0.34, ny - 4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (spec.key === 'long_trench') {
      const spikes = 6;
      const stepW = w / spikes;
      ctx.beginPath();
      ctx.moveTo(sx, road.getRoadY(subWorldX, canvasHeight));
      for (let i = 0; i < spikes; i++) {
        const wxMid = subWorldX + (i + 0.5) * stepW;
        const wxEnd = subWorldX + (i + 1) * stepW;
        ctx.lineTo(wxMid - cameraX, road.getRoadY(wxMid, canvasHeight) - h);
        ctx.lineTo(wxEnd - cameraX, road.getRoadY(wxEnd, canvasHeight));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spec.key === 'crystal_cluster') {
      const peaks = [0.72, 1.0, 0.65, 0.94, 0.78];
      const pw = w / peaks.length;
      for (let i = 0; i < peaks.length; i++) {
        const wx = subWorldX + (i + 0.5) * pw;
        const gy = road.getRoadY(wx, canvasHeight);
        const px = wx - cameraX;
        const ph = h * peaks[i];
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.45, gy);
        ctx.lineTo(px - pw * 0.22, gy - ph * 0.82);
        ctx.lineTo(px + pw * 0.06, gy - ph);
        ctx.lineTo(px + pw * 0.45, gy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (spec.key === 'tall_pylon') {
      const by = centerGroundY;
      const rx = sx + 9;
      const rw = w - 18;
      const ry = by - h;
      ctx.beginPath();
      ctx.roundRect(rx, ry + 12, rw, h - 12, 4);
      ctx.fill();
      ctx.stroke();

      // 고압 테슬라 코일 링
      for (let o = 20; o < h - 12; o += 11) {
        ctx.beginPath();
        ctx.moveTo(rx - 4, by - o);
        ctx.lineTo(rx + rw + 4, by - o);
        ctx.stroke();
      }

      // 상단 빛나는 플라즈마 오브
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(sx + w * 0.5, ry + 8, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.key === 'spider_mech') {
      const cx = sx + w * 0.5;
      const cy = centerGroundY - h * 0.56;
      ctx.beginPath();
      for (const off of [-0.42, -0.2, 0.2, 0.42]) {
        const footX = cx + w * off;
        const kneeX = cx + w * (off * 0.65);
        const footY = road.getRoadY(subWorldX + w * (0.5 + off), canvasHeight);
        ctx.moveTo(cx, cy);
        ctx.lineTo(kneeX, cy - 10);
        ctx.lineTo(footX, footY);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 14, Math.PI, 0);
      ctx.lineTo(cx + 17, cy + 5);
      ctx.lineTo(cx - 17, cy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 센서 아이
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const segs = 4;
      const sw = w / segs;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const wx = subWorldX + i * sw;
        const gy = road.getRoadY(wx, canvasHeight);
        if (i === 0) ctx.moveTo(wx - cameraX, gy);
        else ctx.lineTo(wx - cameraX, gy);
      }
      for (let i = segs; i >= 0; i--) {
        const wx = subWorldX + i * sw;
        const gy = road.getRoadY(wx, canvasHeight) - h - (i % 2 === 1 ? 6 : 0);
        ctx.lineTo(wx - cameraX, gy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  renderOverheadObstacle(ctx, sx, centerGroundY) {
    const bottomY = centerGroundY - this.bottomClearance;
    const topY = bottomY - this.height;
    const cx = sx + this.width * 0.5;
    const cy = (bottomY + topY) * 0.5;
    const isHit = this.hitFlashTimer > 0;

    ctx.save();

    // 도로 표면의 세련된 안전 통과 빛 가이드 라인
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, centerGroundY - 2.5);
    ctx.lineTo(sx + this.width, centerGroundY - 2.5);
    ctx.stroke();
    ctx.setLineDash([]);

    const bodyGrad = ctx.createLinearGradient(sx, topY, sx, bottomY);
    bodyGrad.addColorStop(0, isHit ? '#ffffff' : '#2a1226');
    bodyGrad.addColorStop(1, isHit ? '#fda4af' : '#130816');

    ctx.strokeStyle = isHit ? '#ffffff' : this.color;
    ctx.fillStyle = bodyGrad;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.0;

    if (this.typeKey === 'overhead_drone') {
      // 매끈한 유선형 스캐너 호버 드론 (밑으로 통과 / 위로 점프 모두 가능)
      ctx.beginPath();
      ctx.roundRect(sx + 4, topY + 2, this.width - 8, this.height - 6, 9);
      ctx.fill();
      ctx.stroke();

      // 중앙 스캐너 글로우 렌즈
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy - 2.5, 20, 4, 2);
      ctx.fill();

      // 하단 미니 에너지 스파이크
      const spikes = 3;
      const sw = (this.width - 14) / spikes;
      ctx.beginPath();
      for (let i = 0; i < spikes; i++) {
        const x1 = sx + 7 + i * sw;
        ctx.moveTo(x1, bottomY - 4);
        ctx.lineTo(x1 + sw * 0.5, bottomY + 1);
        ctx.lineTo(x1 + sw, bottomY - 4);
      }
      ctx.stroke();
    } else if (this.typeKey === 'overhead_saw') {
      // 공중 트윈 플라즈마 링 톱날
      const saws = 2;
      const sw = this.width / saws;
      // 연결 바
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.5, cy);
      ctx.lineTo(sx + this.width - sw * 0.5, cy);
      ctx.stroke();

      for (let s = 0; s < saws; s++) {
        const scx = sx + (s + 0.5) * sw;
        const r = 11.5;
        ctx.save();
        ctx.translate(scx, cy);
        ctx.rotate(-this.animTimer * 9);
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const rad = i % 2 === 0 ? r : r * 0.62;
          const a = (i * Math.PI) / 6;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.typeKey === 'overhead_tall_laser') {
      // 하늘 높이 솟아오른 오비탈 레이저 커튼 (점프 금지 · 그냥 통과!)
      ctx.beginPath();
      ctx.roundRect(sx, topY, 9, this.height, 3);
      ctx.roundRect(sx + this.width - 9, topY, 9, this.height, 3);
      ctx.roundRect(sx, bottomY - 9, this.width, 9, 4);
      ctx.fill();
      ctx.stroke();

      // 고압 수평 레이저 그리드
      ctx.save();
      ctx.strokeStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.0;
      for (let y = bottomY - 22; y >= topY + 12; y -= 19) {
        const jitter = Math.sin(this.animTimer * 22 + y) * 2;
        ctx.beginPath();
        ctx.moveTo(sx + 9, y);
        ctx.lineTo(cx, y + jitter);
        ctx.lineTo(sx + this.width - 9, y);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // 초고층 옵시디언 공중 모놀리스
      ctx.beginPath();
      ctx.roundRect(sx + 6, topY, this.width - 12, this.height, 6);
      ctx.fill();
      ctx.stroke();

      // 세련된 내부 에너지 다이아몬드 패턴
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let y = bottomY - 12; y > topY + 26; y -= 32) {
        ctx.moveTo(cx, y);
        ctx.lineTo(sx + this.width - 12, y - 14);
        ctx.lineTo(cx, y - 28);
        ctx.lineTo(sx + 12, y - 14);
        ctx.closePath();
      }
      ctx.stroke();
    }

    // 깔끔한 미니멀 3칸 HP 필 (텍스트 없음)
    this.renderHpPips(ctx, cx, this.isTallOverhead ? bottomY - 18 : topY - 10);
    ctx.restore();
  }

  renderHpPips(ctx, centerX, y) {
    const pipW = 9;
    const pipH = 3.6;
    const gap = 3;
    const totalW = this.maxHp * pipW + (this.maxHp - 1) * gap;
    const startX = centerX - totalW * 0.5;

    ctx.save();
    ctx.shadowBlur = 0;
    for (let i = 0; i < this.maxHp; i++) {
      const px = startX + i * (pipW + gap);
      ctx.fillStyle =
        i < this.hp
          ? this.hp === 3
            ? '#fb7185'
            : this.hp === 2
            ? '#fb923c'
            : '#fde047'
          : 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.roundRect(px, y, pipW, pipH, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  render(ctx, cameraX, road, canvasHeight) {
    const sx = this.worldX - cameraX;
    if (sx + this.width < -60 || sx > ctx.canvas.width + 80) return;

    const centerWx = this.worldX + this.width * 0.5;
    const centerGroundY = road.getRoadY(centerWx, canvasHeight);

    if (this.isOverhead) {
      this.renderOverheadObstacle(ctx, sx, centerGroundY);
      return;
    }

    ctx.save();
    let offsetWx = this.worldX;
    for (const spec of this.subSpecs) {
      this.renderSingleGroundShape(ctx, spec, offsetWx, cameraX, road, canvasHeight);
      offsetWx += spec.width;
    }

    this.drawModernAnchorBase(ctx, sx, centerGroundY, this.width);
    this.renderHpPips(ctx, sx + this.width * 0.5, centerGroundY - this.height - 11);
    ctx.restore();
  }
}

// 신규! 언덕과 점프 궤적을 따라 배치되는 수집형 프리즘 조각 (콤보 + 실드 충전!)
class PrismShard {
  constructor(worldX, heightOffset = 32) {
    this.worldX = worldX;
    this.heightOffset = heightOffset;
    this.phase = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt) {
    this.phase += dt * 4.5;
  }

  getScreenPos(cameraX, road, canvasHeight) {
    const sx = this.worldX - cameraX;
    const groundY = road.getRoadY(this.worldX, canvasHeight);
    const sy = groundY - this.heightOffset + Math.sin(this.phase) * 3.5;
    return { sx, sy };
  }

  render(ctx, cameraX, road, canvasHeight) {
    const { sx, sy } = this.getScreenPos(cameraX, road, canvasHeight);
    if (sx < -30 || sx > ctx.canvas.width + 30) return;

    const rotScaleX = 0.55 + 0.45 * Math.abs(Math.cos(this.phase * 0.8));

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(rotScaleX, 1);

    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#a7f3d0';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

class Projectile {
  constructor(worldX, heightOffset, type) {
    this.worldX = worldX;
    this.heightOffset = Math.max(12, Math.min(62, heightOffset));
    this.type = type;
    this.speed = type === 'bullet' ? 1020 : 800;
    this.damage = type === 'bullet' ? 1 : 3;
    this.active = true;
    this.distanceTraveled = 0;
    this.maxRange = 880;
  }

  update(dt, bikeSpeed) {
    const move = (this.speed + bikeSpeed * 0.65) * dt;
    this.worldX += move;
    this.distanceTraveled += move;
    if (this.distanceTraveled > this.maxRange) this.active = false;
  }

  getScreenPos(cameraX, road, canvasHeight) {
    const sx = this.worldX - cameraX;
    const roadY = road.getRoadY(this.worldX, canvasHeight);
    const sy = roadY - this.heightOffset;
    return { sx, sy };
  }

  render(ctx, cameraX, road, canvasHeight) {
    const { sx, sy } = this.getScreenPos(cameraX, road, canvasHeight);
    const angle = road.getRoadAngle(this.worldX, canvasHeight);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);

    if (this.type === 'bullet') {
      const grad = ctx.createLinearGradient(-18, 0, 10, 0);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0)');
      grad.addColorStop(0.6, '#fbbf24');
      grad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = grad;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
    } else {
      // 노바 바주카 에너지 미사일
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 16;

      const trailLen = 22 + Math.random() * 10;
      const tGrad = ctx.createLinearGradient(-8, 0, -8 - trailLen, 0);
      tGrad.addColorStop(0, '#fef08a');
      tGrad.addColorStop(0.4, '#f472b6');
      tGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(-8, -4.5);
      ctx.lineTo(-8 - trailLen, 0);
      ctx.lineTo(-8, 4.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(4, -5.5);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-10, 4);
      ctx.lineTo(4, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

// 세련된 홀로그램 보급 오브 (총알 +5 / 노바 바주카 +1 / 비행기 변신 7초 무적)
class WeaponItem {
  constructor(worldX, type, floatHeight = 40) {
    this.worldX = worldX;
    this.type = type; // 'bullet' | 'bazooka' | 'airplane'
    this.floatHeight = Math.max(34, floatHeight);
    this.bobPhase = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt) {
    this.bobPhase += dt * 4.0;
  }

  getScreenPos(cameraX, road, canvasHeight) {
    const sx = this.worldX - cameraX;
    const groundY = road.getRoadY(this.worldX, canvasHeight);
    const sy = groundY - this.floatHeight + Math.sin(this.bobPhase) * 6;
    return { sx, sy, groundY };
  }

  render(ctx, cameraX, road, canvasHeight) {
    const { sx, sy, groundY } = this.getScreenPos(cameraX, road, canvasHeight);
    if (sx < -70 || sx > ctx.canvas.width + 70) return;

    const isAirplane = this.type === 'airplane';
    const isBazooka = this.type === 'bazooka';
    const auraColor = isAirplane ? '#fde047' : isBazooka ? '#f472b6' : '#38bdf8';
    const r = isAirplane ? 19 : 15.5;

    ctx.save();

    // 1. 도로에서 올라오는 소프트 홀로그램 빛 기둥
    const beamGrad = ctx.createLinearGradient(sx, sy, sx, groundY);
    beamGrad.addColorStop(0, auraColor + '50');
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(sx - 9, sy, 18, Math.max(0, groundY - sy));

    ctx.translate(sx, sy);

    // 2. 회전하는 외곽 오비탈 링
    ctx.save();
    ctx.rotate(this.bobPhase * 0.7);
    ctx.strokeStyle = auraColor;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, Math.PI * 1.55, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();

    // 3. 글래스 오브 코어
    ctx.fillStyle = 'rgba(11, 18, 36, 0.9)';
    ctx.strokeStyle = auraColor;
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. 깔끔한 벡터 아이콘 (이모지 없음!)
    ctx.shadowBlur = 0;
    if (isAirplane) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(2, -3);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, -2);
      ctx.lineTo(-10, -2);
      ctx.lineTo(-10, 2);
      ctx.lineTo(-4, 2);
      ctx.lineTo(-8, 9);
      ctx.lineTo(-4, 10);
      ctx.lineTo(2, 3);
      ctx.closePath();
      ctx.fill();
    } else if (isBazooka) {
      ctx.save();
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-2.6, -4, 5.2, 10);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(-3.6, -4);
      ctx.lineTo(0, -10.5);
      ctx.lineTo(3.6, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-5.5, 4, 11, 2.4);
      ctx.restore();
    } else {
      // 펄스 총알 3발 아이콘
      for (let i = -1; i <= 1; i++) {
        const bx = i * 5.6;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(bx - 1.7, -1.5, 3.4, 7.5);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(bx - 1.7, -1.5);
        ctx.lineTo(bx, -6.8);
        ctx.lineTo(bx + 1.7, -1.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. 초슬림 미니멀 태그 필
    const tagText = isAirplane ? 'JET 7s' : isBazooka ? 'NOVA +1' : 'PULSE +5';
    const tagW = isAirplane ? 54 : 58;
    ctx.fillStyle = 'rgba(9, 13, 28, 0.88)';
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-tagW * 0.5, -r - 22, tagW, 15, 99);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = auraColor;
    ctx.font = '800 8.5px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, 0, -r - 14.2);

    ctx.restore();
  }
}

// 모던 모션그래픽 VFX 매니저 (방향성 스파크, 폴리곤 파편, 듀얼 충격파, 글로우 플로팅 콜아웃)
class EffectsManager {
  constructor() {
    this.sparks = [];
    this.debris = [];
    this.shockwaves = [];
    this.floatingTexts = [];
  }

  clear() {
    this.sparks = [];
    this.debris = [];
    this.shockwaves = [];
    this.floatingTexts = [];
  }

  spawnExplosion(worldX, y, color, count = 18, isMega = false) {
    // 1. 고속 방향성 스파크 라인
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (isMega ? 150 : 80) + Math.random() * (isMega ? 320 : 190);
      this.sparks.push({
        worldX,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        color: Math.random() > 0.28 ? color : '#ffffff',
        life: 1,
        decay: 1.6 + Math.random() * 1.4,
        width: isMega ? 2.4 : 1.7
      });
    }

    // 2. 회전하는 삼각 크리스탈 파편
    const debrisCount = Math.min(12, Math.floor(count * 0.45));
    for (let i = 0; i < debrisCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * (isMega ? 220 : 140);
      this.debris.push({
        worldX,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        size: 3 + Math.random() * (isMega ? 4.5 : 3),
        color,
        life: 1,
        decay: 1.2 + Math.random() * 0.9
      });
    }

    // 3. 듀얼 충격파 링
    this.shockwaves.push({
      worldX,
      y,
      radius: 8,
      maxRadius: isMega ? 128 : 56,
      color,
      alpha: 0.95,
      lineWidth: isMega ? 3.5 : 2.2
    });
    if (isMega) {
      this.shockwaves.push({
        worldX,
        y,
        radius: 4,
        maxRadius: 74,
        color: '#ffffff',
        alpha: 0.85,
        lineWidth: 2
      });
    }
  }

  spawnLandingSparks(worldX, y, color) {
    for (let i = 0; i < 8; i++) {
      this.sparks.push({
        worldX: worldX - 6 + Math.random() * 12,
        y: y - 1,
        vx: -80 - Math.random() * 130,
        vy: -35 - Math.random() * 85,
        color: i % 2 === 0 ? color : '#ffffff',
        life: 0.8,
        decay: 2.8 + Math.random(),
        width: 1.5
      });
    }
  }

  spawnFloatingText(worldX, y, text, color = '#38bdf8') {
    this.floatingTexts.push({
      worldX,
      y,
      text,
      color,
      alpha: 1,
      scale: 0.75,
      vy: -44
    });
  }

  update(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.worldX += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 460 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.worldX += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 520 * dt;
      d.rot += d.vRot * dt;
      d.life -= d.decay * dt;
      if (d.life <= 0) this.debris.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 10);
      s.alpha -= dt * 2.5;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y += f.vy * dt;
      f.vy *= 0.96;
      f.scale += (1 - f.scale) * Math.min(1, dt * 14);
      f.alpha -= dt * 1.15;
      if (f.alpha <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  render(ctx, cameraX) {
    ctx.save();

    for (const s of this.shockwaves) {
      const sx = s.worldX - cameraX;
      ctx.beginPath();
      ctx.arc(sx, s.y, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = s.lineWidth;
      ctx.stroke();
    }

    // 방향성 스파크 라인
    ctx.lineCap = 'round';
    for (const p of this.sparks) {
      const sx = p.worldX - cameraX;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(sx, p.y);
      ctx.lineTo(sx - p.vx * 0.032, p.y - p.vy * 0.032);
      ctx.stroke();
    }

    // 회전 삼각 파편
    for (const d of this.debris) {
      const sx = d.worldX - cameraX;
      ctx.save();
      ctx.translate(sx, d.y);
      ctx.rotate(d.rot);
      ctx.globalAlpha = Math.max(0, d.life);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(0, -d.size);
      ctx.lineTo(d.size * 0.85, d.size * 0.7);
      ctx.lineTo(-d.size * 0.85, d.size * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 모던 플로팅 텍스트
    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      const sx = f.worldX - cameraX;
      ctx.save();
      ctx.translate(sx, f.y);
      ctx.scale(f.scale, f.scale);
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.font = '800 12px "Outfit", "Noto Sans KR", sans-serif';
      ctx.fillStyle = 'rgba(6, 10, 22, 0.75)';
      ctx.fillText(f.text, 0, 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}

window.BIKE_SKINS = BIKE_SKINS;
window.NeonBike = NeonBike;
window.Obstacle = Obstacle;
window.OBSTACLE_TYPES = OBSTACLE_TYPES;
window.PrismShard = PrismShard;
window.Projectile = Projectile;
window.WeaponItem = WeaponItem;
window.EffectsManager = EffectsManager;
