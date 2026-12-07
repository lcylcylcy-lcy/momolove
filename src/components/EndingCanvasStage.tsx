import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { KAWAKATSU_FACE_URL } from '../data/storyData';
import { EndingId } from '../types/game';
import { loadCanvasImage, safeCanvasToDataUrl } from '../utils/imageLoader';

export interface EndingCanvasStageHandle {
  capturePosterDataUrl: () => string | null;
}

interface EndingCanvasStageProps {
  endingId: EndingId;
  playerPhoto: string | null;
  playerName: string;
  kawakatsuPhotoUrl?: string;
  fullScreen?: boolean;
}

const POSTER_META: Record<
  EndingId,
  {
    num: string;
    genre: string;
    kicker: string;
    title: string;
    subtitle: string;
    accent: string;
    accentSoft: string;
    tagline: string;
  }
> = {
  campus_true: {
    num: '01',
    genre: 'ROMANTIC FANTASY',
    kicker: 'SHENCHUAN PICTURES PRESENTS · A YOUTH PROMISE',
    title: '櫻花樹下的破繭約定',
    subtitle: 'WINGS OF THE CHERRY BLOSSOM',
    accent: '#fde68a',
    accentSoft: '#f9a8d4',
    tagline: '「當金色蝶翼展開，整個春天都只聽見我們的心跳。」',
  },
  campus_sweet: {
    num: '02',
    genre: 'YOUTH ROMANCE',
    kicker: 'SHENCHUAN PICTURES PRESENTS · GOLDEN HOUR',
    title: '微甜櫻花戀人寫真',
    subtitle: 'RIVERSIDE AFTERGLOW',
    accent: '#fbcfe8',
    accentSoft: '#fda4af',
    tagline: '「並肩慢跑的河堤風聲，把那一秒永遠定格在底片裡。」',
  },
  office_true: {
    num: '03',
    genre: 'LUXURY GALA',
    kicker: 'SHENCHUAN GROUP 88F · GRAND PREMIERE',
    title: '深川 88F 婚禮世紀海報',
    subtitle: 'ETERNAL VOW IN THE SKYLINE',
    accent: '#e2c28b',
    accentSoft: '#fda4af',
    tagline: '「整座城市的煙火，今晚只為這枚婚約而綻放。」',
  },
  office_sweet: {
    num: '04',
    genre: 'NEO-NOIR ROMANCE',
    kicker: 'SHENCHUAN PICTURES PRESENTS · AFTER HOURS',
    title: '首席秘書的暮色拿鐵',
    subtitle: 'RAIN & AMBER NIGHTFALL',
    accent: '#fcd34d',
    accentSoft: '#fb7185',
    tagline: '「霓虹與雨滴落在落地窗外，唯有這杯拿鐵與你溫熱。」',
  },
  fantasy_true: {
    num: '05',
    genre: 'EPIC FANTASY',
    kicker: 'CHRONICLE OF THE STAR PALADIN',
    title: '星辰聖騎士永世誓約',
    subtitle: 'OATH OF THE ASTRAL BLADE',
    accent: '#fde047',
    accentSoft: '#c4b5fd',
    tagline: '「以聖劍與星環為名，穿越萬千宇宙也要守護身旁的你。」',
  },
  fantasy_sweet: {
    num: '06',
    genre: 'ARCANE DUO',
    kicker: 'TALES OF THE PRISM SANCTUM',
    title: '魔法陣純愛雙人搭檔',
    subtitle: 'RESONANCE OF TWO SOULS',
    accent: '#d8b4fe',
    accentSoft: '#93c5fd',
    tagline: '「魔力水晶折映出的每一道虹光，都是戀愛共鳴。」',
  },
  yoyo_true: {
    num: '07',
    genre: 'NEON CONCERT',
    kicker: 'LIVE ARENA TOUR · SPECIAL EDITION',
    title: '垃圾車唱跳雙人巨星',
    subtitle: 'GOLDEN TRUCK SUPERSTARS',
    accent: '#fde047',
    accentSoft: '#f472b6',
    tagline: '「全場燈海沸騰！今晚的安可曲只和最愛的你一起跳。」',
  },
  yoyo_sweet: {
    num: '08',
    genre: 'POP MUSICAL',
    kicker: 'MORNING BROADCAST SPECIAL',
    title: '冬瓜哥哥與快樂舞伴',
    subtitle: 'SUNSHINE RHYTHM PARADE',
    accent: '#fef08a',
    accentSoft: '#38bdf8',
    tagline: '「竹蜻蜓旋轉起飛，所有煩惱都跟著旋律消失了。」',
  },
  campus_horror_escape: {
    num: '09',
    genre: 'INFIRMARY THRILLER',
    kicker: 'CAMPUS BLACKOUT · SURVIVOR ARCHIVE #09',
    title: '破曉保健室奇蹟逃生',
    subtitle: 'SHATTERED GLASSES AT DAWN',
    accent: '#fb923c',
    accentSoft: '#ef4444',
    tagline: '「走廊盡頭照進晨光的那一刻，碎鏡片裡仍有血絲視線。」',
  },
  campus_horror_trapped: {
    num: '10',
    genre: 'GIANT STALKER HORROR',
    kicker: 'INFIRMARY DOORWAY · SIGNAL 0xFF1688',
    title: '被巨大川勝困在暗室',
    subtitle: 'LOOMING SHADOW IN THE DOORWAY',
    accent: '#ef4444',
    accentSoft: '#fda4af',
    tagline: '「手電筒照過去時……變大隻的他正歪著頭伸長雙臂堵住門口。」',
  },
  office_horror_escape: {
    num: '11',
    genre: 'ELEVATOR SURVIVAL',
    kicker: 'SHENCHUAN TOWER 88F · BREACH REPORT',
    title: '88F 急墜電梯強行破門',
    subtitle: 'CABLES SNAPPED · DAWN ESCAPE',
    accent: '#f59e0b',
    accentSoft: '#fca5a5',
    tagline: '「鋼索在身後崩斷，你從扭曲的銀色電梯門縫逃出生天。」',
  },
  office_horror_trapped: {
    num: '12',
    genre: 'CORPORATE HORROR',
    kicker: 'CCTV FLOOR 88 · PERMANENT CONTRACT',
    title: '囚禁於 88F 專屬密室',
    subtitle: 'FLOOR 88 LOCKED FOREVER',
    accent: '#dc2626',
    accentSoft: '#fde68a',
    tagline: '「監控亮起血紅燈號——巨大化的總裁封死了整座電梯井。」',
  },
  fantasy_horror_escape: {
    num: '13',
    genre: 'DARK FANTASY',
    kicker: 'DEMON CITADEL · SHATTERED PENTAGRAM',
    title: '斬斷血紅召魔陣逃生',
    subtitle: 'EXCALIBUR VS CURSED RITUAL',
    accent: '#c084fc',
    accentSoft: '#f43f5e',
    tagline: '「五枚聖光符文同時炸裂，你斬斷封印穿過破碎傳送門！」',
  },
  fantasy_horror_trapped: {
    num: '14',
    genre: 'DARK COLOSSUS',
    kicker: 'ABYSSAL SANCTUM · SHADOW SEAL',
    title: '墮落巨人法陣封印',
    subtitle: 'LOOMING ABOVE THE FALLEN ALTAR',
    accent: '#e11d48',
    accentSoft: '#d8b4fe',
    tagline: '「化為漆黑巨人的墮落聖騎士張開細長雙臂，將你鎖進法陣深處。」',
  },
  yoyo_horror_escape: {
    num: '15',
    genre: 'ANALOG HORROR',
    kicker: 'BROADCAST HIJACK · STUDIO BLACKOUT',
    title: '砸毀午夜電視攝影棚',
    subtitle: 'BROKEN CRT · SILENCED ANTHEM',
    accent: '#38bdf8',
    accentSoft: '#fb7185',
    tagline: '「倒轉的《給愛麗絲》戛然而止，你逃出了滿地碎玻璃的棚內。」',
  },
  yoyo_horror_trapped: {
    num: '16',
    genre: 'ANALOG HORROR',
    kicker: 'CHANNEL 0xFF1688 · ENDLESS ENCORE',
    title: '永遠鎖進午夜電視裡',
    subtitle: 'TRAPPED INSIDE THE STATIC SCREEN',
    accent: '#f43f5e',
    accentSoft: '#fef08a',
    tagline: '「雪花雜訊關不掉了喔……來，在電視機裡永遠陪哥哥唱跳吧。」',
  },
  meta_true: {
    num: '17',
    genre: 'CYBERPUNK SCI-FI',
    kicker: 'FOURTH WALL BREACH · SYSTEM OVERRIDE',
    title: '跨越次元的永久共犯',
    subtitle: 'BEYOND CODE 0xFF1688',
    accent: '#6ee7b7',
    accentSoft: '#34d399',
    tagline: '「就算改寫所有劇本與程式碼，我依然第一眼認出螢幕前的你。」',
  },
  meta_reset: {
    num: '18',
    genre: 'TIME LOOP SCI-FI',
    kicker: 'CHRONOS PROTOCOL · TIMELINE ZERO',
    title: '重整輪迴前的微笑',
    subtitle: 'BEFORE THE TIMELINE RESETS',
    accent: '#5eead4',
    accentSoft: '#a7f3d0',
    tagline: '「在時間倒轉歸零之前，請記得我這次愛上你的弧度。」',
  },
};

function createFilmGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const imgData = tctx.createImageData(128, 128);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 28;
  }
  tctx.putImageData(imgData, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

function drawCoverCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  img: HTMLImageElement | null,
  fallbackBg: string,
  fallbackLabel: string,
  tintColor?: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fallbackBg;
  ctx.fill();
  ctx.clip();

  if (img && (img.naturalWidth > 0 || img.width > 0)) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.max((r * 2) / iw, (r * 2) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } else {
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fallbackLabel, cx, cy + 10);
  }

  // Subtle theatrical rim shading inside portrait circle
  const rimShade = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.45, cx, cy, r);
  rimShade.addColorStop(0, 'rgba(255,255,255,0)');
  rimShade.addColorStop(1, 'rgba(6,8,18,0.34)');
  ctx.fillStyle = rimShade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (tintColor) {
    ctx.fillStyle = tintColor;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
}

function drawKawakatsuHood(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  faceImg: HTMLImageElement | null,
  options?: { isHorror?: boolean; crown?: boolean; propeller?: boolean; glowColor?: string }
) {
  const isHorror = options?.isHorror;

  // Dramatic outer aura behind hood
  if (options?.glowColor) {
    const aura = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.9);
    aura.addColorStop(0, options.glowColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Antennae
  ctx.strokeStyle = isHorror ? '#fecaca' : '#f8fafc';
  ctx.lineWidth = Math.max(5, r * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy - r * 0.78);
  ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 1.38, cx - r * 1.06, cy - r * 1.48);
  ctx.moveTo(cx + r * 0.55, cy - r * 0.78);
  ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.38, cx + r * 1.06, cy - r * 1.48);
  ctx.stroke();

  const bulbGradL = ctx.createRadialGradient(
    cx - r * 1.1,
    cy - r * 1.52,
    2,
    cx - r * 1.06,
    cy - r * 1.48,
    r * 0.24
  );
  bulbGradL.addColorStop(0, '#ffffff');
  bulbGradL.addColorStop(0.45, isHorror ? '#ef4444' : '#fde047');
  bulbGradL.addColorStop(1, isHorror ? '#7f1d1d' : '#ca8a04');
  ctx.fillStyle = bulbGradL;
  ctx.beginPath();
  ctx.arc(cx - r * 1.06, cy - r * 1.48, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  const bulbGradR = ctx.createRadialGradient(
    cx + r * 1.02,
    cy - r * 1.52,
    2,
    cx + r * 1.06,
    cy - r * 1.48,
    r * 0.24
  );
  bulbGradR.addColorStop(0, '#ffffff');
  bulbGradR.addColorStop(0.45, isHorror ? '#ef4444' : '#fde047');
  bulbGradR.addColorStop(1, isHorror ? '#7f1d1d' : '#ca8a04');
  ctx.fillStyle = bulbGradR;
  ctx.beginPath();
  ctx.arc(cx + r * 1.06, cy - r * 1.48, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Pink outer caterpillar hood with 3D specular highlight
  const hoodGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r * 1.34);
  hoodGrad.addColorStop(0, isHorror ? '#be123c' : '#ff6eb4');
  hoodGrad.addColorStop(0.6, isHorror ? '#881337' : '#ff1688');
  hoodGrad.addColorStop(1, isHorror ? '#380510' : '#9d0453');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Red cheek dots on hood
  ctx.fillStyle = isHorror ? '#dc2626' : '#f4130a';
  ctx.beginPath();
  ctx.arc(cx - r * 0.85, cy + r * 0.62, r * 0.23, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.88, cy + r * 0.45, r * 0.21, 0, Math.PI * 2);
  ctx.fill();

  // Kawakatsu face photo inside hood (with sculpted glasses-face fallback if photo fails)
  if (faceImg && (faceImg.naturalWidth > 0 || faceImg.width > 0)) {
    drawCoverCircle(
      ctx,
      cx,
      cy,
      r * 0.96,
      faceImg,
      '#d49b7b',
      '川勝',
      isHorror ? 'rgba(153, 27, 27, 0.36)' : undefined
    );
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = isHorror ? '#9c7872' : '#d49b7b';
    ctx.fill();
    ctx.clip();

    // Subtle 3/4 shading
    const faceShade = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.15, cx, cy, r * 0.96);
    faceShade.addColorStop(0, 'rgba(255, 240, 230, 0.22)');
    faceShade.addColorStop(1, 'rgba(24, 12, 18, 0.32)');
    ctx.fillStyle = faceShade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Dark hair bangs at top
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.05, cy - r * 0.72, r * 0.85, r * 0.38, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    const eyeY = cy - r * 0.1;
    const eyeLX = cx - r * 0.34;
    const eyeRX = cx + r * 0.22;
    ctx.fillStyle = isHorror ? '#0f0507' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(eyeLX, eyeY, r * 0.13, r * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeRX, eyeY, r * 0.13, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isHorror ? '#ef4444' : '#1a110d';
    ctx.beginPath();
    ctx.arc(eyeLX - r * 0.03, eyeY, r * 0.06, 0, Math.PI * 2);
    ctx.arc(eyeRX - r * 0.03, eyeY, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Black-frame silver-trimmed glasses
    ctx.strokeStyle = '#16181c';
    ctx.lineWidth = Math.max(3, r * 0.05);
    ctx.beginPath();
    ctx.roundRect(eyeLX - r * 0.22, eyeY - r * 0.16, r * 0.42, r * 0.3, r * 0.07);
    ctx.roundRect(eyeRX - r * 0.2, eyeY - r * 0.16, r * 0.42, r * 0.3, r * 0.07);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeLX + r * 0.2, eyeY - r * 0.02);
    ctx.lineTo(eyeRX - r * 0.2, eyeY - r * 0.02);
    ctx.stroke();
    // Silver temple accents
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(eyeLX - r * 0.34, eyeY - r * 0.05, r * 0.12, r * 0.05);
    ctx.fillRect(eyeRX + r * 0.22, eyeY - r * 0.05, r * 0.12, r * 0.05);

    // Cheeky 3/4 tongue / smile
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = Math.max(2.5, r * 0.04);
    ctx.beginPath();
    ctx.arc(cx - r * 0.06, cy + r * 0.28, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    if (!isHorror) {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.03, cy + r * 0.46, r * 0.11, r * 0.13, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isHorror) {
      ctx.fillStyle = 'rgba(153, 27, 27, 0.36)';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // Subtle hood inner rim
  ctx.strokeStyle = isHorror ? '#ef4444' : '#ff9ed0';
  ctx.lineWidth = Math.max(3, r * 0.055);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.98, 0, Math.PI * 2);
  ctx.stroke();

  // Eerie horror hollow shadow vignette & subtle hairline veins (without gross blobs)
  if (isHorror) {
    ctx.save();
    const eyeGlow = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 1.15);
    eyeGlow.addColorStop(0, 'rgba(0,0,0,0)');
    eyeGlow.addColorStop(1, 'rgba(5,0,2,0.58)');
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (options?.crown) {
    const crownGrad = ctx.createLinearGradient(cx, cy - r * 1.8, cx, cy - r * 1.15);
    crownGrad.addColorStop(0, '#fef08a');
    crownGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.48, cy - r * 1.18);
    ctx.lineTo(cx - r * 0.36, cy - r * 1.66);
    ctx.lineTo(cx - r * 0.14, cy - r * 1.36);
    ctx.lineTo(cx, cy - r * 1.78);
    ctx.lineTo(cx + r * 0.14, cy - r * 1.36);
    ctx.lineTo(cx + r * 0.36, cy - r * 1.66);
    ctx.lineTo(cx + r * 0.48, cy - r * 1.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 1.32, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options?.propeller) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 1.24, r * 0.42, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - r * 0.5, cy - r * 1.26, r, r * 0.08);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(cx - r * 0.54, cy - r * 1.56, r * 1.08, r * 0.075);
  }
}

function drawAnamorphicFlare(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  color: string
) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const streak = ctx.createLinearGradient(cx - width / 2, cy, cx + width / 2, cy);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(0.45, color);
  streak.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  streak.addColorStop(0.55, color);
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streak;
  ctx.fillRect(cx - width / 2, cy - 3, width, 6);

  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 85);
  glow.addColorStop(0, 'rgba(255,255,255,0.75)');
  glow.addColorStop(0.35, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.14, -size * 0.14, size, 0);
  ctx.quadraticCurveTo(size * 0.14, size * 0.14, 0, size);
  ctx.quadraticCurveTo(-size * 0.14, size * 0.14, -size, 0);
  ctx.quadraticCurveTo(-size * 0.14, -size * 0.14, 0, -size);
  ctx.fill();
  ctx.restore();
}

export const EndingCanvasStage = forwardRef<EndingCanvasStageHandle, EndingCanvasStageProps>(
  ({ endingId, playerPhoto, playerName, kawakatsuPhotoUrl = KAWAKATSU_FACE_URL, fullScreen = false }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useImperativeHandle(ref, () => ({
      capturePosterDataUrl: () => {
        if (!canvasRef.current) return null;
        return safeCanvasToDataUrl(canvasRef.current);
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let active = true;
      let playerImg: HTMLImageElement | null = null;
      let kawakatsuImg: HTMLImageElement | null = null;
      const grainPattern = createFilmGrainPattern(ctx);

      loadCanvasImage(playerPhoto, false).then((img) => {
        if (active) playerImg = img;
      });
      loadCanvasImage(kawakatsuPhotoUrl, false).then((img) => {
        if (active) kawakatsuImg = img;
      });

      const particles = Array.from({ length: 68 }, (_, i) => ({
        x: Math.random() * 900,
        y: Math.random() * 1260,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 0.7 + Math.random() * 2.0,
        size: 3 + (i % 6) * 2.1,
        phase: Math.random() * Math.PI * 2,
      }));

      const bokehMotes = Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 173) % 860) + 20,
        y: ((i * 211) % 1080) + 90,
        r: 18 + (i % 5) * 14,
        phase: i * 0.85,
      }));

      const fireworks: { x: number; y: number; r: number; maxR: number; hue: number; alpha: number }[] = [];
      let animId = 0;
      let t = 0;
      let lastTime = performance.now();

      const draw = (now: number) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        t += dt;

        const W = 900;
        const H = 1260;
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W;
          canvas.height = H;
        }

        ctx.clearRect(0, 0, W, H);
        const pLabel = playerName || '玩家';
        const meta = POSTER_META[endingId];

        // =========================================================================
        // 1. CAMPUS TRUE: Twilight Morpho Sanctuary & Sacred Cherry Blossom Cinema
        // =========================================================================
        if (endingId === 'campus_true') {
          const sky = ctx.createLinearGradient(0, 0, 0, H);
          sky.addColorStop(0, '#0c0824');
          sky.addColorStop(0.38, '#4c1d95');
          sky.addColorStop(0.75, '#be5284');
          sky.addColorStop(1, '#1a0f26');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, H);

          // Crescent moon & halo
          const moonGlow = ctx.createRadialGradient(690, 210, 12, 690, 210, 180);
          moonGlow.addColorStop(0, 'rgba(254, 240, 138, 0.6)');
          moonGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = moonGlow;
          ctx.beginPath();
          ctx.arc(690, 210, 180, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(690, 210, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#251256';
          ctx.beginPath();
          ctx.arc(708, 198, 38, 0, Math.PI * 2);
          ctx.fill();

          // Volumetric god rays from top-left
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 5; i++) {
            const ray = ctx.createLinearGradient(120 + i * 110, 0, 320 + i * 140, 920);
            ray.addColorStop(0, 'rgba(253, 224, 71, 0.14)');
            ray.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = ray;
            ctx.beginPath();
            ctx.moveTo(40 + i * 95, 0);
            ctx.lineTo(150 + i * 95, 0);
            ctx.lineTo(480 + i * 120, 960);
            ctx.lineTo(240 + i * 120, 960);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Giant flapping golden morpho butterfly wings with glowing veins
          const flap = 0.85 + Math.sin(t * 3.8) * 0.16;
          ctx.save();
          ctx.translate(W / 2, 505);
          ctx.scale(flap, 1);
          const wg = ctx.createRadialGradient(0, 0, 30, 0, 0, 410);
          wg.addColorStop(0, 'rgba(253, 224, 71, 0.82)');
          wg.addColorStop(0.5, 'rgba(244, 114, 182, 0.48)');
          wg.addColorStop(1, 'rgba(244, 114, 182, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.ellipse(-185, -72, 205, 128, -0.35, 0, Math.PI * 2);
          ctx.ellipse(185, -72, 205, 128, 0.35, 0, Math.PI * 2);
          ctx.ellipse(-140, 95, 145, 92, 0.4, 0, Math.PI * 2);
          ctx.ellipse(140, 95, 145, 92, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();

          // Tailored school uniforms
          const uniformL = ctx.createLinearGradient(170, 560, 170, 880);
          uniformL.addColorStop(0, '#312e81');
          uniformL.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = uniformL;
          ctx.beginPath();
          ctx.roundRect(180, 560, 240, 320, 58);
          ctx.fill();
          // White shirt collar & crimson ribbon
          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.moveTo(265, 565);
          ctx.lineTo(335, 565);
          ctx.lineTo(300, 645);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(300, 608, 12, 0, Math.PI * 2);
          ctx.fill();

          const uniformR = ctx.createLinearGradient(480, 550, 480, 880);
          uniformR.addColorStop(0, '#ec4899');
          uniformR.addColorStop(1, '#831843');
          ctx.fillStyle = uniformR;
          ctx.beginPath();
          ctx.roundRect(475, 550, 245, 330, 62);
          ctx.fill();

          // Glowing red-gold fate ribbon tying their hands
          ctx.save();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#fb7185';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(285, 725);
          ctx.bezierCurveTo(360, 775, 540, 680, 615, 725);
          ctx.stroke();
          ctx.restore();

          // Hero & Player Couple Portraits with Dual Halos
          drawCoverCircle(ctx, 305, 445, 146, playerImg, '#fce7f3', pLabel);
          ctx.strokeStyle = '#fff1f2';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(305, 445, 150, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 595, 435, 138, kawakatsuImg, { glowColor: 'rgba(244,114,182,0.45)' });

          // Bokeh + foreground sakura storm
          bokehMotes.forEach((m) => {
            ctx.fillStyle = `rgba(253, 224, 71, ${0.06 + Math.sin(t * 1.4 + m.phase) * 0.03})`;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
          });

          particles.forEach((p, idx) => {
            p.x -= 1.4;
            p.y += p.vy * 1.05;
            if (p.x < -20) p.x = W + 20;
            if (p.y > H + 20) p.y = -20;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(t + p.phase);
            ctx.fillStyle = idx % 3 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(251, 207, 232, 0.78)';
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          drawAnamorphicFlare(ctx, W / 2, 725, 620, 'rgba(253, 224, 71, 0.45)');
        }

        // =========================================================================
        // 2. CAMPUS SWEET: 35mm Film Strip & Sunlit Kodak Polaroid Cinema
        // =========================================================================
        else if (endingId === 'campus_sweet') {
          const bg = ctx.createLinearGradient(0, 0, W, H);
          bg.addColorStop(0, '#2e1038');
          bg.addColorStop(0.5, '#9d2c62');
          bg.addColorStop(1, '#4c0519');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Left 35mm film perforation rail
          ctx.fillStyle = 'rgba(10, 12, 22, 0.72)';
          ctx.fillRect(36, 130, 56, 760);
          ctx.fillStyle = 'rgba(255, 241, 242, 0.35)';
          for (let y = 150; y < 870; y += 36) {
            ctx.beginPath();
            ctx.roundRect(48, y, 32, 20, 4);
            ctx.fill();
          }

          // Tilted Collector Polaroid Frame
          ctx.save();
          ctx.translate(W / 2 + 15, 515);
          ctx.rotate(-0.028 + Math.sin(t * 1.4) * 0.01);
          ctx.fillStyle = '#fffdf9';
          ctx.shadowColor = 'rgba(0,0,0,0.55)';
          ctx.shadowBlur = 42;
          ctx.beginPath();
          ctx.roundRect(-310, -340, 620, 695, 20);
          ctx.fill();
          ctx.shadowBlur = 0;

          const innerGrad = ctx.createLinearGradient(0, -305, 0, 230);
          innerGrad.addColorStop(0, '#4f46e5');
          innerGrad.addColorStop(0.55, '#ec4899');
          innerGrad.addColorStop(1, '#fb923c');
          ctx.fillStyle = innerGrad;
          ctx.fillRect(-276, -305, 552, 530);

          drawCoverCircle(ctx, -118, -42, 128, playerImg, '#fce7f3', pLabel);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(-118, -42, 131, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 118, -48, 118, kawakatsuImg);

          // Warm Kodak Portra edge light leak inside Polaroid
          const leak = ctx.createLinearGradient(-276, -305, -60, 225);
          leak.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
          leak.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = leak;
          ctx.fillRect(-276, -305, 552, 530);

          ctx.fillStyle = '#831843';
          ctx.font = 'bold 34px "Cormorant Garamond", "Noto Sans TC", serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${pLabel}  ♥  川勝學長`, 0, 282);
          ctx.fillStyle = '#64748b';
          ctx.font = '600 20px "Noto Sans TC", sans-serif';
          ctx.fillText('深川櫻花河堤 · HAND-IN-HAND MEMORY', 0, 322);
          ctx.restore();

          particles.forEach((p) => {
            p.x -= 1.2;
            p.y += p.vy;
            if (p.x < -15) p.x = W + 15;
            if (p.y > H + 15) p.y = -15;
            ctx.fillStyle = 'rgba(255, 228, 240, 0.85)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.size * 1.3, p.size * 0.65, t + p.phase, 0, Math.PI * 2);
            ctx.fill();
          });

          drawAnamorphicFlare(ctx, W / 2, 220, 560, 'rgba(251, 207, 232, 0.4)');
        }

        // =========================================================================
        // 3. OFFICE TRUE: 88F Black-Tie Penthouse Fireworks Gala
        // =========================================================================
        else if (endingId === 'office_true') {
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#050814');
          bg.addColorStop(0.5, '#1d102a');
          bg.addColorStop(1, '#260c20');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Lit metropolitan skyscrapers
          for (let i = 0; i < 18; i++) {
            const bw = 46;
            const bh = 220 + ((i * 67) % 240);
            ctx.fillStyle = '#090e1c';
            ctx.fillRect(i * 52, H - bh - 120, bw, bh + 120);
            ctx.fillStyle = 'rgba(253, 230, 138, 0.22)';
            for (let wy = H - bh - 100; wy < H - 150; wy += 22) {
              if ((i + wy) % 3 !== 0) {
                ctx.fillRect(i * 52 + 8, wy, 10, 10);
                ctx.fillRect(i * 52 + 26, wy, 10, 10);
              }
            }
          }

          // Multi-burst Champagne Fireworks
          if (Math.random() < 0.09) {
            fireworks.push({
              x: 110 + Math.random() * (W - 220),
              y: 165 + Math.random() * 240,
              r: 6,
              maxR: 90 + Math.random() * 60,
              hue: Math.random() > 0.45 ? 42 : 342,
              alpha: 1,
            });
          }
          for (let i = fireworks.length - 1; i >= 0; i--) {
            const fw = fireworks[i];
            fw.r += dt * 95;
            fw.alpha = Math.max(0, 1 - fw.r / fw.maxR);
            if (fw.alpha <= 0) {
              fireworks.splice(i, 1);
              continue;
            }
            for (let k = 0; k < 18; k++) {
              const ang = (k / 18) * Math.PI * 2;
              const px = fw.x + Math.cos(ang) * fw.r;
              const py = fw.y + Math.sin(ang) * fw.r;
              ctx.fillStyle = `hsla(${fw.hue}, 95%, 74%, ${fw.alpha})`;
              ctx.beginPath();
              ctx.arc(px, py, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Ornate Double Gold Cathedral Arch
          ctx.strokeStyle = '#e2c28b';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(95, 890);
          ctx.lineTo(95, 420);
          ctx.arc(W / 2, 420, 355, Math.PI, 0);
          ctx.lineTo(W - 95, 890);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(226, 194, 139, 0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(118, 890);
          ctx.lineTo(118, 420);
          ctx.arc(W / 2, 420, 332, Math.PI, 0);
          ctx.lineTo(W - 118, 890);
          ctx.stroke();

          // White wedding gown + Black Velvet Tuxedo
          ctx.fillStyle = '#fff5f7';
          ctx.beginPath();
          ctx.moveTo(295, 580);
          ctx.quadraticCurveTo(185, 735, 145, 895);
          ctx.lineTo(445, 895);
          ctx.quadraticCurveTo(405, 735, 295, 580);
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(605, 575);
          ctx.lineTo(470, 895);
          ctx.lineTo(740, 895);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(593, 595);
          ctx.lineTo(617, 595);
          ctx.lineTo(605, 705);
          ctx.closePath();
          ctx.fill();

          drawCoverCircle(ctx, 295, 455, 138, playerImg, '#fce7f3', pLabel);
          ctx.strokeStyle = '#e2c28b';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(295, 455, 141, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 605, 445, 130, kawakatsuImg, { glowColor: 'rgba(226,194,139,0.45)' });

          // Interlocking diamond rings with star glints
          const ringPulse = Math.sin(t * 2.5) * 3;
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(W / 2 - 26, 705 + ringPulse, 38, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#f4a6b8';
          ctx.beginPath();
          ctx.arc(W / 2 + 26, 705 - ringPulse, 38, 0, Math.PI * 2);
          ctx.stroke();
          drawStarGlint(ctx, W / 2 - 48, 675 + ringPulse, 16, '#ffffff');
          drawStarGlint(ctx, W / 2 + 48, 675 - ringPulse, 14, '#fef08a');

          drawAnamorphicFlare(ctx, W / 2, 705, 640, 'rgba(226, 194, 139, 0.45)');
        }

        // =========================================================================
        // 4. OFFICE SWEET: Rainy Neon Wong Kar-wai Rooftop Latte
        // =========================================================================
        else if (endingId === 'office_sweet') {
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#0f102e');
          bg.addColorStop(0.55, '#6b143b');
          bg.addColorStop(1, '#92400e');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Out-of-focus city bokeh lights outside rainy glass
          bokehMotes.forEach((m, i) => {
            ctx.fillStyle =
              i % 2 === 0
                ? `rgba(251, 191, 36, ${0.14 + Math.sin(t + m.phase) * 0.04})`
                : `rgba(244, 114, 182, ${0.12 + Math.cos(t + m.phase) * 0.04})`;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r * 1.25, 0, Math.PI * 2);
            ctx.fill();
          });

          // Window frame mullions
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = 5;
          ctx.strokeRect(56, 155, W - 112, 740);
          ctx.beginPath();
          ctx.moveTo(W / 2, 155);
          ctx.lineTo(W / 2, 895);
          ctx.stroke();

          // Suits with warm amber rim
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.roundRect(180, 565, 235, 320, 44);
          ctx.roundRect(485, 555, 240, 330, 44);
          ctx.fill();

          drawCoverCircle(ctx, 298, 445, 134, playerImg, '#fce7f3', pLabel);
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(298, 445, 137, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 602, 435, 128, kawakatsuImg, { glowColor: 'rgba(251,191,36,0.35)' });

          // Steaming Latte Mug
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.roundRect(W / 2 - 52, 735, 104, 90, [10, 10, 32, 32]);
          ctx.fill();
          for (let i = 0; i < 6; i++) {
            const cyc = (t * 0.55 + i * 0.18) % 1;
            ctx.globalAlpha = 1 - cyc;
            ctx.fillStyle = '#fecdd3';
            ctx.font = '28px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('♥', W / 2 + Math.sin(t * 2 + i) * 28, 720 - cyc * 135);
          }
          ctx.globalAlpha = 1;

          // Rain streaks sliding down window glass
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 2;
          particles.slice(0, 38).forEach((p) => {
            p.y += p.vy * 4.2;
            p.x -= 0.45;
            if (p.y > H) {
              p.y = -20;
              p.x = Math.random() * W;
            }
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 4, p.y + 24);
            ctx.stroke();
          });

          drawAnamorphicFlare(ctx, W / 2, 755, 580, 'rgba(252, 211, 77, 0.42)');
        }

        // =========================================================================
        // 5 & 6. FANTASY TRUE / SWEET: Arcane Astrolabe & Starlight Excalibur
        // =========================================================================
        else if (endingId === 'fantasy_true' || endingId === 'fantasy_sweet') {
          const isTrue = endingId === 'fantasy_true';
          const bg = ctx.createRadialGradient(W / 2, 490, 40, W / 2, 490, 680);
          bg.addColorStop(0, isTrue ? '#4c1d95' : '#6b21a8');
          bg.addColorStop(0.55, '#1e1042');
          bg.addColorStop(1, '#060714');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Dual counter-rotating sacred astrolabe magic circles
          ctx.save();
          ctx.translate(W / 2, 495);
          ctx.rotate(t * 0.42);
          ctx.strokeStyle = isTrue ? 'rgba(253, 224, 71, 0.78)' : 'rgba(216, 180, 254, 0.78)';
          ctx.lineWidth = 3.5;
          [340, 285, 225].forEach((r) => {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
          });
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 340, Math.sin(a) * 340);
            ctx.lineTo(Math.cos(a + (Math.PI * 2) / 3) * 340, Math.sin(a + (Math.PI * 2) / 3) * 340);
            ctx.stroke();
          }
          ctx.rotate(-t * 0.85);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 312, Math.sin(a) * 312, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Cloaks & Armored Pauldrons
          ctx.fillStyle = isTrue ? '#312e81' : '#581c87';
          ctx.beginPath();
          ctx.roundRect(180, 580, 240, 320, 48);
          ctx.roundRect(480, 575, 245, 325, 48);
          ctx.fill();

          drawCoverCircle(ctx, 305, 455, 134, playerImg, '#e0e7ff', pLabel);
          ctx.strokeStyle = isTrue ? '#fde047' : '#d8b4fe';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(305, 455, 138, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 595, 450, 128, kawakatsuImg, {
            crown: isTrue,
            glowColor: isTrue ? 'rgba(253,224,71,0.45)' : 'rgba(192,132,252,0.45)',
          });

          // Floating Excalibur Blade or Faceted Mana Crystal
          const hy = Math.sin(t * 2.5) * 12;
          ctx.save();
          ctx.translate(W / 2, 745 + hy);
          if (isTrue) {
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(-9, -120, 18, 148);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-42, 24, 84, 12);
            ctx.fillStyle = '#9f1239';
            ctx.fillRect(-7, 36, 14, 38);
            drawStarGlint(ctx, 0, -124, 24, '#ffffff');
          } else {
            ctx.fillStyle = '#d8b4fe';
            ctx.beginPath();
            ctx.moveTo(0, -86);
            ctx.lineTo(44, 0);
            ctx.lineTo(0, 86);
            ctx.lineTo(-44, 0);
            ctx.closePath();
            ctx.fill();
            drawStarGlint(ctx, 0, 0, 26, '#ffffff');
          }
          ctx.restore();

          // Rising mana embers
          particles.slice(0, 40).forEach((p) => {
            p.y -= p.vy * 1.4;
            if (p.y < -15) p.y = H + 15;
            ctx.fillStyle = isTrue ? 'rgba(253,224,71,0.72)' : 'rgba(216,180,254,0.72)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          });

          drawAnamorphicFlare(ctx, W / 2, 745 + hy, 620, 'rgba(196, 181, 253, 0.5)');
        }

        // =========================================================================
        // 7 & 8. YOYO TRUE / SWEET: Electric Concert Tour & Golden Truck Encore
        // =========================================================================
        else if (endingId === 'yoyo_true' || endingId === 'yoyo_sweet') {
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#0284c7');
          bg.addColorStop(0.5, '#9333ea');
          bg.addColorStop(1, '#be185d');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Stadium Volumetric Laser Beams
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 5; i++) {
            const ang = Math.sin(t * 2.2 + i * 1.3) * 0.34;
            ctx.save();
            ctx.translate(110 + i * 170, 0);
            ctx.rotate(ang);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.22)' : 'rgba(56, 189, 248, 0.22)';
            ctx.beginPath();
            ctx.moveTo(-18, 0);
            ctx.lineTo(18, 0);
            ctx.lineTo(140, H);
            ctx.lineTo(-140, H);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();

          // Idol Stage Outfits
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.roundRect(185, 580, 230, 260, 48);
          ctx.fill();
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.roundRect(485, 575, 235, 265, 48);
          ctx.fill();

          drawCoverCircle(ctx, 305, 455, 134, playerImg, '#fef08a', pLabel);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(305, 455, 138, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 595, 450, 128, kawakatsuImg, {
            propeller: true,
            glowColor: 'rgba(250, 204, 21, 0.45)',
          });

          // Glossy Concert Stage & LED Equalizer Bars
          ctx.fillStyle = '#140e33';
          ctx.fillRect(0, 825, W, 435);
          for (let b = 0; b < 28; b++) {
            const bh = 16 + Math.abs(Math.sin(t * 7 + b * 0.7)) * 44;
            ctx.fillStyle = b % 2 === 0 ? 'rgba(250,204,21,0.45)' : 'rgba(244,114,182,0.45)';
            ctx.fillRect(b * 32 + 6, 825 - bh, 20, bh);
          }

          // Driving Animated Golden Garbage Truck
          const truckX = ((t * 175) % (W + 240)) - 120;
          const bounce = Math.abs(Math.sin(t * 14)) * 4;
          ctx.save();
          ctx.translate(truckX, 795 - bounce);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-74, -36, 100, 58);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(26, -24, 46, 46);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(42, -16, 22, 16);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(-88, -20, 18, 40);
          ctx.fillStyle = Math.sin(t * 16) > 0 ? '#f97316' : '#fef08a';
          ctx.beginPath();
          ctx.arc(48, -30, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.arc(-42, 24, 15, 0, Math.PI * 2);
          ctx.arc(44, 24, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ['♪', '♫', '★', '♥'].forEach((sym, i) => {
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 42px sans-serif';
            ctx.fillText(sym, 120 + i * 215 + Math.sin(t * 2 + i) * 24, 245 + Math.cos(t * 4 + i) * 20);
          });

          drawAnamorphicFlare(ctx, W / 2, 310, 620, 'rgba(250, 204, 21, 0.45)');
        }

        // =========================================================================
        // 9–16. ROUTE-SPECIFIC HORROR MOVIE POSTERS (4 ESCAPES + 4 TRAPPED)
        // =========================================================================
        else if (endingId.endsWith('horror_escape')) {
          const themeMap = {
            campus_horror_escape: { bg: '#0c0305', shard: '#7f1d1d', beam: '#fde68a', accent: '#fb923c', ecg: '#34d399', motif: 'infirmary' },
            office_horror_escape: { bg: '#06080f', shard: '#450a0a', beam: '#fef3c7', accent: '#f59e0b', ecg: '#fbbf24', motif: 'elevator' },
            fantasy_horror_escape: { bg: '#0a0312', shard: '#581c87', beam: '#e9d5ff', accent: '#c084fc', ecg: '#a855f7', motif: 'pentagram' },
            yoyo_horror_escape: { bg: '#030812', shard: '#881337', beam: '#bae6fd', accent: '#38bdf8', ecg: '#38bdf8', motif: 'crt' },
          };
          const th = themeMap[endingId as keyof typeof themeMap] || themeMap.campus_horror_escape;
          ctx.fillStyle = th.bg;
          ctx.fillRect(0, 0, W, H);

          // Route-specific terror backdrop detail
          if (th.motif === 'elevator') {
            // Torn elevator steel cables & 88F floor sparks
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
            ctx.lineWidth = 4;
            for (let c = 0; c < 6; c++) {
              ctx.beginPath();
              ctx.moveTo(140 + c * 110, 0);
              ctx.lineTo(130 + c * 110 + Math.sin(t * 5 + c) * 18, 860);
              ctx.stroke();
            }
          } else if (th.motif === 'pentagram') {
            ctx.save();
            ctx.translate(W / 2, 500);
            ctx.rotate(-t * 0.4);
            ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, 320, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else if (th.motif === 'crt') {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            for (let y = 0; y < H; y += 10) ctx.fillRect(0, y, W, 3);
          }

          // Left shard: crimson bloodshot Kawakatsu staring through crack
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(W * 0.56, 0);
          ctx.lineTo(W * 0.42, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.clip();
          drawKawakatsuHood(ctx, 245, 515, 175, kawakatsuImg, {
            isHorror: true,
            crown: th.motif === 'pentagram',
            propeller: th.motif === 'crt',
            glowColor: 'rgba(220,38,38,0.6)',
          });
          ctx.restore();

          // Diagonal glass/steel fracture
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(W * 0.56, 0);
          ctx.lineTo(W * 0.49, 440);
          ctx.lineTo(W * 0.52, 620);
          ctx.lineTo(W * 0.42, H);
          ctx.stroke();

          // Right shard: Dawn Escape Portal / Pried Doorway
          const exitBeam = ctx.createLinearGradient(420, 170, W, 920);
          exitBeam.addColorStop(0, th.beam);
          exitBeam.addColorStop(1, 'rgba(251, 146, 60, 0.08)');
          ctx.fillStyle = exitBeam;
          ctx.beginPath();
          ctx.moveTo(540, 180);
          ctx.lineTo(830, 180);
          ctx.lineTo(860, 920);
          ctx.lineTo(395, 920);
          ctx.closePath();
          ctx.fill();

          drawCoverCircle(ctx, 640, 505, 134, playerImg, '#1e293b', pLabel);
          ctx.strokeStyle = th.accent;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(640, 505, 137, 0, Math.PI * 2);
          ctx.stroke();

          // Glowing Survivor ECG Pulse
          ctx.save();
          ctx.strokeStyle = th.ecg;
          ctx.shadowColor = th.ecg;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let x = 40; x < W - 40; x += 4) {
            const phase = ((x + t * 280) % 180) / 180;
            let yOff = 0;
            if (phase > 0.42 && phase < 0.48) yOff = -58;
            else if (phase >= 0.48 && phase < 0.54) yOff = 38;
            const y = 835 + yOff;
            if (x === 40) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }
        else if (endingId.endsWith('horror_trapped')) {
          const isOfficeH = endingId === 'office_horror_trapped';
          const isFantasyH = endingId === 'fantasy_horror_trapped';
          const isYoyoH = endingId === 'yoyo_horror_trapped';

          const bg = ctx.createRadialGradient(W / 2, 480, 40, W / 2, 480, 680);
          bg.addColorStop(0, isFantasyH ? '#3b0764' : isYoyoH ? '#1e061e' : isOfficeH ? '#36040a' : '#450512');
          bg.addColorStop(1, '#040002');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Route-unique Horror Backdrop Architecture
          if (isOfficeH) {
            // 88F Elevator Cage Bars + CCTV Timestamp
            ctx.strokeStyle = 'rgba(220, 38, 38, 0.38)';
            ctx.lineWidth = 10;
            for (let bx = 90; bx < W; bx += 120) {
              ctx.beginPath();
              ctx.moveTo(bx, 130);
              ctx.lineTo(bx, 910);
              ctx.stroke();
            }
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 20px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText('CAM 88F · ELEVATOR OVERRIDE LOCKED', W - 52, 178);
          } else if (isFantasyH) {
            // Eldritch Cursed Crimson Pentagram
            ctx.save();
            ctx.translate(W / 2, 520);
            ctx.rotate(t * 0.25);
            ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, 340, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 5; i++) {
              const a1 = (i / 5) * Math.PI * 2 - Math.PI / 2;
              const a2 = ((i + 2) / 5) * Math.PI * 2 - Math.PI / 2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a1) * 340, Math.sin(a1) * 340);
              ctx.lineTo(Math.cos(a2) * 340, Math.sin(a2) * 340);
              ctx.stroke();
            }
            ctx.restore();
          } else if (isYoyoH) {
            // Giant Retro CRT Television Bezel framing the horror
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.roundRect(58, 150, W - 116, 750, 42);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            for (let s = 0; s < 55; s++) {
              ctx.fillRect(((s * 173 + Math.floor(t * 600)) % (W - 140)) + 70, 170 + ((s * 97) % 700), 42, 4);
            }
          }

          // Towering Elongated Giant Arms stretching across the doorway edges
          ctx.save();
          ctx.strokeStyle = '#9c526b';
          ctx.lineWidth = 26;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(W / 2 - 140, 495);
          ctx.lineTo(110, 415);
          ctx.lineTo(52, 820);
          ctx.moveTo(W / 2 + 140, 495);
          ctx.lineTo(W - 110, 415);
          ctx.lineTo(W - 52, 820);
          ctx.stroke();
          ctx.restore();

          // Giant Towering Looming Caterpillar Torso
          ctx.fillStyle = '#881337';
          ctx.beginPath();
          ctx.ellipse(W / 2, 700, 290, 260, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#9f1239';
          ctx.beginPath();
          ctx.ellipse(W / 2, 595, 245, 190, 0, 0, Math.PI * 2);
          ctx.fill();

          drawKawakatsuHood(ctx, W / 2, 345, 178, kawakatsuImg, {
            isHorror: true,
            crown: isFantasyH,
            propeller: isYoyoH,
            glowColor: 'rgba(220,38,38,0.5)',
          });

          // Bound Player Portrait on Kawakatsu's chest
          const trembleX = Math.sin(t * 28) * 2.4;
          const trembleY = Math.cos(t * 24) * 1.9;
          const px = W / 2 + trembleX;
          const py = 670 + trembleY;

          drawCoverCircle(ctx, px, py, 130, playerImg, '#1e293b', pLabel, 'rgba(127, 29, 29, 0.34)');
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(px, py, 133, 0, Math.PI * 2);
          ctx.stroke();

          // Route-colored binding restraints
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = 16;
          ctx.strokeStyle = isOfficeH ? '#dc2626' : isFantasyH ? '#be123c' : '#ff4fa3';
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.moveTo(px - 225, py - 115);
          ctx.lineTo(px + 225, py + 115);
          ctx.moveTo(px + 225, py - 115);
          ctx.lineTo(px - 225, py + 115);
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = 'rgba(255, 228, 240, 0.45)';
          ctx.lineWidth = 4;
          ctx.stroke();

          const tapeText = isOfficeH
            ? 'FLOOR 88 · 總裁終身鎖死 · DO NOT LEAVE'
            : isFantasyH
              ? 'SEALED · 墮落巨人法陣封印 · 0xFF1688'
              : isYoyoH
                ? 'ON AIR FOREVER · 鎖進午夜兒歌頻道'
                : 'LOCKED · 被巨大川勝封鎖暗室 · 0xFF1688';
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(px - 255, py + 86, 510, 36);
          ctx.fillStyle = '#fef2f2';
          ctx.font = 'bold 17px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(tapeText, px, py + 110);

          // Padlock
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.roundRect(px - 26, py - 16, 52, 46, 10);
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(px, py - 20, 18, Math.PI, 0);
          ctx.stroke();
          ctx.restore();

          // Blinking Bloodshot Stalker Eyes
          [
            [135, 250],
            [765, 250],
            [125, 815],
            [775, 815],
          ].forEach(([ex, ey], idx) => {
            const blink = Math.abs(Math.sin(t * 1.5 + idx)) < 0.08 ? 0.12 : 1;
            ctx.save();
            ctx.translate(ex, ey);
            ctx.scale(1, blink);
            ctx.fillStyle = '#fee2e2';
            ctx.beginPath();
            ctx.ellipse(0, 0, 30, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(Math.sin(t * 2) * 6, 0, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(Math.sin(t * 2) * 6, 0, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          // Horror scanlines
          ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
          for (let y = 0; y < H; y += 8) {
            ctx.fillRect(0, y, W, 2);
          }
        }

        // =========================================================================
        // 11 & 12. META TRUE / RESET: Fourth Wall Matrix & Chronos Cyber Cinema
        // =========================================================================
        else {
          const isTrue = endingId === 'meta_true';
          ctx.fillStyle = '#021714';
          ctx.fillRect(0, 0, W, H);

          // Perspective horizon grid
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
          ctx.lineWidth = 1.5;
          for (let i = -8; i <= 8; i++) {
            ctx.beginPath();
            ctx.moveTo(W / 2 + i * 32, 620);
            ctx.lineTo(W / 2 + i * 165, H);
            ctx.stroke();
          }

          ctx.font = 'bold 16px "JetBrains Mono", monospace';
          particles.forEach((p, idx) => {
            p.y += isTrue ? 2.0 : -2.0;
            if (p.y > H + 15) p.y = -15;
            if (p.y < -15) p.y = H + 15;
            ctx.fillStyle = isTrue ? 'rgba(52, 211, 153, 0.48)' : 'rgba(45, 212, 191, 0.48)';
            ctx.fillText(idx % 2 === 0 ? '0xFF1688' : '<3', p.x, p.y);
          });

          // Beating wireframe parametric heart or Chronos Time Rings
          ctx.save();
          ctx.translate(W / 2, 515);
          if (isTrue) {
            const s = 1 + Math.sin(t * 3.8) * 0.06;
            ctx.scale(s, s);
            ctx.strokeStyle = '#34d399';
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
              const x = 16 * Math.pow(Math.sin(a), 3) * 18;
              const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 18;
              if (a === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          } else {
            ctx.rotate(-t * 0.7);
            ctx.strokeStyle = '#5eead4';
            ctx.lineWidth = 5;
            [225, 285, 345].forEach((r, i) => {
              ctx.beginPath();
              ctx.arc(0, 0, r, i, i + Math.PI * 1.45);
              ctx.stroke();
            });
          }
          ctx.restore();

          drawCoverCircle(ctx, 305, 495, 134, playerImg, '#064e3b', pLabel);
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(305, 495, 138, 0, Math.PI * 2);
          ctx.stroke();

          drawKawakatsuHood(ctx, 595, 490, 128, kawakatsuImg, {
            crown: true,
            glowColor: 'rgba(52, 211, 153, 0.45)',
          });

          drawAnamorphicFlare(ctx, W / 2, 495, 680, 'rgba(110, 231, 183, 0.45)');
        }

        // =========================================================================
        // SHARED THEATRICAL MOVIE POSTER FINISHING ENGINE
        // =========================================================================

        // 1. Subtle 35mm Cinema Grain Overlay
        if (grainPattern) {
          ctx.save();
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = grainPattern;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }

        // 2. Dramatic Edge Vignette for Depth
        const topGrad = ctx.createLinearGradient(0, 0, 0, 210);
        topGrad.addColorStop(0, 'rgba(4, 6, 16, 0.86)');
        topGrad.addColorStop(1, 'rgba(4, 6, 16, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, W, 210);

        const bottomGrad = ctx.createLinearGradient(0, H - 390, 0, H);
        bottomGrad.addColorStop(0, 'rgba(4, 6, 16, 0)');
        bottomGrad.addColorStop(0.35, 'rgba(4, 6, 16, 0.78)');
        bottomGrad.addColorStop(1, 'rgba(4, 6, 16, 0.96)');
        ctx.fillStyle = bottomGrad;
        ctx.fillRect(0, H - 390, W, 390);

        // 3. Art-Deco Foil Inner Border & Corner Filigree
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(24, 24, W - 48, H - 48);

        ctx.strokeStyle = meta.accent;
        ctx.lineWidth = 2.5;
        const cLen = 36;
        [
          [24, 24, 1, 1],
          [W - 24, 24, -1, 1],
          [24, H - 24, 1, -1],
          [W - 24, H - 24, -1, -1],
        ].forEach(([cx, cy, sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(cx + sx * cLen, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + sy * cLen);
          ctx.stroke();
        });

        // 4. Upper Theatrical Studio Header
        ctx.textAlign = 'center';
        ctx.fillStyle = meta.accent;
        ctx.font = 'bold 16px "JetBrains Mono", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(meta.kicker, W / 2, 118);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.fillText(`STARRING  ${pLabel.toUpperCase()}  &  KAWAKATSU   ·   ${meta.genre}`, W / 2, 148);

        // 5. Blockbuster Title Lockup (above compact bottom bar)
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 18;
        const titleGrad = ctx.createLinearGradient(0, 900, 0, 975);
        titleGrad.addColorStop(0, '#ffffff');
        titleGrad.addColorStop(0.65, '#f8fafc');
        titleGrad.addColorStop(1, meta.accent);
        ctx.fillStyle = titleGrad;
        ctx.font = '900 54px "Cormorant Garamond", "Noto Sans TC", serif';
        ctx.fillText(meta.title, W / 2, 956);
        ctx.restore();

        // Ornamental divider & subtitle
        ctx.fillStyle = meta.accent;
        ctx.fillRect(W / 2 - 140, 978, 112, 1.5);
        ctx.fillRect(W / 2 + 28, 978, 112, 1.5);
        drawStarGlint(ctx, W / 2, 978.5, 9, meta.accent);

        ctx.fillStyle = meta.accentSoft;
        ctx.font = '700 15px "JetBrains Mono", sans-serif';
        ctx.fillText(meta.subtitle, W / 2, 1006);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '500 18px "Noto Sans TC", sans-serif';
        ctx.fillText(meta.tagline, W / 2, 1044);

        // 6. Authentic Theatrical Cinema Billing Block & Collector's Stamp
        ctx.fillStyle = 'rgba(203, 213, 225, 0.62)';
        ctx.font = '600 11px "JetBrains Mono", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          `SHENCHUAN PICTURES PRESENTS  ${pLabel}  AND  KAWAKATSU  IN  "LOVE & SHENCHUAN"`,
          W / 2,
          1092
        );
        ctx.fillStyle = 'rgba(148, 163, 184, 0.56)';
        ctx.font = '500 10.5px "JetBrains Mono", monospace';
        ctx.fillText(
          'CINEMATOGRAPHY BY STARLIGHT STUDIO · SOUNDTRACK BY DEEPSEA SYMPHONY · COLLECTOR ARCHIVE',
          W / 2,
          1112
        );

        // Collector Seal & Serial Number Row (positioned clearly above 58px bottom bar)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(56, 1134, 152, 34);
        ctx.fillStyle = meta.accent;
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.fillText(`EDITION #${meta.num}/18`, 132, 1156);

        ctx.strokeRect(W - 208, 1134, 152, 34);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('IMAX · DOLBY LOVE', W - 132, 1156);

        ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.fillText(new Date().toISOString().slice(0, 10), W / 2, 1156);

        animId = requestAnimationFrame(draw);
      };

      animId = requestAnimationFrame(draw);
      return () => {
        active = false;
        cancelAnimationFrame(animId);
      };
    }, [endingId, playerPhoto, playerName, kawakatsuPhotoUrl]);

    return (
      <div
        className={`relative overflow-hidden bg-[#04060f] flex items-center justify-center ${
          fullScreen ? 'w-full h-full' : 'rounded-2xl border border-white/15'
        }`}
      >
        <canvas
          ref={canvasRef}
          className={
            fullScreen
              ? 'h-full w-auto max-w-full max-h-full object-contain'
              : 'w-full h-auto block aspect-[5/7] max-h-[55vh] object-contain mx-auto'
          }
        />
      </div>
    );
  }
);

EndingCanvasStage.displayName = 'EndingCanvasStage';
