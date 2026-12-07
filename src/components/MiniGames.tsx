import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Flame,
  Hand,
  KeyRound,
  Mic,
  Radio,
  ShieldAlert,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react';
import { KAWAKATSU_FACE_URL } from '../data/storyData';
import { ActionType, MoodType, RouteId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

/* ============================================================================
   1. Campus Wipe Foggy Glasses Mini-game (Dual lens check + sparkle effects)
=========================================================================== */
export const WipeGlassesGame: React.FC<{
  kawakatsuPhotoUrl?: string;
  onComplete: () => void;
}> = ({ kawakatsuPhotoUrl = KAWAKATSU_FACE_URL, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pct, setPct] = useState(0);
  const [leftClean, setLeftClean] = useState(0);
  const [rightClean, setRightClean] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const leftHitsRef = useRef(0);
  const rightHitsRef = useRef(0);
  const drawingRef = useRef(false);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [kawakatsuPhotoUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 360;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fogGrad = ctx.createLinearGradient(0, 0, 360, 240);
    fogGrad.addColorStop(0, 'rgba(226, 232, 240, 0.96)');
    fogGrad.addColorStop(0.5, 'rgba(241, 245, 249, 0.97)');
    fogGrad.addColorStop(1, 'rgba(203, 213, 225, 0.96)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    for (let i = 0; i < 48; i++) {
      const rx = (Math.sin(i * 73.1) * 0.5 + 0.5) * canvas.width;
      const ry = (Math.cos(i * 41.7) * 0.5 + 0.5) * canvas.height;
      ctx.beginPath();
      ctx.arc(rx, ry, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(71, 85, 105, 0.65)';
    ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('← 用手指擦拭左、右兩片鏡片上的水霧 →', canvas.width / 2, canvas.height / 2 + 4);

    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  const wipeAt = (clientX: number, clientY: number) => {
    if (finishedRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 31, 0, Math.PI * 2);
    ctx.fill();

    if (x < canvas.width * 0.5) {
      leftHitsRef.current += 1;
    } else {
      rightHitsRef.current += 1;
    }
    const lPct = Math.min(100, Math.round((leftHitsRef.current / 18) * 100));
    const rPct = Math.min(100, Math.round((rightHitsRef.current / 18) * 100));
    const totalPct = Math.round((lPct + rPct) / 2);
    setLeftClean(lPct);
    setRightClean(rPct);
    setPct(totalPct);

    if ((leftHitsRef.current + rightHitsRef.current) % 6 === 0) {
      soundEngine.playSfx('click');
    }
    if (lPct >= 100 && rPct >= 100 && !finishedRef.current) {
      finishedRef.current = true;
      soundEngine.playSfx('love');
      completeTimerRef.current = window.setTimeout(() => onCompleteRef.current(), 420);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/82 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[440px] rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-center space-y-3">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />
        <div>
          <h3 className="text-base font-bold text-white">幫川勝擦亮起霧的銀邊眼鏡</h3>
          <p className="text-xs text-slate-300 mt-0.5">
            左右鏡片都需要擦亮才能清晰對焦（左 {leftClean}% · 右 {rightClean}%）
          </p>
        </div>

        <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden border-2 border-rose-300/45 bg-[#191326]">
          {!imgFailed ? (
            <img
              src={kawakatsuPhotoUrl}
              alt="川勝"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-pink-500/40 via-[#2a1736] to-[#191326] flex items-center justify-center">
              <div className="w-40 h-40 rounded-full bg-[#ff1688] p-3 shadow-2xl flex items-center justify-center relative">
                <div className="w-full h-full rounded-full bg-[#d49b7b] flex flex-col items-center justify-center relative overflow-hidden">
                  <div className="absolute -top-2 inset-x-0 h-9 bg-zinc-900 rounded-b-full" />
                  <div className="flex items-center gap-3 mt-1">
                    <div className="w-5 h-3.5 rounded-full bg-white flex items-center justify-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
                    </div>
                    <div className="w-5 h-3.5 rounded-full bg-white flex items-center justify-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
                    </div>
                  </div>
                  <div className="w-4 h-3 rounded-b-full bg-rose-500 mt-4" />
                </div>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-3">
            <div className="w-full flex items-center justify-center">
              <div
                className={`flex-1 h-28 sm:h-32 rounded-2xl border-[4px] transition ${
                  leftClean >= 100
                    ? 'border-amber-200 shadow-[inset_0_0_24px_rgba(253,224,71,0.35)]'
                    : 'border-slate-200/85 shadow-[inset_0_0_24px_rgba(255,255,255,0.22)]'
                } bg-white/5`}
              />
              <div className="w-5 h-1.5 bg-slate-200/90 shrink-0" />
              <div
                className={`flex-1 h-28 sm:h-32 rounded-2xl border-[4px] transition ${
                  rightClean >= 100
                    ? 'border-amber-200 shadow-[inset_0_0_24px_rgba(253,224,71,0.35)]'
                    : 'border-slate-200/85 shadow-[inset_0_0_24px_rgba(255,255,255,0.22)]'
                } bg-white/5`}
              />
            </div>
          </div>

          {pct > 30 && (
            <div className="pointer-events-none absolute bottom-2 inset-x-0 flex justify-center">
              <span className="px-3 py-1 rounded-xl bg-slate-950/80 text-[11px] font-bold text-rose-200">
                {pct >= 100
                  ? '「兩片都亮晶晶啦！3/4 側臉完美對焦 ♥」'
                  : leftClean < 100 && rightClean >= 100
                    ? '「右邊看清楚了，左邊鏡片再擦幾下喔～」'
                    : rightClean < 100 && leftClean >= 100
                      ? '「左邊擦亮囉，換右邊那片鏡片～」'
                      : '「好暖喔……靠近一點把霧氣擦掉吧…」'}
              </span>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onMouseDown={(e) => {
              drawingRef.current = true;
              wipeAt(e.clientX, e.clientY);
            }}
            onMouseMove={(e) => {
              if (drawingRef.current) wipeAt(e.clientX, e.clientY);
            }}
            onMouseUp={() => {
              drawingRef.current = false;
            }}
            onMouseLeave={() => {
              drawingRef.current = false;
            }}
            onTouchStart={(e) => {
              if (e.touches[0]) wipeAt(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) wipeAt(e.touches[0].clientX, e.touches[0].clientY);
            }}
            className="absolute inset-0 w-full h-full cursor-pointer touch-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-200">
          <span>鏡片清晰度</span>
          <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-100"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-mono-tabular w-10 text-right">{pct}%</span>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. Fantasy Interactive 6-Rune Rotating Arcane Spell Circle
=========================================================================== */
const ARCANE_NODES = [
  { id: 0, glyph: '✦', label: '星光' },
  { id: 1, glyph: '☽', label: '月詠' },
  { id: 2, glyph: '◈', label: '契印' },
  { id: 3, glyph: '❀', label: '熾愛' },
  { id: 4, glyph: '✧', label: '聖輝' },
  { id: 5, glyph: '❖', label: '誓約' },
];

export const MagicChargeGame: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [power, setPower] = useState(0);
  const [combo, setCombo] = useState(0);
  const [targetNode, setTargetNode] = useState(0);
  const [cursedNode, setCursedNode] = useState(3);
  const [angleOffset, setAngleOffset] = useState(0);
  const [feedback, setFeedback] = useState('點擊金色發光的星辰符文注入魔力，避開紫色魔障！');
  const finishedRef = useRef(false);
  const powerRef = useRef(0);
  const targetNodeRef = useRef(0);
  const comboRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const rotTimer = window.setInterval(() => {
      setAngleOffset((a) => (a + 1.8) % 360);
    }, 32);
    const shiftTimer = window.setInterval(() => {
      const nxt = (targetNodeRef.current + 1 + Math.floor(Math.random() * 4)) % 6;
      const nxtCursed = (nxt + 2 + Math.floor(Math.random() * 2)) % 6;
      targetNodeRef.current = nxt;
      setTargetNode(nxt);
      setCursedNode(nxtCursed);
    }, 1550);
    return () => {
      clearInterval(rotTimer);
      clearInterval(shiftTimer);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  const handleTapNode = (id: number) => {
    if (finishedRef.current) return;
    if (id === targetNode) {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      const gain = Math.min(24, 14 + nextCombo * 2);
      soundEngine.playSfx('love');
      setFeedback(`共鳴成功 ×${nextCombo}！+${gain}% 星辰魔力`);
      const nextTarget = (id + 1 + Math.floor(Math.random() * 4)) % 6;
      targetNodeRef.current = nextTarget;
      setTargetNode(nextTarget);
      setCursedNode((nextTarget + 2 + Math.floor(Math.random() * 2)) % 6);
      const nextPower = Math.min(100, powerRef.current + gain);
      powerRef.current = nextPower;
      setPower(nextPower);
      if (nextPower >= 100 && !finishedRef.current) {
        finishedRef.current = true;
        soundEngine.playSfx('fanfare');
        completeTimerRef.current = window.setTimeout(() => onCompleteRef.current(), 320);
      }
    } else if (id === cursedNode) {
      soundEngine.playSfx('sad');
      comboRef.current = 0;
      setCombo(0);
      setFeedback('誤觸暗黑魔障！連擊中斷 -8%');
      const nextPower = Math.max(0, powerRef.current - 8);
      powerRef.current = nextPower;
      setPower(nextPower);
    } else {
      soundEngine.playSfx('click');
      setFeedback('那個符文尚未充能，對準金色閃耀符文！');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-3">
      <div className="deepspace-panel w-full max-w-[420px] rounded-3xl p-4 text-center space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>星辰純愛法陣 · 六芒共鳴</span>
          </h3>
          <span className="text-xs font-mono-tabular font-bold text-amber-300">COMBO ×{combo}</span>
        </div>

        <p className="text-[11px] text-indigo-200 min-h-[16px]">{feedback}</p>

        <div className="flex items-center gap-2 text-xs text-indigo-200">
          <span>魔力共鳴</span>
          <div className="flex-1 h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-400 via-purple-400 to-amber-300 transition-all duration-150"
              style={{ width: `${power}%` }}
            />
          </div>
          <span className="font-mono-tabular w-10 text-right">{Math.round(power)}%</span>
        </div>

        <div className="relative w-[270px] h-[270px] mx-auto my-1">
          {/* Rotating SVG Arcane Circle */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
            style={{ transform: `rotate(${angleOffset}deg)` }}
          >
            <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(167,139,250,0.45)" strokeWidth="1.5" strokeDasharray="6 4" />
            <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(244,114,182,0.4)" strokeWidth="1.2" />
            <polygon
              points="100,16 173,142 27,142"
              fill="none"
              stroke="rgba(251,191,36,0.35)"
              strokeWidth="1.4"
            />
            <polygon
              points="100,184 173,58 27,58"
              fill="none"
              stroke="rgba(167,139,250,0.35)"
              strokeWidth="1.4"
            />
          </svg>

          {/* Center Shield Crest */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/40 to-rose-500/40 border border-amber-300/60 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(168,85,247,0.45)]">
              <span className="text-lg text-amber-200">{ARCANE_NODES[targetNode].glyph}</span>
              <span className="text-[10px] font-bold text-white">{ARCANE_NODES[targetNode].label}</span>
            </div>
          </div>

          {ARCANE_NODES.map((node, idx) => {
            const rad = ((idx * 60 + angleOffset - 90) * Math.PI) / 180;
            const left = 50 + Math.cos(rad) * 37;
            const top = 50 + Math.sin(rad) * 37;
            const isTarget = node.id === targetNode;
            const isCursed = node.id === cursedNode;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => handleTapNode(node.id)}
                style={{ left: `${left}%`, top: `${top}%`, transform: 'translate(-50%, -50%)' }}
                className={`absolute w-14 h-14 rounded-full font-bold flex flex-col items-center justify-center border-2 transition active:scale-90 ${
                  isTarget
                    ? 'bg-gradient-to-br from-amber-300 to-rose-400 text-slate-950 border-white shadow-[0_0_22px_rgba(251,191,36,0.85)] scale-110'
                    : isCursed
                      ? 'bg-purple-950/90 text-red-300 border-red-500/80 shadow-[0_0_12px_rgba(239,68,68,0.5)]'
                      : 'bg-indigo-950/85 text-indigo-200 border-indigo-400/50 hover:bg-indigo-900'
                }`}
              >
                <span className="text-sm leading-none">{isCursed ? '✕' : node.glyph}</span>
                <span className="text-[10px] leading-tight">{isCursed ? '魔障' : node.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. Yoyo Dance Rhythm 4-Lane Falling Note Arcade
=========================================================================== */
const DANCE_LANES: { move: string; label: string; color: string; action: ActionType; mood: MoodType }[] = [
  { move: 'jump', label: '舉高跳', color: 'from-amber-300 to-orange-400', action: 'cheer_jump', mood: 'happy' },
  { move: 'wiggle', label: '扭屁屁', color: 'from-pink-400 to-rose-500', action: 'dance_wiggle', mood: 'flirty' },
  { move: 'wink', label: '吐舌咪', color: 'from-sky-300 to-indigo-400', action: 'wave_hi', mood: 'shy' },
  { move: 'spin', label: '轉圈圈', color: 'from-emerald-300 to-teal-400', action: 'dance_spin', mood: 'happy' },
];

interface RhythmNote {
  id: number;
  lane: number;
  y: number; // 0 (top) to 100 (bottom), hit line at 80
}

export const DanceRhythmGame: React.FC<{
  onMove: (mood: MoodType, action: ActionType) => void;
  onComplete: () => void;
}> = ({ onMove, onComplete }) => {
  const [energy, setEnergy] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState('跟著《給愛麗絲》節拍點擊落下的音符！');
  const [notes, setNotes] = useState<RhythmNote[]>([
    { id: 1, lane: 0, y: 15 },
    { id: 2, lane: 1, y: -18 },
  ]);
  const notesRef = useRef<RhythmNote[]>([
    { id: 1, lane: 0, y: 15 },
    { id: 2, lane: 1, y: -18 },
  ]);
  const doneRef = useRef(false);
  const energyRef = useRef(0);
  const comboRef = useRef(0);
  const nextIdRef = useRef(3);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.setDanceMusic(true);
    let last = performance.now();
    let spawnAcc = 0;

    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      spawnAcc += dt;

      const updated: RhythmNote[] = [];
      let missed = false;
      for (const n of notesRef.current) {
        const ny = n.y + dt * 44;
        if (ny <= 104) {
          updated.push({ ...n, y: ny });
        } else {
          missed = true;
        }
      }
      if (missed) {
        comboRef.current = 0;
        setCombo(0);
      }
      if (spawnAcc >= 0.72) {
        spawnAcc = 0;
        updated.push({
          id: nextIdRef.current++,
          lane: Math.floor(Math.random() * 4),
          y: -8,
        });
      }
      notesRef.current = updated;
      setNotes([...updated]);
    }, 32);

    return () => {
      clearInterval(timer);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
      soundEngine.setDanceMusic(false);
    };
  }, []);

  const handleLaneTap = (laneIdx: number) => {
    if (doneRef.current) return;
    const laneMeta = DANCE_LANES[laneIdx];
    onMove(laneMeta.mood, laneMeta.action);

    // Check closest note in lane near hit zone (y around 76)
    let bestIdx = -1;
    let bestDist = 999;
    notesRef.current.forEach((n, idx) => {
      if (n.lane === laneIdx) {
        const d = Math.abs(n.y - 78);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
    });

    let gain = 4;
    if (bestIdx >= 0 && bestDist <= 18) {
      notesRef.current.splice(bestIdx, 1);
      setNotes([...notesRef.current]);
      const isPerfect = bestDist <= 9;
      gain = isPerfect ? 18 : 12;
      soundEngine.playSfx('love');
      comboRef.current += 1;
      setCombo(comboRef.current);
      setJudge(isPerfect ? `PERFECT! ${laneMeta.label} +${gain}%` : `GOOD! ${laneMeta.label} +${gain}%`);
    } else {
      soundEngine.playSfx('pet');
      setJudge(`自由跟跳！${laneMeta.label} +4%`);
    }

    const nextEnergy = Math.min(100, energyRef.current + gain);
    energyRef.current = nextEnergy;
    setEnergy(nextEnergy);
    if (nextEnergy >= 100 && !doneRef.current) {
      doneRef.current = true;
      soundEngine.playSfx('fanfare');
      completeTimerRef.current = window.setTimeout(() => onCompleteRef.current(), 280);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-safe pointer-events-none">
      <div className="deepspace-panel pointer-events-auto w-full max-w-[460px] mx-auto rounded-t-3xl rounded-b-2xl p-3.5 space-y-2 text-center">
        <div className="flex items-center justify-between text-xs text-amber-200 font-bold">
          <span>冬瓜哥哥垃圾車音遊 LIVE</span>
          <span className="font-mono-tabular">
            {combo >= 3 ? `🔥 FEVER ×${combo}` : `COMBO ×${combo}`}
          </span>
        </div>

        <div className="text-[11px] text-amber-100 font-semibold">{judge}</div>

        <div className="flex items-center gap-2 text-xs text-slate-200">
          <span>歡樂熱度</span>
          <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-300 to-rose-400 transition-all duration-100"
              style={{ width: `${energy}%` }}
            />
          </div>
          <span className="font-mono-tabular w-10 text-right">{Math.round(energy)}%</span>
        </div>

        {/* 4-Lane Note Highway */}
        <div className="relative h-36 rounded-2xl bg-slate-950/85 border border-white/15 overflow-hidden grid grid-cols-4">
          {/* Hit Zone Bar */}
          <div
            className="absolute inset-x-0 h-6 bg-amber-300/20 border-y border-amber-300/70 pointer-events-none"
            style={{ top: '72%' }}
          />
          {DANCE_LANES.map((lane, lIdx) => (
            <div key={lane.move} className="relative border-r last:border-r-0 border-white/10">
              {notes
                .filter((n) => n.lane === lIdx && n.y >= 0)
                .map((n) => (
                  <div
                    key={n.id}
                    style={{ top: `${n.y}%` }}
                    className={`absolute left-1.5 right-1.5 h-5 -translate-y-1/2 rounded-full bg-gradient-to-r ${lane.color} shadow-md border border-white/80 flex items-center justify-center text-[10px] font-black text-slate-950`}
                  >
                    ♪
                  </div>
                ))}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {DANCE_LANES.map((lane, lIdx) => (
            <button
              key={lane.move}
              type="button"
              onClick={() => handleLaneTap(lIdx)}
              className={`min-h-[48px] px-1 rounded-xl text-xs font-bold bg-gradient-to-b ${lane.color} text-slate-950 border border-white/70 active:scale-95 transition shadow`}
            >
              {lane.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Horror Fake System Modal
=========================================================================== */
export const FakeSystemModal: React.FC<{ onStay: () => void }> = ({ onStay }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
    <div className="deepspace-panel border-red-500/70 w-full max-w-sm rounded-3xl p-5 text-center space-y-3">
      <div className="text-red-400 font-mono-tabular text-sm font-bold">SYSTEM ERROR 0xFF1688</div>
      <p className="text-sm text-red-100 leading-relaxed font-semibold">
        偵測到使用者試圖中斷連線。<br />「你已經看過我的 3/4 側臉了，哪裡都不准去喔……」
      </p>
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onStay}
          className="flex-1 py-2.5 rounded-xl bg-red-800 hover:bg-red-700 text-white font-bold text-xs border border-red-400/60"
        >
          留下來陪我
        </button>
        <button
          type="button"
          onClick={onStay}
          className="flex-1 py-2.5 rounded-xl bg-red-950 hover:bg-red-800 text-red-100 font-bold text-xs border border-red-500/60"
        >
          我不會離開你
        </button>
      </div>
    </div>
  </div>
);

/* ============================================================================
   5. Campus Horror: Dark Infirmary Flashlight + Stalking Eyes + Breath Hold
=========================================================================== */
export const FlashlightEscapeGame: React.FC<{
  onTriggerQte: () => void;
}> = ({ onTriggerQte }) => {
  const [beamPos, setBeamPos] = useState({ x: 50, y: 50 });
  const [battery, setBattery] = useState(100);
  const [noise, setNoise] = useState(0);
  const [holdingBreath, setHoldingBreath] = useState(false);
  const [micLabel, setMicLabel] = useState('長按「屏息」或保持安靜潛行');
  const [foundIds, setFoundIds] = useState<number[]>([]);
  const [stalkerEyes, setStalkerEyes] = useState({ x: 75, y: 28, visible: false });
  const holdRef = useRef(false);
  const triggeredRef = useRef(false);
  const batteryRef = useRef(100);
  const noiseRef = useRef(0);
  const onTriggerQteRef = useRef(onTriggerQte);
  onTriggerQteRef.current = onTriggerQte;
  const qteTimerRef = useRef<number | null>(null);

  const switches = [
    { id: 1, x: 20, y: 36, label: '保健室總閘' },
    { id: 2, x: 80, y: 44, label: '走廊配電箱' },
    { id: 3, x: 48, y: 76, label: '鐵門解除鈕' },
  ];

  useEffect(() => {
    holdRef.current = holdingBreath;
  }, [holdingBreath]);

  useEffect(() => {
    let mounted = true;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let dataArr: Uint8Array<ArrayBuffer> | null = null;

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((s) => {
          if (!mounted) {
            s.getTracks().forEach((tr) => tr.stop());
            return;
          }
          stream = s;
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new Ctx();
          const src = audioCtx.createMediaStreamSource(s);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          dataArr = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          setMicLabel('麥克風＋屏息偵測：千萬別出聲');
        })
        .catch(() => {
          if (mounted) {
            setMicLabel('潛行中：長按下方「屏息潛行」抑制心跳！');
          }
        });
    }

    const timer = window.setInterval(() => {
      const nextBattery = Math.max(16, batteryRef.current - 1.35);
      batteryRef.current = nextBattery;
      setBattery(nextBattery);

      let rms = 0;
      if (analyser && dataArr) {
        analyser.getByteTimeDomainData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) {
          const v = (dataArr[i] - 128) / 128;
          sum += v * v;
        }
        rms = Math.sqrt(sum / dataArr.length);
      }

      const loudVoice = rms > 0.09;
      const delta = loudVoice ? 22 : holdRef.current ? -9 : 1.5;
      const nextNoise = Math.max(0, Math.min(100, noiseRef.current + delta));
      noiseRef.current = nextNoise;
      setNoise(nextNoise);

      if (nextNoise >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 50);
      }
    }, 120);

    const eyeTimer = window.setInterval(() => {
      setStalkerEyes({
        x: 15 + Math.random() * 70,
        y: 30 + Math.random() * 48,
        visible: Math.random() > 0.35,
      });
    }, 1400);

    return () => {
      mounted = false;
      clearInterval(timer);
      clearInterval(eyeTimer);
      if (qteTimerRef.current !== null) {
        window.clearTimeout(qteTimerRef.current);
      }
      stream?.getTracks().forEach((tr) => tr.stop());
      audioCtx?.close().catch(() => {});
    };
  }, []);

  const radius = Math.round(54 + (battery / 100) * 95);

  const handleSwitchClick = (id: number) => {
    if (foundIds.includes(id) || triggeredRef.current) return;
    soundEngine.playSfx('switch');
    const next = [...foundIds, id];
    setFoundIds(next);
    if (next.length >= 3 && !triggeredRef.current) {
      triggeredRef.current = true;
      qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 250);
    }
  };

  return (
    <div
      className="fixed inset-0 z-35 touch-none"
      style={{
        background: `radial-gradient(circle ${radius}px at ${beamPos.x}% ${beamPos.y}%, rgba(20,0,5,0.08) 0%, rgba(5,0,2,0.92) 65%, rgba(0,0,0,0.99) 100%)`,
      }}
      onMouseMove={(e) =>
        setBeamPos({ x: (e.clientX / window.innerWidth) * 100, y: (e.clientY / window.innerHeight) * 100 })
      }
      onTouchMove={(e) => {
        if (e.touches[0]) {
          setBeamPos({
            x: (e.touches[0].clientX / window.innerWidth) * 100,
            y: (e.touches[0].clientY / window.innerHeight) * 100,
          });
        }
      }}
    >
      {/* Stalking Red Eyes lurking in the dark */}
      {stalkerEyes.visible && (
        <div
          style={{ left: `${stalkerEyes.x}%`, top: `${stalkerEyes.y}%`, transform: 'translate(-50%,-50%)' }}
          className="pointer-events-none absolute flex items-center gap-3 opacity-85"
        >
          <span className="w-3 h-1.5 rounded-full bg-red-500 shadow-[0_0_12px_#ef4444]" />
          <span className="w-3 h-1.5 rounded-full bg-red-500 shadow-[0_0_12px_#ef4444]" />
        </div>
      )}

      <div className="fixed top-20 pt-safe left-3 right-3 z-40 flex justify-center pointer-events-none">
        <div className="deepspace-panel border-red-600/70 pointer-events-auto rounded-2xl px-4 py-2.5 w-full max-w-[440px] text-xs space-y-1.5">
          <div className="flex items-center justify-between font-bold text-red-200">
            <span className="flex items-center gap-1.5 truncate">
              <Mic className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="truncate">{micLabel}</span>
            </span>
            <span className="font-mono-tabular text-amber-300 shrink-0">開關 {foundIds.length}/3</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-300 shrink-0">曝露心跳</span>
            <div className="flex-1 h-1.5 bg-red-950 rounded-full overflow-hidden">
              <div className="h-full bg-red-500 transition-all duration-100" style={{ width: `${noise}%` }} />
            </div>
            <span className="font-mono-tabular text-red-300 w-8 text-right">{Math.round(noise)}%</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-amber-200 font-mono-tabular">電量 {Math.round(battery)}%</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onMouseDown={() => setHoldingBreath(true)}
                onMouseUp={() => setHoldingBreath(false)}
                onMouseLeave={() => setHoldingBreath(false)}
                onTouchStart={() => setHoldingBreath(true)}
                onTouchEnd={() => setHoldingBreath(false)}
                className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 border ${
                  holdingBreath
                    ? 'bg-red-500 text-white border-red-200'
                    : 'bg-red-950/90 text-red-200 border-red-500/60'
                }`}
              >
                <Hand className="w-3 h-3" />
                <span>{holdingBreath ? '屏息中…' : '長按屏息'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('switch');
                  batteryRef.current = 100;
                  setBattery(100);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1"
              >
                <Radio className="w-3 h-3" />
                <span>手電筒充電</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {switches.map((sw) => {
        const done = foundIds.includes(sw.id);
        return (
          <button
            key={sw.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSwitchClick(sw.id);
            }}
            style={{ left: `${sw.x}%`, top: `${sw.y}%`, transform: 'translate(-50%, -50%)' }}
            className={`absolute w-16 h-16 rounded-2xl border-2 font-bold text-[10px] flex flex-col items-center justify-center transition ${
              done
                ? 'opacity-25 bg-slate-900 border-slate-600 text-slate-400 pointer-events-none'
                : 'bg-red-950/90 border-amber-400 text-amber-200 shadow-lg'
            }`}
          >
            <Zap className="w-4 h-4 mb-0.5" />
            <span>{sw.label}</span>
          </button>
        );
      })}
    </div>
  );
};

/* ============================================================================
   6. Office Horror: 88F Plunging Elevator + Glitching Keypad + Emergency Brake
=========================================================================== */
export const OfficeElevatorHorrorGame: React.FC<{
  onTriggerQte: () => void;
}> = ({ onTriggerQte }) => {
  const TARGET_SEQ = ['B2', '1F', '88F', 'OPEN'];
  const BASE_BTNS = ['99F', '88F', '44F', '13F', '1F', 'B1', 'B2', 'STOP', 'OPEN'];
  const [btns, setBtns] = useState(BASE_BTNS);
  const [stepIdx, setStepIdx] = useState(0);
  const [floor, setFloor] = useState(88);
  const [danger, setDanger] = useState(14);
  const [brakeUsed, setBrakeUsed] = useState(false);
  const [alertMsg, setAlertMsg] = useState('CAM-088：電梯鋼索鬆脫！依序輸入覆寫指令');
  const triggeredRef = useRef(false);
  const floorRef = useRef(88);
  const dangerRef = useRef(14);
  const onTriggerQteRef = useRef(onTriggerQte);
  onTriggerQteRef.current = onTriggerQte;
  const qteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextFloor = floorRef.current <= -2 ? 88 : floorRef.current - 3;
      floorRef.current = nextFloor;
      setFloor(nextFloor);

      const nextDanger = Math.min(100, dangerRef.current + 1.9);
      dangerRef.current = nextDanger;
      setDanger(nextDanger);

      if (nextDanger > 50 && Math.random() < 0.25) {
        setBtns((prev) => [...prev].sort(() => Math.random() - 0.5));
      }
      if (nextDanger >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }, 160);
    return () => {
      clearInterval(timer);
      if (qteTimerRef.current !== null) {
        window.clearTimeout(qteTimerRef.current);
      }
    };
  }, []);

  const handleFloorTap = (btn: string) => {
    if (triggeredRef.current) return;
    if (btn === TARGET_SEQ[stepIdx]) {
      soundEngine.playSfx('switch');
      const nextStep = stepIdx + 1;
      setStepIdx(nextStep);
      setAlertMsg(`緊急覆寫 ${nextStep}/4 已解鎖！注意鍵盤正在錯亂！`);
      if (nextStep >= TARGET_SEQ.length && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 220);
      }
    } else {
      soundEngine.playSfx('jumpscare');
      const nextDanger = Math.min(100, dangerRef.current + 15);
      dangerRef.current = nextDanger;
      setDanger(nextDanger);
      setAlertMsg('按錯樓層！監控鏡頭裡的川勝把臉貼在門縫上了…');
      if (nextDanger >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-35 bg-[#090205]/95 flex items-center justify-center p-3">
      <div className="deepspace-panel border-red-500/80 w-full max-w-[420px] rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-red-300">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
            <span>88F 總裁失控電梯 · CAM LIVE</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-red-600/30 border border-red-400 font-mono-tabular text-red-100">
            {floor > 0 ? `${floor}F` : `B${Math.abs(floor) + 1}`} ↓
          </span>
        </div>

        <div className="rounded-2xl bg-red-950/65 border border-red-500/45 p-2.5 text-center space-y-1">
          <div className="text-[11px] font-mono-tabular text-red-200">{alertMsg}</div>
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {TARGET_SEQ.map((code, i) => (
              <span
                key={code}
                className={`px-2 py-0.5 rounded-lg text-xs font-mono-tabular font-bold border ${
                  i < stepIdx
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : i === stepIdx
                      ? 'bg-amber-400/25 border-amber-300 text-amber-200 animate-pulse'
                      : 'bg-black/40 border-white/15 text-slate-400'
                }`}
              >
                {code}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-[11px] text-red-300 font-mono-tabular">
              <span>鋼索斷裂危機 {danger > 50 ? '(鍵盤錯亂中!)' : ''}</span>
              <span>{Math.round(danger)}%</span>
            </div>
            <div className="w-full h-2 bg-red-950 rounded-full overflow-hidden">
              <div className="h-full bg-red-500 transition-all duration-100" style={{ width: `${danger}%` }} />
            </div>
          </div>
          <button
            type="button"
            disabled={brakeUsed}
            onClick={() => {
              soundEngine.playSfx('switch');
              setBrakeUsed(true);
              const nextDanger = Math.max(8, dangerRef.current - 28);
              dangerRef.current = nextDanger;
              setDanger(nextDanger);
              setAlertMsg('緊急制動拉桿已啟動！爭取最後幾秒！');
            }}
            className="min-h-[42px] px-2.5 rounded-xl bg-amber-500/25 border border-amber-300 text-amber-100 text-[11px] font-bold disabled:opacity-35 shrink-0"
          >
            {brakeUsed ? '煞車已用' : '緊急煞車'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {btns.map((btn) => {
            const isTarget = btn === TARGET_SEQ[stepIdx];
            const alreadyDone = TARGET_SEQ.slice(0, stepIdx).includes(btn);
            return (
              <button
                key={btn}
                type="button"
                onClick={() => handleFloorTap(btn)}
                className={`min-h-[50px] rounded-2xl font-mono-tabular font-bold text-sm border-2 transition active:scale-95 ${
                  alreadyDone
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 opacity-50'
                    : isTarget
                      ? 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'bg-slate-900/90 border-red-900/60 text-red-200 hover:border-red-500'
                }`}
              >
                {btn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   7. Fantasy Horror: Rotating Pentagram + Tracking Eye + Cursed Decoy Runes
=========================================================================== */
export const FantasySealHorrorGame: React.FC<{
  onTriggerQte: () => void;
}> = ({ onTriggerQte }) => {
  const NODES = [
    { id: 1, label: 'Ⅰ 破', x: 50, y: 12, decoy: false },
    { id: 91, label: '✕ 蝕', x: 70, y: 24, decoy: true },
    { id: 2, label: 'Ⅱ 星', x: 86, y: 40, decoy: false },
    { id: 92, label: '✕ 血', x: 78, y: 62, decoy: true },
    { id: 3, label: 'Ⅲ 鎖', x: 70, y: 84, decoy: false },
    { id: 4, label: 'Ⅳ 鏡', x: 30, y: 84, decoy: false },
    { id: 93, label: '✕ 墮', x: 16, y: 60, decoy: true },
    { id: 5, label: 'Ⅴ 斬', x: 14, y: 40, decoy: false },
  ];
  const [nextId, setNextId] = useState(1);
  const [curse, setCurse] = useState(12);
  const [spin, setSpin] = useState(0);
  const triggeredRef = useRef(false);
  const curseRef = useRef(12);
  const onTriggerQteRef = useRef(onTriggerQte);
  onTriggerQteRef.current = onTriggerQte;
  const qteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpin((s) => (s + 0.9) % 360);
      const nextCurse = Math.min(100, curseRef.current + 1.65);
      curseRef.current = nextCurse;
      setCurse(nextCurse);
      if (nextCurse >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }, 90);
    return () => {
      clearInterval(timer);
      if (qteTimerRef.current !== null) {
        window.clearTimeout(qteTimerRef.current);
      }
    };
  }, []);

  const handleRuneTap = (id: number, decoy: boolean) => {
    if (triggeredRef.current) return;
    if (!decoy && id === nextId) {
      soundEngine.playSfx('love');
      const nxt = nextId + 1;
      setNextId(nxt);
      if (nxt > 5 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 220);
      }
    } else {
      soundEngine.playSfx('jumpscare');
      const nextCurse = Math.min(100, curseRef.current + (decoy ? 18 : 12));
      curseRef.current = nextCurse;
      setCurse(nextCurse);
      if (nextCurse >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-35 bg-[#0a0210]/95 flex flex-col items-center justify-center p-3">
      <div className="deepspace-panel border-red-500/80 w-full max-w-[420px] rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-purple-200">
          <span className="flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-rose-400" />
            <span>墮落黑化魔陣 · 逆轉封印</span>
          </span>
          <span className="font-mono-tabular text-amber-300">聖紋 {nextId - 1}/5</span>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-red-300 font-mono-tabular">
            <span>依序點擊 Ⅰ→Ⅴ 聖光符文，避開 ✕ 血蝕陷阱</span>
            <span>侵蝕 {Math.round(curse)}%</span>
          </div>
          <div className="w-full h-2 bg-red-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-red-500 transition-all duration-100"
              style={{ width: `${curse}%` }}
            />
          </div>
        </div>

        <div className="relative w-full aspect-square max-w-[300px] mx-auto rounded-full border-2 border-red-500/45 bg-black/75 overflow-hidden">
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-75"
            style={{ transform: `rotate(${spin}deg)` }}
          >
            <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(220,38,38,0.5)" strokeWidth="2" />
            <polygon
              points="100,14 128,176 22,74 178,74 72,176"
              fill="none"
              stroke="rgba(239,68,68,0.45)"
              strokeWidth="1.6"
            />
          </svg>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-red-950/90 border-2 border-red-400/70 flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.65)]">
              <Eye className="w-8 h-8 text-red-400 animate-pulse" />
            </div>
          </div>

          {NODES.map((r) => {
            const done = !r.decoy && r.id < nextId;
            const active = !r.decoy && r.id === nextId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRuneTap(r.id, r.decoy)}
                style={{ left: `${r.x}%`, top: `${r.y}%`, transform: 'translate(-50%, -50%)' }}
                className={`absolute w-12 h-12 rounded-full font-bold text-[11px] border-2 flex items-center justify-center transition active:scale-90 ${
                  r.decoy
                    ? 'bg-red-950/90 border-red-600/80 text-red-400'
                    : done
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 opacity-45'
                      : active
                        ? 'bg-amber-400/35 border-amber-300 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.75)] animate-pulse'
                        : 'bg-purple-950/90 border-purple-400/60 text-purple-100'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   8. Yoyo Horror: Midnight Backwards-Broadcast Studio Breaker (CRT Feeds)
=========================================================================== */
export const YoyoSignalHorrorGame: React.FC<{
  onTriggerQte: () => void;
}> = ({ onTriggerQte }) => {
  const [cleared, setCleared] = useState(0);
  const [hijackedIdx, setHijackedIdx] = useState(1);
  const [takeover, setTakeover] = useState(14);
  const [lyricIdx, setLyricIdx] = useState(0);
  const triggeredRef = useRef(false);
  const takeoverRef = useRef(14);
  const onTriggerQteRef = useRef(onTriggerQte);
  onTriggerQteRef.current = onTriggerQte;
  const qteTimerRef = useRef<number | null>(null);

  const CREEPY_TICKER = [
    '「♪ 叮咚叮咚……誰在螢幕外面看著我……？」',
    '「♪ 給愛麗絲（倒轉）……別按關閉鍵……♪」',
    '「♪ 今天也要和冬瓜哥哥一起收看喔……永遠……♪」',
  ];

  useEffect(() => {
    const tTimer = window.setInterval(() => {
      const nextTakeover = Math.min(100, takeoverRef.current + 1.9);
      takeoverRef.current = nextTakeover;
      setTakeover(nextTakeover);
      if (nextTakeover >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }, 140);

    const switchTimer = window.setInterval(() => {
      setHijackedIdx((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % 4);
      setLyricIdx((l) => (l + 1) % CREEPY_TICKER.length);
    }, 920);

    return () => {
      clearInterval(tTimer);
      clearInterval(switchTimer);
      if (qteTimerRef.current !== null) {
        window.clearTimeout(qteTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTapMonitor = (idx: number) => {
    if (triggeredRef.current) return;
    if (idx === hijackedIdx) {
      soundEngine.playSfx('switch');
      const nextCleared = cleared + 1;
      setCleared(nextCleared);
      const nextTakeover = Math.max(5, takeoverRef.current - 13);
      takeoverRef.current = nextTakeover;
      setTakeover(nextTakeover);
      setHijackedIdx((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % 4);
      if (nextCleared >= 5 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 200);
      }
    } else {
      soundEngine.playSfx('jumpscare');
      const nextTakeover = Math.min(100, takeoverRef.current + 10);
      takeoverRef.current = nextTakeover;
      setTakeover(nextTakeover);
      if (nextTakeover >= 100 && !triggeredRef.current) {
        triggeredRef.current = true;
        qteTimerRef.current = window.setTimeout(() => onTriggerQteRef.current(), 60);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-35 bg-[#05030b]/95 flex items-center justify-center p-3">
      <div className="deepspace-panel border-red-500/80 w-full max-w-[420px] rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-red-200">
          <span className="flex items-center gap-1.5">
            <Tv className="w-4 h-4 text-amber-300" />
            <span>午夜鬼打牆兒歌頻道 0xFF1688</span>
          </span>
          <span className="font-mono-tabular text-amber-300">切斷 {cleared}/5</span>
        </div>

        <div className="rounded-xl bg-red-950/70 border border-red-500/40 px-2.5 py-1.5 text-[11px] text-red-200 font-semibold text-center animate-pulse">
          {CREEPY_TICKER[lyricIdx]}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-red-300 font-mono-tabular">
            <span>點擊被「異常紅眼」入侵的 CRT 螢幕切斷訊號！</span>
            <span>洗腦 {Math.round(takeover)}%</span>
          </div>
          <div className="w-full h-2 bg-red-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-red-600 transition-all duration-100"
              style={{ width: `${takeover}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((idx) => {
            const isHijacked = idx === hijackedIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTapMonitor(idx)}
                className={`relative overflow-hidden min-h-[96px] rounded-2xl border-2 p-3 flex flex-col items-center justify-center gap-1.5 transition active:scale-95 ${
                  isHijacked
                    ? 'bg-red-950/90 border-red-400 text-red-100 shadow-[0_0_20px_rgba(239,68,68,0.65)]'
                    : 'bg-slate-900/90 border-white/15 text-slate-400'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 1px, transparent 1px, transparent 4px)',
                  }}
                />
                {isHijacked ? (
                  <>
                    <Eye className="w-7 h-7 text-red-400 animate-pulse" />
                    <span className="text-xs font-bold">CH-0{idx + 1} 異常紅眼！切斷</span>
                  </>
                ) : (
                  <>
                    <Tv className="w-6 h-6 text-slate-500" />
                    <span className="text-[11px] font-mono-tabular">CH-0{idx + 1} 倒帶雪花</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   9. Horror QTE Mash Escape (route-flavored closing danger frame)
=========================================================================== */
export const QteEscapeGame: React.FC<{
  route?: RouteId;
  onWin: () => void;
  onLose: () => void;
}> = ({ route = 'campus', onWin, onLose }) => {
  const [progress, setProgress] = useState(14);
  const [timeLeft, setTimeLeft] = useState(6.5);
  const doneRef = useRef(false);
  const progressRef = useRef(14);
  const timeLeftRef = useRef(6.5);
  const onWinRef = useRef(onWin);
  const onLoseRef = useRef(onLose);
  onWinRef.current = onWin;
  onLoseRef.current = onLose;

  const qteLabels: Record<RouteId, { title: string; btn: string }> = {
    campus: { title: '巨大化的他伸長雙臂撲過來了！快掙脫！', btn: '狂點掙脫' },
    office: { title: '88F 總裁正在強行掰開電梯門！快頂住！', btn: '狂點反鎖' },
    fantasy: { title: '巨大墮落影爪纏上來了！快全力斬斷！', btn: '狂點斬斷' },
    yoyo: { title: '電視螢幕伸出細長巨臂了！快砸碎訊號！', btn: '狂點砸碎' },
    meta: { title: '程式碼正在改寫你的滑鼠座標！快逃離！', btn: '狂點逃脫' },
  };
  const label = qteLabels[route] || qteLabels.campus;

  useEffect(() => {
    soundEngine.playSfx('jumpscare');
    const timer = window.setInterval(() => {
      if (doneRef.current) return;
      const nextTime = Math.max(0, Number((timeLeftRef.current - 0.1).toFixed(2)));
      timeLeftRef.current = nextTime;
      setTimeLeft(nextTime);

      const nextProgress = Math.max(0, progressRef.current - 1.35);
      progressRef.current = nextProgress;
      setProgress(nextProgress);

      if (nextTime <= 0 && !doneRef.current) {
        doneRef.current = true;
        clearInterval(timer);
        onLoseRef.current();
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const handleMash = () => {
    if (doneRef.current) return;
    soundEngine.playSfx('click');
    const nextProgress = Math.min(100, progressRef.current + 9);
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (nextProgress >= 100 && !doneRef.current) {
      doneRef.current = true;
      onWinRef.current();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
      <div
        className="pointer-events-none fixed inset-0 transition-opacity"
        style={{
          boxShadow: `inset 0 0 ${Math.round((1 - timeLeft / 6.5) * 140 + 40)}px rgba(220, 38, 38, 0.72)`,
        }}
      />
      <div className="deepspace-panel border-red-500/80 w-full max-w-sm rounded-3xl p-5 text-center space-y-3 relative z-10">
        <div className="text-base font-bold text-red-400 flex items-center justify-center gap-1.5">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{label.title}</span>
        </div>
        <p className="font-mono-tabular text-xs font-bold text-amber-300">剩餘 {timeLeft.toFixed(1)} 秒</p>
        <div className="w-full h-3 bg-red-950 rounded-full overflow-hidden border border-red-500/60">
          <div className="h-full bg-gradient-to-r from-amber-400 to-red-500 transition-all duration-75" style={{ width: `${progress}%` }} />
        </div>
        <button
          type="button"
          onClick={handleMash}
          className="w-36 h-36 mx-auto rounded-full bg-gradient-to-br from-red-500 to-red-900 border-4 border-red-300 text-white font-bold text-lg flex flex-col items-center justify-center gap-1 active:scale-90 transition shadow-[0_0_28px_rgba(239,68,68,0.7)]"
        >
          <Flame className="w-7 h-7" />
          <span>{label.btn}</span>
        </button>
      </div>
    </div>
  );
};
