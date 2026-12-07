import React, { useEffect, useRef, useState } from 'react';
import { Heart, Play, Sparkles, X } from 'lucide-react';
import { KAWAKATSU_FACE_URL } from '../data/storyData';
import { loadCanvasImage } from '../utils/imageLoader';
import { soundEngine } from '../utils/soundEngine';

interface CampusJogCanvasProps {
  protagonistPhoto: string | null;
  playerName: string;
  onComplete: () => void;
  onClose?: () => void;
  isPreviewOnly?: boolean;
}

interface SakuraBoostOrb {
  id: number;
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
}

interface PopText {
  x: number;
  y: number;
  text: string;
  life: number;
}

export const CampusJogCanvas: React.FC<CampusJogCanvasProps> = ({
  protagonistPhoto,
  playerName,
  onComplete,
  onClose,
  isPreviewOnly = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [paceMultiplier, setPaceMultiplier] = useState(1);
  const [holdingTight, setHoldingTight] = useState(false);
  const [boostCount, setBoostCount] = useState(0);

  const paceRef = useRef(1);
  const holdRef = useRef(false);
  const progressRef = useRef(0);
  const completedRef = useRef(false);
  const orbsRef = useRef<SakuraBoostOrb[]>([]);
  const popTextsRef = useRef<PopText[]>([]);
  const burstHeartsRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    paceRef.current = paceMultiplier;
  }, [paceMultiplier]);

  useEffect(() => {
    holdRef.current = holdingTight;
  }, [holdingTight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let active = true;
    let photoImg: HTMLImageElement | null = null;
    let kawakatsuImg: HTMLImageElement | null = null;
    loadCanvasImage(protagonistPhoto).then((img) => {
      if (active) photoImg = img;
    });
    loadCanvasImage(KAWAKATSU_FACE_URL).then((img) => {
      if (active) kawakatsuImg = img;
    });

    const petals = Array.from({ length: 38 }, (_, i) => ({
      x: Math.random() * 760,
      y: Math.random() * 440,
      vx: -1.6 - Math.random() * 2.0,
      vy: 0.7 + Math.random() * 1.1,
      size: 4 + (i % 5) * 1.6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.08,
    }));

    const trees = Array.from({ length: 8 }, (_, i) => ({
      x: i * 125,
      scale: 0.85 + (i % 3) * 0.12,
    }));

    // Initial floating sakura heart boost orbs
    orbsRef.current = [
      { id: 1, x: 220, y: 118, r: 24, vy: 22, phase: 0 },
      { id: 2, x: 540, y: 155, r: 24, vy: 24, phase: 2.1 },
    ];

    const hearts: { x: number; y: number; vy: number; life: number; size: number }[] = [];

    let animId = 0;
    let t = 0;
    let lastTime = performance.now();
    let orbSpawnTimer = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const spd = paceRef.current * (holdRef.current ? 1.65 : 1);
      t += dt * spd;
      orbSpawnTimer += dt;

      if (orbSpawnTimer > 1.75 && orbsRef.current.length < 3) {
        orbSpawnTimer = 0;
        orbsRef.current.push({
          id: Date.now() + Math.random(),
          x: 110 + Math.random() * 540,
          y: 78 + Math.random() * 115,
          r: 23,
          vy: 14 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
        });
      }

      if (!isPreviewOnly && !completedRef.current) {
        progressRef.current = Math.min(100, progressRef.current + dt * 9.5 * spd);
        setProgress(Math.round(progressRef.current));
        if (progressRef.current >= 100) {
          completedRef.current = true;
          soundEngine.playSfx('fanfare');
          completeTimerRef.current = window.setTimeout(() => {
            onCompleteRef.current();
          }, 550);
        }
      }

      const W = 760;
      const H = 440;
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }

      // 1. Golden-hour Deepspace Sakura Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 290);
      skyGrad.addColorStop(0, '#2a1f4d');
      skyGrad.addColorStop(0.45, '#8c4b7e');
      skyGrad.addColorStop(0.82, '#f4a6b8');
      skyGrad.addColorStop(1, '#fde4cf');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Sun glow
      const sunGrad = ctx.createRadialGradient(580, 120, 12, 580, 120, 165);
      sunGrad.addColorStop(0, 'rgba(255, 245, 220, 0.95)');
      sunGrad.addColorStop(0.4, 'rgba(253, 186, 116, 0.38)');
      sunGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, 300);

      // Speed wind lines when holding tight or boosted
      if (holdRef.current || paceRef.current > 1) {
        ctx.strokeStyle = 'rgba(255, 241, 242, 0.25)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          const lx = W - (((t * 580 + i * 110) % (W + 220)) - 110);
          const ly = 55 + i * 42;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 75, ly);
          ctx.stroke();
        }
      }

      // Distant city/campus silhouette
      ctx.fillStyle = 'rgba(42, 31, 77, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, 235);
      for (let x = 0; x <= W; x += 40) {
        const hOff = Math.sin(x * 0.02 + t * 0.05) * 14 + (x % 80 === 0 ? -18 : 0);
        ctx.lineTo(x, 220 + hOff);
      }
      ctx.lineTo(W, 260);
      ctx.lineTo(0, 260);
      ctx.closePath();
      ctx.fill();

      // River strip with shimmer
      const riverGrad = ctx.createLinearGradient(0, 245, 0, 298);
      riverGrad.addColorStop(0, '#6366f1');
      riverGrad.addColorStop(1, '#f472b6');
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, 246, W, 52);

      ctx.strokeStyle = 'rgba(255, 245, 230, 0.48)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const rx = ((i * 80 - t * 90) % (W + 80) + (W + 80)) % (W + 80) - 40;
        const ry = 256 + (i % 4) * 9;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 28, ry);
        ctx.stroke();
      }

      // Parallax Sakura Trees
      trees.forEach((tr) => {
        const tx = (((tr.x - t * 115) % (W + 180)) + (W + 180)) % (W + 180) - 90;
        const groundY = 296;
        ctx.fillStyle = '#4a2538';
        ctx.fillRect(tx - 6, groundY - 72 * tr.scale, 12, 72 * tr.scale);
        ctx.fillStyle = 'rgba(244, 166, 184, 0.92)';
        ctx.beginPath();
        ctx.arc(tx, groundY - 82 * tr.scale, 38 * tr.scale, 0, Math.PI * 2);
        ctx.arc(tx - 24 * tr.scale, groundY - 68 * tr.scale, 26 * tr.scale, 0, Math.PI * 2);
        ctx.arc(tx + 24 * tr.scale, groundY - 70 * tr.scale, 28 * tr.scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Riverside Jogging Track
      const roadGrad = ctx.createLinearGradient(0, 296, 0, H);
      roadGrad.addColorStop(0, '#332844');
      roadGrad.addColorStop(1, '#1c1629');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, 296, W, H - 296);

      // Dashed lane markings moving left
      ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
      for (let i = 0; i < 10; i++) {
        const mx = (((i * 95 - t * 230) % (W + 95)) + (W + 95)) % (W + 95) - 50;
        ctx.fillRect(mx, 368, 44, 4);
      }

      // Running stride math
      const stride = t * 7.8;
      const pBob = Math.abs(Math.sin(stride)) * 12;
      const sBob = Math.abs(Math.sin(stride + 0.4)) * 11;

      // Ground shadows
      ctx.fillStyle = 'rgba(10, 5, 20, 0.42)';
      ctx.beginPath();
      ctx.ellipse(305, 392, 34 - pBob * 0.4, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(455, 392, 38 - sBob * 0.4, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // === LEFT RUNNER: PROTAGONIST ===
      const px = 305;
      const py = 306 - pBob;
      const pLegA = Math.sin(stride) * 0.58;
      const pLegB = -pLegA;
      ctx.lineCap = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(px - 4, py + 44);
      ctx.lineTo(px - 4 + Math.sin(pLegA) * 28, py + 82);
      ctx.moveTo(px + 6, py + 44);
      ctx.lineTo(px + 6 + Math.sin(pLegB) * 28, py + 82);
      ctx.stroke();

      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px - 12, py + 10);
      ctx.lineTo(px - 24 - Math.sin(stride) * 18, py + 32);
      ctx.stroke();

      const pTorsoGrad = ctx.createLinearGradient(px - 20, py, px + 20, py + 50);
      pTorsoGrad.addColorStop(0, '#f472b6');
      pTorsoGrad.addColorStop(1, '#6366f1');
      ctx.fillStyle = pTorsoGrad;
      ctx.beginPath();
      ctx.roundRect(px - 18, py + 2, 36, 46, 12);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py - 24, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.clip();
      if (photoImg) {
        ctx.drawImage(photoImg, px - 28, py - 52, 56, 56);
      } else {
        ctx.fillStyle = '#fce7f3';
        ctx.fillRect(px - 28, py - 52, 56, 56);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(px - 9, py - 26, 3.5, 0, Math.PI * 2);
        ctx.arc(px + 9, py - 26, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py - 18, 7, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#fff1f2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py - 24, 28, 0, Math.PI * 2);
      ctx.stroke();

      // === RIGHT RUNNER: 粉紅蟲蟲學長 ===
      const sx = 455;
      const sy = 304 - sBob;
      const sLegA = Math.sin(stride + 0.35) * 0.55;
      const sLegB = -sLegA;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy + 44);
      ctx.lineTo(sx - 8 + Math.sin(sLegA) * 26, sy + 82);
      ctx.moveTo(sx + 10, sy + 44);
      ctx.lineTo(sx + 10 + Math.sin(sLegB) * 26, sy + 82);
      ctx.stroke();

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 26, 26, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbe5d5';
      ctx.beginPath();
      ctx.ellipse(sx - 3, sy + 28, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(sx + 18, sy + 12);
      ctx.lineTo(sx + 32 + Math.sin(stride) * 16, sy + 32);
      ctx.stroke();

      const antBounce = Math.sin(stride * 1.2) * 5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy - 46);
      ctx.quadraticCurveTo(sx - 24, sy - 66, sx - 28, sy - 70 + antBounce);
      ctx.moveTo(sx + 14, sy - 46);
      ctx.quadraticCurveTo(sx + 24, sy - 66, sx + 28, sy - 70 - antBounce);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx - 28, sy - 70 + antBounce, 8, 0, Math.PI * 2);
      ctx.arc(sx + 28, sy - 70 - antBounce, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff1688';
      ctx.beginPath();
      ctx.arc(sx, sy - 22, 31, 0, Math.PI * 2);
      ctx.fill();
      if (kawakatsuImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx - 1, sy - 21, 22, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(kawakatsuImg, sx - 23, sy - 43, 44, 44);
        ctx.restore();
      } else {
        ctx.fillStyle = '#d49b7b';
        ctx.beginPath();
        ctx.arc(sx - 2, sy - 21, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(sx - 16, sy - 28, 12, 9);
        ctx.strokeRect(sx + 1, sy - 28, 12, 9);
      }

      // === HAND-HOLDING CONNECTION IN CENTER ===
      const handX = (px + sx) / 2;
      const handY = (py + sy) / 2 + 18 + Math.sin(stride) * 3;

      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(px + 14, py + 12);
      ctx.quadraticCurveTo(px + 38, handY + 4, handX - 4, handY);
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 14);
      ctx.quadraticCurveTo(sx - 42, handY + 4, handX + 4, handY);
      ctx.stroke();

      const pulse = 1 + Math.sin(t * (holdRef.current ? 12 : 6)) * 0.25;
      const claspGrad = ctx.createRadialGradient(handX, handY, 2, handX, handY, 26 * pulse);
      claspGrad.addColorStop(0, 'rgba(255, 228, 235, 0.95)');
      claspGrad.addColorStop(0.5, 'rgba(244, 114, 182, 0.55)');
      claspGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = claspGrad;
      ctx.beginPath();
      ctx.arc(handX, handY, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(handX + 3, handY, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(handX - 3, handY, 7.5, 0, Math.PI * 2);
      ctx.fill();

      if (Math.random() < (holdRef.current ? 0.26 : 0.08)) {
        hearts.push({
          x: handX + (Math.random() - 0.5) * 14,
          y: handY - 8,
          vy: 1.2 + Math.random() * 1.1,
          life: 1,
          size: 8 + Math.random() * 6,
        });
      }
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.y -= h.vy;
        h.life -= dt * 0.85;
        if (h.life <= 0) {
          hearts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = h.life;
        ctx.fillStyle = '#fb7185';
        ctx.font = `${h.size * 1.6}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('♥', h.x, h.y);
        ctx.restore();
      }

      // === INTERACTIVE FLOATING SAKURA HEART BOOST ORBS ===
      for (let i = orbsRef.current.length - 1; i >= 0; i--) {
        const orb = orbsRef.current[i];
        orb.x -= dt * 36 * spd;
        orb.y += Math.sin(t * 2.5 + orb.phase) * 0.45;
        if (orb.x < -30) {
          orbsRef.current.splice(i, 1);
          continue;
        }
        const glowR = orb.r * (1.28 + Math.sin(t * 6 + orb.phase) * 0.14);
        const og = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, glowR);
        og.addColorStop(0, 'rgba(255, 241, 242, 0.95)');
        og.addColorStop(0.55, 'rgba(244, 114, 182, 0.72)');
        og.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#be185d';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r - 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥', orb.x, orb.y + 6);
        ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('點擊加速', orb.x, orb.y + 34);
      }

      // Burst particles from collecting orbs
      for (let i = burstHeartsRef.current.length - 1; i >= 0; i--) {
        const bh = burstHeartsRef.current[i];
        bh.x += bh.vx * dt;
        bh.y += bh.vy * dt;
        bh.life -= dt * 1.4;
        if (bh.life <= 0) {
          burstHeartsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = bh.life;
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', bh.x, bh.y);
        ctx.restore();
      }

      // Pop boost texts
      for (let i = popTextsRef.current.length - 1; i >= 0; i--) {
        const pt = popTextsRef.current[i];
        pt.y -= dt * 36;
        pt.life -= dt * 1.1;
        if (pt.life <= 0) {
          popTextsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = pt.life;
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pt.text, pt.x, pt.y);
        ctx.restore();
      }

      // Falling sakura petals
      petals.forEach((p) => {
        p.x += p.vx * spd;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.x < -20) p.x = W + 20;
        if (p.y > H + 20) {
          p.y = -15;
          p.x = Math.random() * W;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = 'rgba(255, 224, 238, 0.88)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Nameplates above runners
      ctx.fillStyle = 'rgba(11, 16, 33, 0.72)';
      ctx.beginPath();
      ctx.roundRect(px - 44, py - 74, 88, 20, 8);
      ctx.roundRect(sx - 48, sy - 96, 96, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#fef2f2';
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(playerName || '玩家', px, py - 60);
      ctx.fillText('川勝學長', sx, sy - 82);

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      active = false;
      cancelAnimationFrame(animId);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, [protagonistPhoto, playerName, isPreviewOnly]);

  const handleCanvasTap = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (clientX - rect.left) * (canvas.width / rect.width);
    const cy = (clientY - rect.top) * (canvas.height / rect.height);

    let hitIdx = -1;
    for (let i = 0; i < orbsRef.current.length; i++) {
      const o = orbsRef.current[i];
      if (Math.hypot(cx - o.x, cy - o.y) <= o.r + 18) {
        hitIdx = i;
        break;
      }
    }
    if (hitIdx >= 0) {
      const hit = orbsRef.current[hitIdx];
      orbsRef.current.splice(hitIdx, 1);
      soundEngine.playSfx('love');
      setBoostCount((c) => c + 1);
      if (!isPreviewOnly && !completedRef.current) {
        progressRef.current = Math.min(100, progressRef.current + 12);
        setProgress(Math.round(progressRef.current));
        if (progressRef.current >= 100) {
          completedRef.current = true;
          soundEngine.playSfx('fanfare');
          completeTimerRef.current = window.setTimeout(() => onCompleteRef.current(), 500);
        }
      }
      popTextsRef.current.push({ x: hit.x, y: hit.y - 10, text: '心動衝刺 +12% ♥', life: 1 });
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        burstHeartsRef.current.push({
          x: hit.x,
          y: hit.y,
          vx: Math.cos(ang) * 90,
          vy: Math.sin(ang) * 90,
          life: 1,
        });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/80 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100 space-y-3">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-rose-300">
              點擊畫面中飄浮「♥」櫻花氣泡可大幅衝刺 {boostCount > 0 ? `· 已收集 ${boostCount}` : ''}
            </p>
            <h3 className="text-base font-bold text-white truncate">櫻花大道 · 手牽手慢跑動畫</h3>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉慢跑動畫"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-rose-300/30 bg-[#1c1629]">
          <canvas
            ref={canvasRef}
            onClick={(e) => handleCanvasTap(e.clientX, e.clientY)}
            onTouchStart={(e) => {
              if (e.touches[0]) handleCanvasTap(e.touches[0].clientX, e.touches[0].clientY);
            }}
            className="w-full h-auto block aspect-[760/440] cursor-pointer touch-none"
          />
        </div>

        {!isPreviewOnly && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>慢跑心動距離</span>
              <span className="font-mono-tabular text-rose-300 font-bold">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onMouseDown={() => {
              setHoldingTight(true);
              soundEngine.playSfx('love');
            }}
            onMouseUp={() => setHoldingTight(false)}
            onMouseLeave={() => setHoldingTight(false)}
            onTouchStart={() => {
              setHoldingTight(true);
              soundEngine.playSfx('love');
            }}
            onTouchEnd={() => setHoldingTight(false)}
            className="deepspace-btn-primary w-full min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Heart className="w-4 h-4" />
            <span>{holdingTight ? '緊緊十指相扣中！' : '長按握緊雙手加速慢跑'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaceMultiplier((p) => (p === 1 ? 1.5 : 1))}
              className="deepspace-btn-ghost flex-1 min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{paceMultiplier > 1 ? '倍速慢跑中' : '切換慢跑節奏'}</span>
            </button>

            {!isPreviewOnly && (
              <button
                type="button"
                onClick={onComplete}
                className="deepspace-btn-ghost flex-1 min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>完成繼續劇情</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
