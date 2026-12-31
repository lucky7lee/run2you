// 50-Stage (15-min full run) dynamic terrain + 8 atmospheric biomes + parallax skyline & luminous energy-ribbon road

const ROAD_THEMES = [
  {
    id: 0,
    sectorName: 'SUNSET COAST',
    styleName: 'Sunset Highway',
    skyTop: '#0d1333',
    skyMid: '#3b1e54',
    skyBot: '#f06a6c',
    sunColor: '#fde68a',
    sunGlow: '#fb7185',
    mountainFar: '#261844',
    mountainMid: '#181436',
    roadFillTop: '#162044',
    roadFillBot: '#070a18',
    mainColor: '#38bdf8',
    subColor: '#f472b6',
    celestial: 'sun',
    underStyle: 'cables',
    profile: 'high_hills',
    amp1: 42,
    freq1: 0.0021,
    amp2: 20,
    freq2: 0.0050
  },
  {
    id: 1,
    sectorName: 'AURORA PASSAGE',
    styleName: 'Aurora Ridge',
    skyTop: '#050e20',
    skyMid: '#0c2d48',
    skyBot: '#1d7874',
    sunColor: '#a7f3d0',
    sunGlow: '#34d399',
    mountainFar: '#0b253c',
    mountainMid: '#071a2d',
    roadFillTop: '#0d2b3a',
    roadFillBot: '#040c16',
    mainColor: '#34d399',
    subColor: '#38bdf8',
    celestial: 'aurora',
    underStyle: 'truss',
    profile: 'mega_peaks',
    amp1: 74,
    freq1: 0.0019,
    amp2: 28,
    freq2: 0.0047
  },
  {
    id: 2,
    sectorName: 'VELVET SKYLINE',
    styleName: 'Velvet Terraces',
    skyTop: '#100926',
    skyMid: '#37195e',
    skyBot: '#d95b8f',
    sunColor: '#fbcfe8',
    sunGlow: '#e879f9',
    mountainFar: '#241345',
    mountainMid: '#160d30',
    roadFillTop: '#241442',
    roadFillBot: '#080514',
    mainColor: '#e879f9',
    subColor: '#38bdf8',
    celestial: 'moon',
    underStyle: 'pillars',
    profile: 'steep_terrace',
    amp1: 66,
    freq1: 0.0018,
    amp2: 24,
    freq2: 0.0054
  },
  {
    id: 3,
    sectorName: 'SOLAR CANYON',
    styleName: 'Twin Crest Canyon',
    skyTop: '#170a1c',
    skyMid: '#5c2038',
    skyBot: '#f59e0b',
    sunColor: '#fef08a',
    sunGlow: '#fb923c',
    mountainFar: '#3d172c',
    mountainMid: '#240f20',
    roadFillTop: '#321628',
    roadFillBot: '#0c0610',
    mainColor: '#fbbf24',
    subColor: '#fb7185',
    celestial: 'sun',
    underStyle: 'pulse',
    profile: 'double_crest',
    amp1: 72,
    freq1: 0.0021,
    amp2: 32,
    freq2: 0.0061
  },
  {
    id: 4,
    sectorName: 'STARLIGHT FJORD',
    styleName: 'Starlight Coaster',
    skyTop: '#04091a',
    skyMid: '#102752',
    skyBot: '#38bdf8',
    sunColor: '#e0f2fe',
    sunGlow: '#7dd3fc',
    mountainFar: '#0d2246',
    mountainMid: '#081733',
    roadFillTop: '#0e2446',
    roadFillBot: '#040917',
    mainColor: '#7dd3fc',
    subColor: '#818cf8',
    celestial: 'moon',
    underStyle: 'cables',
    profile: 'coaster',
    amp1: 82,
    freq1: 0.0023,
    amp2: 34,
    freq2: 0.0066
  },
  {
    id: 5,
    sectorName: 'SAKURA DUSK',
    styleName: 'Sakura Titan Peaks',
    skyTop: '#140c29',
    skyMid: '#46215c',
    skyBot: '#f472b6',
    sunColor: '#fce7f3',
    sunGlow: '#f472b6',
    mountainFar: '#2e1645',
    mountainMid: '#1c0f30',
    roadFillTop: '#2a1640',
    roadFillBot: '#090614',
    mainColor: '#f9a8d4',
    subColor: '#a78bfa',
    celestial: 'sun',
    underStyle: 'truss',
    profile: 'mega_peaks',
    amp1: 88,
    freq1: 0.0017,
    amp2: 32,
    freq2: 0.0050
  },
  {
    id: 6,
    sectorName: 'EMERALD CITADEL',
    styleName: 'Quantum Terraces',
    skyTop: '#05141e',
    skyMid: '#0f3d47',
    skyBot: '#2dd4bf',
    sunColor: '#ccfbf1',
    sunGlow: '#2dd4bf',
    mountainFar: '#0a2b36',
    mountainMid: '#061c26',
    roadFillTop: '#0c2c38',
    roadFillBot: '#040d14',
    mainColor: '#5eead4',
    subColor: '#38bdf8',
    celestial: 'aurora',
    underStyle: 'pillars',
    profile: 'steep_terrace',
    amp1: 76,
    freq1: 0.0020,
    amp2: 28,
    freq2: 0.0058
  },
  {
    id: 7,
    sectorName: 'OVERDRIVE ZENITH',
    styleName: 'Hyper Zenith Run',
    skyTop: '#070618',
    skyMid: '#27125c',
    skyBot: '#38bdf8',
    sunColor: '#ffffff',
    sunGlow: '#a78bfa',
    mountainFar: '#191042',
    mountainMid: '#0e0b2b',
    roadFillTop: '#1a1545',
    roadFillBot: '#050512',
    mainColor: '#67e8f9',
    subColor: '#f472b6',
    celestial: 'aurora',
    underStyle: 'pulse',
    profile: 'coaster',
    amp1: 90,
    freq1: 0.0023,
    amp2: 38,
    freq2: 0.0072
  }
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA, hexB, t) {
  if (t <= 0) return hexA;
  if (t >= 1) return hexB;
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

class NeonRoad {
  constructor() {
    this.baseGroundRatio = 0.68;
    this.segmentStep = 10;
    this.bgStars = [];
    this.lightMotes = [];
    this.shootingStars = [];
    this.time = 0;
    this.initBackground();
    this.buildLevelTable();
  }

  // 50 stages x 18s = exact 15-minute run with smooth, exhilarating runner speed progression
  buildLevelTable() {
    this.maxLevel = 50;
    this.secondsPerLevel = 18;
    this.levels = [];

    let cumulativePx = 0;
    let cumulativeMeters = 0;

    for (let lv = 1; lv <= this.maxLevel; lv++) {
      const progress = (lv - 1) / (this.maxLevel - 1);
      // Optimal runner velocity curve:
      // LV.01: 300 px/s (108 km/h) - welcoming & smooth hook
      // LV.05: 396 px/s (143 km/h) - crisp arcade rhythm
      // LV.10: 473 px/s (170 km/h) - noticeably fast & thrilling
      // LV.25: 650 px/s (234 km/h) - high-speed mastery
      // LV.50: 885 px/s (319 km/h) - blistering apex challenge (humanly beatable!)
      const speedPx = Math.round(300 + Math.pow(progress, 0.72) * 585);
      const spanPx = speedPx * this.secondsPerLevel;
      const spanMeters = Math.round(spanPx / 28);

      const startPx = cumulativePx;
      const endPx = cumulativePx + spanPx;
      const startMeters = cumulativeMeters;
      const endMeters = cumulativeMeters + spanMeters;

      // Fresh biome shift every 2 stages to keep visual momentum exciting
      const theme = ROAD_THEMES[Math.floor((lv - 1) / 2) % ROAD_THEMES.length];

      this.levels.push({
        level: lv,
        speedPx,
        spanPx,
        spanMeters,
        startPx,
        endPx,
        startMeters,
        endMeters,
        theme
      });

      cumulativePx = endPx;
      cumulativeMeters = endMeters;
    }

    this.totalClearPx = cumulativePx;
    this.totalClearMeters = cumulativeMeters;
  }

  initBackground() {
    this.bgStars = [];
    for (let i = 0; i < 65; i++) {
      this.bgStars.push({
        xRatio: Math.random(),
        yRatio: Math.random() * 0.56,
        size: Math.random() * 1.9 + 0.6,
        twinkleOffset: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 2.5,
        speedFactor: Math.random() * 0.04 + 0.01
      });
    }

    this.lightMotes = [];
    for (let i = 0; i < 24; i++) {
      this.lightMotes.push({
        xRatio: Math.random(),
        yRatio: 0.25 + Math.random() * 0.65,
        radius: 1.2 + Math.random() * 2.2,
        driftPhase: Math.random() * Math.PI * 2,
        speedFactor: 0.12 + Math.random() * 0.18
      });
    }
  }

  getLevelDataByMeters(meters) {
    for (let i = 0; i < this.levels.length; i++) {
      const lvData = this.levels[i];
      if (meters < lvData.endMeters) {
        const levelProgress = Math.max(0, Math.min(1, (meters - lvData.startMeters) / lvData.spanMeters));
        return { ...lvData, levelProgress, isClearedAll: false };
      }
    }
    const last = this.levels[this.levels.length - 1];
    return { ...last, levelProgress: 1, isClearedAll: true };
  }

  getThemeByMeters(meters) {
    return this.getLevelDataByMeters(meters).theme;
  }

  // 스테이지 전환 시 하늘/도로 색상 부드럽게 보간
  getBlendedPalette(meters) {
    const lvData = this.getLevelDataByMeters(meters);
    const themeA = lvData.theme;
    const nextLv = Math.min(this.maxLevel, lvData.level + 1);
    const themeB = this.levels[nextLv - 1].theme;
    const blend = themeA.id !== themeB.id && lvData.levelProgress > 0.8
      ? (lvData.levelProgress - 0.8) / 0.2
      : 0;

    if (blend <= 0) return themeA;

    return {
      ...themeA,
      skyTop: lerpHex(themeA.skyTop, themeB.skyTop, blend),
      skyMid: lerpHex(themeA.skyMid, themeB.skyMid, blend),
      skyBot: lerpHex(themeA.skyBot, themeB.skyBot, blend),
      sunColor: lerpHex(themeA.sunColor, themeB.sunColor, blend),
      sunGlow: lerpHex(themeA.sunGlow, themeB.sunGlow, blend),
      mountainFar: lerpHex(themeA.mountainFar, themeB.mountainFar, blend),
      mountainMid: lerpHex(themeA.mountainMid, themeB.mountainMid, blend),
      roadFillTop: lerpHex(themeA.roadFillTop, themeB.roadFillTop, blend),
      roadFillBot: lerpHex(themeA.roadFillBot, themeB.roadFillBot, blend),
      mainColor: lerpHex(themeA.mainColor, themeB.mainColor, blend),
      subColor: lerpHex(themeA.subColor, themeB.subColor, blend)
    };
  }

  worldXToMeters(worldX) {
    return Math.max(0, worldX / 28);
  }

  metersToWorldX(meters) {
    return meters * 28;
  }

  getRoadY(worldX, canvasHeight) {
    const baseLine = canvasHeight * this.baseGroundRatio;
    if (worldX < 280) return baseLine;

    const activeX = worldX - 280;
    const rampIn = Math.min(1, activeX / 420);
    const meters = this.worldXToMeters(activeX);
    const lvData = this.getLevelDataByMeters(meters);
    const themeA = lvData.theme;
    const nextLv = Math.min(this.maxLevel, lvData.level + 1);
    const themeB = this.levels[nextLv - 1].theme;

    const blend = lvData.levelProgress > 0.86 ? (lvData.levelProgress - 0.86) / 0.14 : 0;
    const yA = this.evalWavePattern(activeX, themeA, canvasHeight);
    const yB = this.evalWavePattern(activeX, themeB, canvasHeight);
    const waveOffset = (yA * (1 - blend) + yB * blend) * rampIn;

    const minY = canvasHeight * 0.36;
    const maxY = canvasHeight * 0.83;
    return Math.max(minY, Math.min(maxY, baseLine + waveOffset));
  }

  evalWavePattern(x, theme, canvasHeight) {
    const heightScale = Math.min(1.12, Math.max(0.56, canvasHeight / 400));
    const p = theme.profile;
    const hillPulse = Math.pow(Math.max(0, Math.sin(x * 0.00092 + 0.7)), 3);
    const megaHillBoost = -hillPulse * (theme.amp1 * 0.92);

    let rawWave = 0;
    if (p === 'mega_peaks') {
      const bigWave = Math.sin(x * theme.freq1) * theme.amp1;
      const subWave = Math.cos(x * theme.freq2) * theme.amp2;
      const sharpPeak = -Math.pow(Math.max(0, Math.sin(x * 0.0014)), 2) * 56;
      rawWave = bigWave * 0.85 + subWave * 0.45 + sharpPeak + megaHillBoost * 0.5;
    } else if (p === 'steep_terrace') {
      const plateau = Math.tanh(Math.sin(x * theme.freq1) * 3.0) * (theme.amp1 * 0.9);
      const terraceStep = Math.tanh(Math.cos(x * 0.00085) * 3.8) * 40;
      const ripple = Math.sin(x * theme.freq2) * (theme.amp2 * 0.45);
      rawWave = plateau + terraceStep + ripple;
    } else if (p === 'double_crest') {
      const s1 = Math.sin(x * theme.freq1);
      const doubleHump = (s1 - 0.45 * Math.sin(x * theme.freq1 * 2 + 0.8)) * theme.amp1;
      const detail = Math.cos(x * theme.freq2) * theme.amp2;
      rawWave = doubleHump + detail * 0.6 + megaHillBoost * 0.65;
    } else if (p === 'coaster') {
      const drop = Math.sin(x * theme.freq1) * theme.amp1;
      const loopWave = Math.sin(x * theme.freq2 * 1.15) * theme.amp2;
      const sub = Math.cos(x * 0.0011) * 44;
      rawWave = drop * 0.8 + loopWave * 0.75 + sub;
    } else {
      const w1 = Math.sin(x * theme.freq1) * theme.amp1;
      const w2 = Math.cos(x * theme.freq2 + 1.3) * theme.amp2;
      rawWave = w1 + w2 + megaHillBoost * 1.05;
    }
    return rawWave * heightScale;
  }

  getRoadAngle(worldX, canvasHeight) {
    const delta = 8;
    const y1 = this.getRoadY(worldX - delta, canvasHeight);
    const y2 = this.getRoadY(worldX + delta, canvasHeight);
    return Math.atan2(y2 - y1, delta * 2);
  }

  update(dt, canvasWidth, canvasHeight) {
    this.time += dt;
    // 간헐적 별똥별 연출
    if (Math.random() < dt * 0.25 && this.shootingStars.length < 2) {
      this.shootingStars.push({
        x: canvasWidth * (0.45 + Math.random() * 0.55),
        y: canvasHeight * (0.06 + Math.random() * 0.26),
        vx: -380 - Math.random() * 240,
        vy: 90 + Math.random() * 80,
        life: 1
      });
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const st = this.shootingStars[i];
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.life -= dt * 1.45;
      if (st.life <= 0) this.shootingStars.splice(i, 1);
    }
  }

  render(ctx, cameraX, canvasWidth, canvasHeight, bestRecordMeters, currentMeters, speedPx = 310, isAirplane = false) {
    const palette = this.getBlendedPalette(currentMeters);

    // 1. 풍부한 대기 하늘 그라데이션 + 천체(해/달/오로라) + 3중 패럴랙스 산맥·도시 스카이라인
    this.renderAtmosphereAndParallax(ctx, cameraX, canvasWidth, canvasHeight, palette, speedPx, isAirplane);

    // 2. 도로 선 샘플링
    const startX = Math.floor(cameraX / this.segmentStep) * this.segmentStep - this.segmentStep;
    const endX = cameraX + canvasWidth + this.segmentStep * 2;
    const points = [];
    for (let wx = startX; wx <= endX; wx += this.segmentStep) {
      const sx = wx - cameraX;
      const sy = this.getRoadY(wx, canvasHeight);
      points.push({ wx, sx, sy });
    }
    if (points.length < 2) return;

    // 3. 조각된 다크 글래스 지형 단면 채우기
    ctx.save();
    const terrainGrad = ctx.createLinearGradient(0, canvasHeight * 0.36, 0, canvasHeight);
    terrainGrad.addColorStop(0, palette.roadFillTop);
    terrainGrad.addColorStop(0.55, palette.roadFillBot);
    terrainGrad.addColorStop(1, '#04060f');

    ctx.beginPath();
    ctx.moveTo(points[0].sx, canvasHeight + 4);
    for (let i = 0; i < points.length; i++) {
      ctx.lineTo(points[i].sx, points[i].sy);
    }
    ctx.lineTo(points[points.length - 1].sx, canvasHeight + 4);
    ctx.closePath();
    ctx.fillStyle = terrainGrad;
    ctx.fill();
    ctx.restore();

    // 4. 세련된 도로 하단 건축 구조선 (케이블/트러스/필라/펄스)
    this.renderUnderStructure(ctx, points, canvasHeight, palette);

    // 5. 등고선 빛 리본 (도로 아래 2줄의 은은한 평행 에코 라인)
    ctx.save();
    [10, 22].forEach((offset, idx) => {
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (i === 0) ctx.moveTo(p.sx, p.sy + offset);
        else ctx.lineTo(p.sx, p.sy + offset);
      }
      ctx.strokeStyle = idx === 0 ? palette.subColor : palette.mainColor;
      ctx.globalAlpha = idx === 0 ? 0.35 : 0.14;
      ctx.lineWidth = idx === 0 ? 1.5 : 1.0;
      ctx.stroke();
    });
    ctx.restore();

    // 6. 메인 루미너스 에너지 리본 도로 선 (소프트 블룸 + 선명한 코어 + 화이트 하이라이트)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }

    // 와이드 소프트 글로우 레이어
    ctx.strokeStyle = palette.mainColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 14;
    ctx.stroke();

    // 메인 선명 네온 리본
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 4.2;
    ctx.shadowColor = palette.mainColor;
    ctx.shadowBlur = 12;
    ctx.stroke();

    // 순백 스페큘러 상단 엣지
    ctx.strokeStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 7. 세련된 거리 표식 & 홀로그램 BEST RECORD 아치 게이트
    this.renderMilestones(ctx, cameraX, canvasWidth, canvasHeight, bestRecordMeters, palette);
  }

  renderAtmosphereAndParallax(ctx, cameraX, w, h, palette, speedPx, isAirplane) {
    ctx.save();

    // 1. 하늘 3단 대기 그라데이션
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.85);
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(0.55, palette.skyMid);
    skyGrad.addColorStop(1, palette.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. 반짝이는 밤하늘 별들
    for (const s of this.bgStars) {
      const px = ((s.xRatio * w - cameraX * s.speedFactor) % w + w) % w;
      const py = s.yRatio * h;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(this.time * s.twinkleSpeed + s.twinkleOffset));
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * 0.72})`;
      ctx.beginPath();
      ctx.arc(px, py, s.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 별똥별
    for (const st of this.shootingStars) {
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.vx * 0.12, st.y - st.vy * 0.12);
      grad.addColorStop(0, `rgba(255, 255, 255, ${st.life})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * 0.12, st.y - st.vy * 0.12);
      ctx.stroke();
    }

    // 3. 바이옴별 천체 (선셋 태양 / 빛나는 달 / 오로라 커튼)
    const cx = w * 0.72;
    const cy = h * 0.30;
    const celR = Math.min(w, h) * 0.14;

    if (palette.celestial === 'aurora') {
      // 물결치는 오로라 보레알리스 빛 커튼
      for (let band = 0; band < 2; band++) {
        ctx.save();
        ctx.globalAlpha = 0.18 - band * 0.05;
        const aGrad = ctx.createLinearGradient(0, h * 0.05, 0, h * 0.45);
        aGrad.addColorStop(0, 'rgba(0,0,0,0)');
        aGrad.addColorStop(0.5, band === 0 ? palette.mainColor : palette.subColor);
        aGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aGrad;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.42);
        for (let x = 0; x <= w; x += 28) {
          const y = h * (0.14 + band * 0.08) + Math.sin(x * 0.0055 + this.time * (0.7 + band * 0.3) + band) * 28;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 천체 광륜(Atmospheric Halo)
    const haloGrad = ctx.createRadialGradient(cx, cy, celR * 0.2, cx, cy, celR * 3.1);
    haloGrad.addColorStop(0, palette.sunColor);
    haloGrad.addColorStop(0.32, palette.sunGlow);
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = palette.celestial === 'aurora' ? 0.28 : 0.42;
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, celR * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 태양 또는 달 본체 (원형 클리핑으로 슬라이스가 완벽히 태양 내부에만 그려지도록 처리)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, celR, 0, Math.PI * 2);
    ctx.clip();

    const discGrad = ctx.createLinearGradient(cx, cy - celR, cx, cy + celR);
    discGrad.addColorStop(0, '#ffffff');
    discGrad.addColorStop(0.55, palette.sunColor);
    discGrad.addColorStop(1, palette.sunGlow);
    ctx.fillStyle = discGrad;
    ctx.fillRect(cx - celR, cy - celR, celR * 2, celR * 2);

    if (palette.celestial === 'sun') {
      // 세련된 신스웨이브 선셋 수평 슬라이스 (태양 원 내부에만 정교하게 컷팅)
      ctx.fillStyle = palette.skyMid;
      ctx.globalAlpha = 0.62;
      for (let i = 0; i < 4; i++) {
        const sy = cy + celR * (0.16 + i * 0.2);
        ctx.fillRect(cx - celR, sy, celR * 2, 1.8 + i * 1.3);
      }
    } else if (palette.celestial === 'moon') {
      // 초승달 음영 컷
      ctx.fillStyle = palette.skyMid;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(cx - celR * 0.34, cy - celR * 0.16, celR * 0.88, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. 원경 산맥 레이어 1 (가장 먼 봉우리)
    this.drawMountainLayer(ctx, cameraX * 0.06, w, h, h * 0.70, 170, 0.24, palette.mountainFar, 0.78);

    // 5. 중경 미래도시 스카이라인 실루엣 (은은한 도시 불빛)
    this.drawCitySkylineLayer(ctx, cameraX * 0.12, w, h, palette);

    // 6. 근경 안개 언덕 레이어 2
    this.drawMountainLayer(ctx, cameraX * 0.22, w, h, h * 0.78, 125, 0.15, palette.mountainMid, 0.92);

    // 7. 지평선 소프트 안개 베일 (깊이감 극대화)
    const mistGrad = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.78);
    mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
    mistGrad.addColorStop(0.65, 'rgba(255,255,255,0.06)');
    mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.48, w, h * 0.3);

    // 8. 부유하는 빛 입자 (Ambient Motes)
    for (const m of this.lightMotes) {
      const px = ((m.xRatio * w - cameraX * m.speedFactor) % w + w) % w;
      const py = m.yRatio * h + Math.sin(this.time * 1.4 + m.driftPhase) * 10;
      ctx.fillStyle = palette.mainColor;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(px, py, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. 고속 질주 / 비행기 모드 시네마틱 스피드라인
    if (speedPx > 460 || isAirplane) {
      const intensity = isAirplane ? 0.36 : Math.min(0.28, (speedPx - 460) / 1400);
      ctx.strokeStyle = isAirplane ? '#fde047' : '#ffffff';
      ctx.globalAlpha = intensity;
      ctx.lineWidth = 1.2;
      const count = isAirplane ? 14 : 8;
      for (let i = 0; i < count; i++) {
        const seed = i * 97.3;
        const sx = ((w - ((this.time * (900 + i * 70) + seed * 20) % (w + 220))) + w + 220) % (w + 220) - 110;
        const sy = ((seed * 13.7) % (h * 0.72)) + h * 0.08;
        const len = 45 + (i % 4) * 32;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + len, sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawMountainLayer(ctx, scrollX, w, h, baseY, span, heightAmp, color, alpha) {
    const firstIdx = Math.floor(scrollX / span) - 2;
    const count = Math.ceil(w / span) + 5;
    const pts = [];
    for (let i = 0; i <= count; i++) {
      const idx = firstIdx + i;
      const x = idx * span - scrollX;
      const peak =
        (0.5 + 0.5 * Math.sin(idx * 1.37 + 0.4)) * heightAmp * 0.65 +
        (0.5 + 0.5 * Math.cos(idx * 0.71 + 1.2)) * heightAmp * 0.35;
      pts.push({ x, y: baseY - h * peak });
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, h + 10);
    ctx.lineTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) * 0.5;
      const yc = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineTo(last.x, h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawCitySkylineLayer(ctx, scrollX, w, h, palette) {
    const span = 54;
    const firstIdx = Math.floor(scrollX / span) - 1;
    const count = Math.ceil(w / span) + 3;
    const baseY = h * 0.76;

    ctx.save();
    for (let i = 0; i <= count; i++) {
      const idx = firstIdx + i;
      const hash = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
      if (hash < 0.34) continue; // 도시와 자연 구간이 번갈아 나오도록 여백 생성
      const bx = idx * span - scrollX;
      const bw = 20 + (hash * 22);
      const bh = h * (0.06 + (hash * 0.14));
      const by = baseY - bh;

      ctx.fillStyle = palette.mountainMid;
      ctx.globalAlpha = 0.62;
      ctx.fillRect(bx, by, bw, bh + h * 0.25);

      // 건물 상단 미세한 네온 포인트 라이트
      if (hash > 0.72) {
        ctx.fillStyle = palette.mainColor;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(bx + bw * 0.2, by + 4, bw * 0.6, 1.5);
      }
    }
    ctx.restore();
  }

  renderUnderStructure(ctx, points, canvasHeight, palette) {
    ctx.save();
    ctx.strokeStyle = palette.mainColor;
    ctx.lineWidth = 1.0;

    if (palette.underStyle === 'cables') {
      // 현수교 대각선 케이블 패턴
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < points.length; i += 4) {
        const p = points[i];
        if (Math.floor(p.wx / this.segmentStep) % 8 === 0) {
          ctx.beginPath();
          ctx.moveTo(p.sx, p.sy + 6);
          ctx.lineTo(p.sx, canvasHeight);
          ctx.moveTo(p.sx, p.sy + 6);
          ctx.lineTo(p.sx - 36, p.sy + 54);
          ctx.stroke();
        }
      }
    } else if (palette.underStyle === 'truss') {
      // 정밀 교량 트러스
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      for (let i = 0; i < points.length - 3; i += 3) {
        const p1 = points[i];
        const p2 = points[i + 3];
        ctx.moveTo(p1.sx, p1.sy + 6);
        ctx.lineTo((p1.sx + p2.sx) * 0.5, p1.sy + 32);
        ctx.lineTo(p2.sx, p2.sy + 6);
      }
      ctx.stroke();
    } else if (palette.underStyle === 'pillars') {
      // 미니멀 건축 기둥 & 광노드
      ctx.globalAlpha = 0.2;
      for (let i = 0; i < points.length; i += 5) {
        const p = points[i];
        if (Math.floor(p.wx / this.segmentStep) % 5 === 0) {
          ctx.beginPath();
          ctx.moveTo(p.sx, p.sy + 6);
          ctx.lineTo(p.sx, canvasHeight);
          ctx.stroke();
          ctx.fillStyle = palette.subColor;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy + 18, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // 이퀄라이저 빛 기둥
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < points.length; i += 2) {
        const p = points[i];
        const barLen = 14 + Math.abs(Math.sin(p.wx * 0.025 + this.time * 2)) * 34;
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy + 9);
        ctx.lineTo(p.sx, p.sy + 9 + barLen);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  renderMilestones(ctx, cameraX, canvasWidth, canvasHeight, bestRecordMeters, palette) {
    const startMeter = Math.floor(this.worldXToMeters(cameraX) / 100) * 100;
    const endMeter = this.worldXToMeters(cameraX + canvasWidth) + 50;

    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';

    for (let m = Math.max(100, startMeter); m <= endMeter; m += 100) {
      const wx = this.metersToWorldX(m);
      const sx = wx - cameraX;
      if (sx < -40 || sx > canvasWidth + 40) continue;
      const sy = this.getRoadY(wx, canvasHeight);

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2);
      ctx.lineTo(sx, sy + 18);
      ctx.stroke();

      ctx.fillStyle = 'rgba(248, 250, 252, 0.58)';
      ctx.fillText(`${m}m`, sx, sy + 30);
    }

    // 세련된 홀로그램 BEST RECORD 라이트 게이트
    if (bestRecordMeters >= 15) {
      const bestWx = this.metersToWorldX(bestRecordMeters);
      const bestSx = bestWx - cameraX;
      if (bestSx >= -90 && bestSx <= canvasWidth + 90) {
        const bestSy = this.getRoadY(bestWx, canvasHeight);
        const beamGrad = ctx.createLinearGradient(bestSx, bestSy, bestSx, bestSy - 110);
        beamGrad.addColorStop(0, 'rgba(251, 191, 36, 0.9)');
        beamGrad.addColorStop(0.65, 'rgba(251, 191, 36, 0.25)');
        beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');

        ctx.fillStyle = beamGrad;
        ctx.fillRect(bestSx - 3, bestSy - 110, 6, 110);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bestSx, bestSy);
        ctx.lineTo(bestSx, bestSy - 96);
        ctx.stroke();

        // 미니멀 글래스 태그
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bestSx - 42, bestSy - 118, 84, 20, 99);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = '800 10px "JetBrains Mono", sans-serif';
        ctx.fillText(`BEST ${bestRecordMeters}m`, bestSx, bestSy - 104);
      }
    }
    ctx.restore();
  }
}

window.NeonRoad = NeonRoad;
