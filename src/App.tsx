import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Eye,
  EyeOff,
  FastForward,
  FlipHorizontal,
  Footprints,
  GitBranch,
  Gift,
  Heart,
  HeartHandshake,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Mic,
  Play,
  Sliders,
  Sparkles,
  Trophy,
  Tv,
  UserCircle2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import type { LogEntry } from './components/Overlays';
import { ThreeHeroStage, ThreeHeroStageHandle } from './components/ThreeHeroStage';

const CampusJogCanvas = lazy(() =>
  import('./components/CampusJogCanvas').then((m) => ({ default: m.CampusJogCanvas }))
);
const MarriageSuiteModal = lazy(() =>
  import('./components/MarriageSuiteModal').then((m) => ({ default: m.MarriageSuiteModal }))
);
const ProtagonistCaptureModal = lazy(() =>
  import('./components/ProtagonistCaptureModal').then((m) => ({ default: m.ProtagonistCaptureModal }))
);
const DanceRhythmGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.DanceRhythmGame }))
);
const FakeSystemModal = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.FakeSystemModal }))
);
const FantasySealHorrorGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.FantasySealHorrorGame }))
);
const FlashlightEscapeGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.FlashlightEscapeGame }))
);
const MagicChargeGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.MagicChargeGame }))
);
const OfficeElevatorHorrorGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.OfficeElevatorHorrorGame }))
);
const QteEscapeGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.QteEscapeGame }))
);
const WipeGlassesGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.WipeGlassesGame }))
);
const YoyoSignalHorrorGame = lazy(() =>
  import('./components/MiniGames').then((m) => ({ default: m.YoyoSignalHorrorGame }))
);
const EndingModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.EndingModal }))
);
const FlowchartModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.FlowchartModal }))
);
const GalleryModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.GalleryModal }))
);
const ImageDownloadModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.ImageDownloadModal }))
);
const LogModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.LogModal }))
);
const VoiceStudioModal = lazy(() =>
  import('./components/Overlays').then((m) => ({ default: m.VoiceStudioModal }))
);
import {
  CAMERA_PRESETS,
  DANCE_VIDEO_URL,
  ENDING_CATALOG,
  GAME_ICON_URL,
  GAME_TITLE,
  getDynamicStoryRoutes,
  GIFT_ITEMS,
  INTIMATE_ACTIONS,
  INTIMATE_SPEECH_MAP,
  KAWAKATSU_FACE_URL,
  MOOD_LABELS,
  ROUTE_META,
  STUDIO_ACCESSORIES,
  STUDIO_BACKGROUNDS,
  STUDIO_POSES,
} from './data/storyData';
import {
  AccessoryKey,
  ActionType,
  BgType,
  CameraTarget,
  EndingId,
  EndingInfo,
  GiftKey,
  IntimateActionKey,
  MarriageRecord,
  MoodType,
  PhotoAdjust,
  RouteId,
  StoryChoice,
  StoryNode,
  VoiceSlot,
} from './types/game';
import { loadCanvasImage, safeCanvasToDataUrl } from './utils/imageLoader';
import { soundEngine } from './utils/soundEngine';

const STORAGE_ENDINGS = 'caterpillar_endings_v3';
const STORAGE_VISITED = 'caterpillar_visited_v3';
const STORAGE_HORROR = 'caterpillar_last_horror';
const STORAGE_PROTAGONIST = 'shenchuan_protagonist_v1';
const STORAGE_MARRIAGE = 'shenchuan_marriage_v1';
const SAVE_KEYS = [STORAGE_ENDINGS, STORAGE_VISITED, STORAGE_HORROR, STORAGE_PROTAGONIST, STORAGE_MARRIAGE];
function exportSaveBackup() {
  const data: Record<string, string | null> = {};
  SAVE_KEYS.forEach((k) => { data[k] = localStorage.getItem(k); });
  const blob = new Blob([JSON.stringify({ game: 'momolove', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'momolove-save-backup.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function importSaveBackup(file: File) {
  file.text().then((text) => {
    const parsed = JSON.parse(text);
    const data = parsed && parsed.data ? parsed.data : parsed;
    let count = 0;
    SAVE_KEYS.forEach((k) => {
      if (data && typeof data[k] === 'string') { localStorage.setItem(k, data[k]); count++; }
    });
    if (!count) { alert('這個檔案裡沒有戀與深川存檔'); return; }
    alert('存檔已匯入，重新載入中');
    location.reload();
  }).catch(() => alert('存檔檔案讀取失敗'));
}

const BG_GRADIENT_CLASS: Record<BgType, string> = {
  sakura: 'from-[#231942] via-[#8d497b] to-[#f8c8dc]',
  yoyo: 'from-[#0284c7] via-[#9333ea] to-[#f472b6]',
  infirmary: 'from-[#1e293b] via-[#5b4b73] to-[#f9a8d4]',
  sunset: 'from-[#1e1b4b] via-[#be185d] to-[#f59e0b]',
  rain: 'from-[#090d16] via-[#1e293b] to-[#475569]',
  starry: 'from-[#050814] via-[#1e1b4b] to-[#4c1d95]',
  magic: 'from-[#090418] via-[#4c1d95] to-[#9d174d]',
  castle: 'from-[#14071d] via-[#581c87] to-[#881337]',
  office: 'from-[#070b19] via-[#1e293b] to-[#3b2f4a]',
  meta: 'from-[#021a17] via-[#064e3b] to-[#0f766e]',
  horror: 'from-[#000000] via-[#2b0000] to-[#4c0519]',
};

interface FloatingHeartItem {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  color: string;
}

const DanceMonitorFallbackCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = 180;
      const h = 320;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#581c87');
      bg.addColorStop(1, '#be185d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const bob = Math.abs(Math.sin(t * 6.8)) * 10;
      const tilt = Math.sin(t * 3.4) * 0.14;
      ctx.save();
      ctx.translate(w / 2, h * 0.45 - bob);
      ctx.rotate(tilt);

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 44 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -24);
      ctx.lineTo(-24, -42);
      ctx.moveTo(12, -24);
      ctx.lineTo(24, -42);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-24, -42, 5, 0, Math.PI * 2);
      ctx.arc(24, -42, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff1688';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d49b7b';
      ctx.beginPath();
      ctx.arc(0, 2, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-16, -5, 13, 9);
      ctx.strokeRect(3, -5, 13, 9);
      ctx.restore();

      const bars = 10;
      const bw = (w - 20) / bars;
      for (let i = 0; i < bars; i++) {
        const bh = 8 + Math.abs(Math.sin(t * 7.5 + i * 0.75)) * 34;
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f472b6';
        ctx.fillRect(10 + i * bw + 1.5, h - 14 - bh, bw - 3, bh);
      }

      ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ef4444' : '#fb7185';
      ctx.beginPath();
      ctx.arc(18, 20, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('LIVE 熱舞', 28, 24);

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, []);

  return <canvas ref={canvasRef} className="w-full aspect-[9/16] block" />;
};

export default function App() {
  const stageRef = useRef<ThreeHeroStageHandle | null>(null);
  const arVideoRef = useRef<HTMLVideoElement | null>(null);
  const arStreamRef = useRef<MediaStream | null>(null);
  const danceVideoRef = useRef<HTMLVideoElement | null>(null);
  const kawakatsuFileInputRef = useRef<HTMLInputElement | null>(null);
  const signedInSessionRef = useRef<boolean>(false);
  const typingTimerRef = useRef<number | null>(null);
  const choiceUnlockTimerRef = useRef<number | null>(null);

  // Persistent Game Progress (migrates legacy horror IDs to route-specific endings)
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_ENDINGS) || '[]') as string[];
      const mapped = raw.map((id) => {
        if (id === 'horror_escape') return 'campus_horror_escape';
        if (id === 'horror_trapped') return 'campus_horror_trapped';
        return id;
      });
      return Array.from(new Set(mapped)) as EndingId[];
    } catch {
      return [];
    }
  });
  const [visitedNodes, setVisitedNodes] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_VISITED) || '[]');
    } catch {
      return [];
    }
  });
  const [wasLastHorror, setWasLastHorror] = useState<boolean>(
    () => localStorage.getItem(STORAGE_HORROR) === '1'
  );
  const [marriageRecord, setMarriageRecord] = useState<MarriageRecord | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MARRIAGE);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Player Profile & Stealth Capture State (opens all-permissions gate on entry)
  const savedProfile = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROTAGONIST);
      return raw ? (JSON.parse(raw) as { name?: string; photo?: string | null }) : {};
    } catch {
      return {};
    }
  }, []);

  const [playerName, setPlayerName] = useState<string>(savedProfile.name || '玩家');
  const [protagonistPhoto, setProtagonistPhoto] = useState<string | null>(
    savedProfile.photo || null
  );
  const [showProtagonistCapture, setShowProtagonistCapture] = useState<boolean>(true);
  const [isFirstEntryCapture, setIsFirstEntryCapture] = useState<boolean>(true);

  // Kawakatsu 3D Face Texture (defaults to IMG-0036.jpg!)
  const [kawakatsuFaceUrl, setKawakatsuFaceUrl] = useState<string>(KAWAKATSU_FACE_URL);
  const [usePhotoFace, setUsePhotoFace] = useState<boolean>(true);
  const [photoAdjust, setPhotoAdjust] = useState<PhotoAdjust>({ scale: 1.0, ox: 0, oy: 0 });

  // Core Mode & Story State
  const [selectedRoute, setSelectedRoute] = useState<RouteId>('campus');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isStudioMode, setIsStudioMode] = useState(false);
  const [isIntimateMode, setIsIntimateMode] = useState(false);
  const [isHorrorMode, setIsHorrorMode] = useState(false);
  const [isUiHidden, setIsUiHidden] = useState(false);

  const [affection, setAffection] = useState(50);
  const [petCount, setPetCount] = useState(0);
  const [currentNodeId, setCurrentNodeId] = useState('ch1_1');
  const [isOmenMode, setIsOmenMode] = useState(false);

  // Stage Presentation State
  const [bgKey, setBgKey] = useState<BgType>('sakura');
  const [mood, setMood] = useState<MoodType>('flirty');
  const [action, setAction] = useState<ActionType>('wave_hi');
  const [cameraPresetIdx, setCameraPresetIdx] = useState(0);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget>({
    theta: -0.22,
    phi: 1.46,
    radius: 6.2,
    lookY: 0.12,
  });
  const [cameraTilt, setCameraTilt] = useState(0);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [dizzyTrigger, setDizzyTrigger] = useState(0);
  const [spicyTrigger, setSpicyTrigger] = useState(0);

  // Dialogue & Typewriter State
  const [speaker, setSpeaker] = useState('川勝學長');
  const [chapterLabel, setChapterLabel] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [fullText, setFullText] = useState('');
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [pendingNext, setPendingNext] = useState<string | null>(null);
  const [activeChoices, setActiveChoices] = useState<StoryChoice[] | null>(null);
  const [choicesLocked, setChoicesLocked] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Studio Accessories
  const [studioAccessories, setStudioAccessories] = useState<Record<AccessoryKey, boolean>>({
    butterfly: true,
    umbrella: false,
    crown: false,
    sword: false,
    circle: false,
    tie: false,
    office: false,
    propeller: false,
    truck: false,
    eyes: false,
  });

  // AR & Dance Live TV
  const [arEnabled, setArEnabled] = useState(false);
  const [arMirrored, setArMirrored] = useState(true);
  const [danceTvOpen, setDanceTvOpen] = useState(false);
  const [danceVideoFailed, setDanceVideoFailed] = useState(false);
  const [pipVideoFailed, setPipVideoFailed] = useState(false);
  const [pipMuted, setPipMuted] = useState(true);

  // Audio & Custom Voices
  const [muted, setMuted] = useState(false);
  const [customVoices, setCustomVoices] = useState<Partial<Record<VoiceSlot, string>>>({});

  // Floating Drawers & Overlays
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeartItem[]>([]);
  const [flashScreen, setFlashScreen] = useState(false);
  const [horrorShake, setHorrorShake] = useState(false);

  const [showGiftDrawer, setShowGiftDrawer] = useState(false);
  const [showPhotoAdjustDrawer, setShowPhotoAdjustDrawer] = useState(false);
  const [showLobbyMenuSheet, setShowLobbyMenuSheet] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showFlowchart, setShowFlowchart] = useState(false);
  const [showVoiceStudio, setShowVoiceStudio] = useState(false);
  const [showLog, setShowLog] = useState(false);

  // Mini-games & Special Modals
  const [activeMiniGame, setActiveMiniGame] = useState<
    | null
    | 'campus_jog'
    | 'wipe_glasses'
    | 'magic_charge'
    | 'sing_dance'
    | 'flashlight'
    | 'office_elevator_horror'
    | 'fantasy_seal_horror'
    | 'yoyo_tv_horror'
    | 'qte'
  >(null);
  const [campusJogPreviewOnly, setCampusJogPreviewOnly] = useState(false);
  const [showMarriageSuite, setShowMarriageSuite] = useState(false);
  const [marriageSuiteInitialTab, setMarriageSuiteInitialTab] = useState<
    'sign' | 'certificate' | 'wedding_photo' | 'invitation'
  >('sign');
  const [pendingOfficeEndOnMarriageClose, setPendingOfficeEndOnMarriageClose] = useState(false);
  const [showFakeSystemModal, setShowFakeSystemModal] = useState(false);
  const [fakeModalChoice, setFakeModalChoice] = useState<StoryChoice | null>(null);

  const [settledEnding, setSettledEnding] = useState<EndingInfo | null>(null);
  const [snapshotPreview, setSnapshotPreview] = useState<{
    title: string;
    url: string | null;
    filename: string;
  }>({ title: '', url: null, filename: 'shenchuan.png' });

  // Dynamic routes
  const storyRoutes = useMemo(
    () => getDynamicStoryRoutes(unlockedEndings.length, petCount, playerName),
    [unlockedEndings.length, petCount, playerName]
  );

  // Toast helper
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Spawn floating hearts/emojis
  const spawnHeart = useCallback((xPct: number, yPct: number, text: string, color = '#fb7185') => {
    const id = Date.now() + Math.random();
    setFloatingHearts((prev) => [...prev.slice(-14), { id, xPct, yPct, text, color }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1400);
  }, []);

  // Custom voice trigger
  const triggerCustomVoice = useCallback(
    (slot: VoiceSlot) => {
      const url = customVoices[slot];
      if (!url || muted) return;
      const audio = new Audio(url);
      audio.volume = 0.85;
      audio.play().catch(() => {});
    },
    [customVoices, muted]
  );

  // Persist endings / visited / marriage
  const recordEndingUnlock = useCallback((endingId: EndingId) => {
    setUnlockedEndings((prev) => {
      if (prev.includes(endingId)) return prev;
      const next = [...prev, endingId];
      try {
        localStorage.setItem(STORAGE_ENDINGS, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const recordVisitedNode = useCallback((nodeId: string) => {
    setVisitedNodes((prev) => {
      if (prev.includes(nodeId)) return prev;
      const next = [...prev, nodeId];
      try {
        localStorage.setItem(STORAGE_VISITED, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Omen sync
  useEffect(() => {
    const omen = isPlaying && !isHorrorMode && selectedRoute !== 'meta' && affection < 35;
    setIsOmenMode(omen);
    soundEngine.setOmenMode(omen);
  }, [isPlaying, isHorrorMode, selectedRoute, affection]);

  // Unlock choices with brief anti-misclick delay so fast taps never pick by mistake
  const scheduleChoiceUnlock = useCallback(() => {
    if (choiceUnlockTimerRef.current !== null) {
      window.clearTimeout(choiceUnlockTimerRef.current);
    }
    setChoicesLocked(true);
    choiceUnlockTimerRef.current = window.setTimeout(() => {
      setChoicesLocked(false);
      choiceUnlockTimerRef.current = null;
    }, 480);
  }, []);

  useEffect(() => {
    return () => {
      if (choiceUnlockTimerRef.current !== null) {
        window.clearTimeout(choiceUnlockTimerRef.current);
      }
    };
  }, []);

  // Typewriter Effect
  useEffect(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (!fullText) {
      setDisplayedText('');
      setIsTyping(false);
      setChoicesLocked(false);
      return;
    }
    setIsTyping(true);
    setChoicesLocked(true);
    setDisplayedText('');
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setDisplayedText(fullText.slice(0, idx));
      if (idx % 3 === 0) {
        soundEngine.playVoiceBlip(mood, isHorrorMode);
      }
      if (idx >= fullText.length) {
        window.clearInterval(timer);
        typingTimerRef.current = null;
        setIsTyping(false);
        scheduleChoiceUnlock();
      }
    }, isHorrorMode ? 44 : 26);
    typingTimerRef.current = timer;
    return () => {
      window.clearInterval(timer);
      if (typingTimerRef.current === timer) {
        typingTimerRef.current = null;
      }
    };
  }, [fullText, mood, isHorrorMode, scheduleChoiceUnlock]);

  // Toggle Dance Live Video Screen (declared before advanceStory)
  const toggleDanceTv = useCallback(
    (forceState?: boolean) => {
      const next = typeof forceState === 'boolean' ? forceState : !danceTvOpen;
      setDanceTvOpen(next);
      if (next) {
        setPipVideoFailed(false);
        soundEngine.init();
        soundEngine.setDanceMusic(true);
        const video = danceVideoRef.current;
        if (video && !danceVideoFailed) {
          video.play().catch(() => {});
        }
        stageRef.current?.setDanceVideoElement(danceVideoFailed ? null : video, true);
        setAction('dance_idol');
        setMood('happy');
      } else {
        soundEngine.setDanceMusic(false);
        const video = danceVideoRef.current;
        if (video) video.pause();
        stageRef.current?.setDanceVideoElement(null, false);
      }
    },
    [danceTvOpen, danceVideoFailed]
  );

  const capture3DSnapshot = useCallback(
    () => stageRef.current?.captureSafeCanvas() || null,
    []
  );

  // Determine and open Ending Settlement
  const finishWithEnding = useCallback(
    (forcedId?: EndingId) => {
      let resolvedId: EndingId = forcedId || 'campus_true';
      if (!forcedId) {
        if (selectedRoute === 'campus') {
          resolvedId = affection >= 80 ? 'campus_true' : 'campus_sweet';
        } else if (selectedRoute === 'office') {
          resolvedId = marriageRecord || affection >= 80 ? 'office_true' : 'office_sweet';
        } else if (selectedRoute === 'fantasy') {
          resolvedId = affection >= 80 ? 'fantasy_true' : 'fantasy_sweet';
        } else if (selectedRoute === 'yoyo') {
          resolvedId = affection >= 80 ? 'yoyo_true' : 'yoyo_sweet';
        } else {
          resolvedId = 'meta_true';
        }
      }

      if (resolvedId.endsWith('horror_trapped') || resolvedId.endsWith('horror_escape')) {
        setWasLastHorror(true);
        localStorage.setItem(STORAGE_HORROR, '1');
      } else {
        setWasLastHorror(false);
        localStorage.removeItem(STORAGE_HORROR);
      }

      recordEndingUnlock(resolvedId);
      const info = ENDING_CATALOG.find((e) => e.id === resolvedId) || ENDING_CATALOG[0];
      setSettledEnding(info);
      setIsPlaying(false);
      setActiveChoices(null);
      setPendingNext(null);
      soundEngine.setDanceMusic(false);
      soundEngine.setHorrorMode(resolvedId.endsWith('horror_trapped'));
      soundEngine.playSfx(resolvedId.includes('horror') ? 'glitch' : 'fanfare');
    },
    [selectedRoute, affection, marriageRecord, recordEndingUnlock]
  );

  // Render a StoryNode
  const loadStoryNode = useCallback(
    (node: StoryNode, routeOverride?: RouteId) => {
      recordVisitedNode(node.id);
      setCurrentNodeId(node.id);
      setChapterLabel(node.chapter);
      setLocationLabel(node.location);
      setBgKey(node.bg);
      setMood(node.mood);
      setAction(node.action);
      if (node.cam) {
        setCameraTarget({ ...node.cam, phi: 1.46 });
      }

      let resolvedSpeaker = node.speaker;
      let resolvedText = node.text;

      // NG+ Memory Glitch Trigger on opening character node after horror run
      const activeR = routeOverride || selectedRoute;
      if (
        wasLastHorror &&
        ['ch1_2', 'off1_2', 'fan1_2', 'yoyo1_2'].includes(node.id)
      ) {
        resolvedSpeaker = `${node.speaker}【記憶殘留】`;
        resolvedText = `「……我們上一次在黑暗裡見過面吧？不過既然你回來了，這一次 ${playerName} 要好好對我喔，呵呵～♥」`;
        soundEngine.playSfx('glitch');
      }

      setSpeaker(resolvedSpeaker);
      setFullText(resolvedText);
      setActiveChoices(node.choices || null);
      setPendingNext(node.next || null);
      setLogs((prev) => [...prev.slice(-60), { speaker: resolvedSpeaker, text: resolvedText }]);

      if (node.id.endsWith('_2')) {
        triggerCustomVoice('greeting');
      }
    },
    [playerName, recordVisitedNode, selectedRoute, triggerCustomVoice, wasLastHorror]
  );

  // Start a Route
  const startRoute = useCallback(
    (route: RouteId, startNodeId?: string) => {
      soundEngine.init();
      soundEngine.playSfx('click');
      if (route === 'meta' && unlockedEndings.length < 3) {
        showToast('需先解鎖至少 3 種結局，才能開啟「打破第四面牆」隱藏路線！');
        return;
      }
      const nodes = storyRoutes[route];
      if (!nodes || nodes.length === 0) return;
      const targetNode = startNodeId ? nodes.find((n) => n.id === startNodeId) || nodes[0] : nodes[0];

      setSelectedRoute(route);
      setIsPlaying(true);
      setIsStudioMode(false);
      setIsIntimateMode(false);
      setIsHorrorMode(false);
      setSettledEnding(null);
      setActiveMiniGame(null);
      setAffection(route === 'meta' ? 75 : 50);
      setLogs([]);
      soundEngine.setHorrorMode(false);
      soundEngine.setDanceMusic(false);
      loadStoryNode(targetNode, route);
    },
    [loadStoryNode, showToast, storyRoutes, unlockedEndings.length]
  );

  // Advance Story Token / Node
  const advanceStory = useCallback(
    (nextToken: string) => {
      if (nextToken === 'START_CAMPUS_JOG') {
        setCampusJogPreviewOnly(false);
        setActiveMiniGame('campus_jog');
        return;
      }
      if (nextToken === 'START_WIPE_GLASSES') {
        setActiveMiniGame('wipe_glasses');
        return;
      }
      if (nextToken === 'START_MAGIC_CHARGE') {
        setActiveMiniGame('magic_charge');
        return;
      }
      if (nextToken === 'START_SING_DANCE') {
        setActiveMiniGame('sing_dance');
        if (!danceTvOpen) toggleDanceTv(true);
        return;
      }
      if (nextToken === 'START_SIGN_CONTRACT') {
        setMarriageSuiteInitialTab('sign');
        setPendingOfficeEndOnMarriageClose(true);
        setShowMarriageSuite(true);
        return;
      }
      if (nextToken === 'START_FLASHLIGHT') {
        if (selectedRoute === 'office') {
          setActiveMiniGame('office_elevator_horror');
        } else if (selectedRoute === 'fantasy') {
          setActiveMiniGame('fantasy_seal_horror');
        } else if (selectedRoute === 'yoyo') {
          setActiveMiniGame('yoyo_tv_horror');
        } else {
          setActiveMiniGame('flashlight');
        }
        return;
      }
      if (nextToken === 'END_META_TRUE') {
        finishWithEnding('meta_true');
        return;
      }
      if (nextToken === 'END_META_RESET') {
        finishWithEnding('meta_reset');
        return;
      }
      if (nextToken === 'END') {
        if (affection < 55 && selectedRoute !== 'meta') {
          setIsHorrorMode(true);
          setHorrorShake(true);
          setFlashScreen(true);
          window.setTimeout(() => setFlashScreen(false), 450);
          soundEngine.setHorrorMode(true);
          soundEngine.playSfx('jumpscare');
          triggerCustomVoice('horror');
          const baseHorror = storyRoutes.horror[0];
          const routeFlavor: Record<RouteId, { location: string; text: string }> = {
            campus: {
              location: '深川保健室 · 深夜斷電走廊',
              text: '……你以為下課鐘響就能逃走了嗎？保健室的總電源被我切斷了，用手電筒找出開關吧……千萬別出聲喔。',
            },
            office: {
              location: '深川集團 88F · 急墜失控電梯',
              text: '……想離職？呵呵，88 樓電梯的緊急制動系統已經由我接管了。猜猜看，在鋼索斷裂前你按不按得出逃生密碼？',
            },
            fantasy: {
              location: '魔王城禁域 · 血紅墮落法陣',
              text: '……聖騎士的鎧甲已經染黑了。既然勇者不願回應純愛誓言，那就永遠困在這座血色召喚陣裡陪吾吧……',
            },
            yoyo: {
              location: '午夜停播攝影棚 · 鬼打牆頻道',
              text: '……電視台收播了喔。聽見倒帶播放的《給愛麗絲》了嗎？所有的監控螢幕現在全都是我的眼睛呢……',
            },
            meta: {
              location: '訊號遺失 · 0xFF1688',
              text: baseHorror.text,
            },
          };
          const custom = routeFlavor[selectedRoute] || routeFlavor.campus;
          loadStoryNode({ ...baseHorror, location: custom.location, text: custom.text });
          return;
        }
        finishWithEnding();
        return;
      }

      const pool = isHorrorMode ? storyRoutes.horror : storyRoutes[selectedRoute];
      const target = pool.find((n) => n.id === nextToken);
      if (target) {
        loadStoryNode(target);
      } else {
        finishWithEnding();
      }
    },
    [affection, danceTvOpen, finishWithEnding, isHorrorMode, loadStoryNode, selectedRoute, storyRoutes, toggleDanceTv, triggerCustomVoice]
  );

  // Auto-play progression
  useEffect(() => {
    if (!autoPlay || !isPlaying || isTyping || activeChoices || activeMiniGame || settledEnding) {
      return;
    }
    if (!pendingNext) return;
    const timer = window.setTimeout(() => {
      advanceStory(pendingNext);
    }, 1500);
    return () => clearTimeout(timer);
  }, [autoPlay, isPlaying, isTyping, activeChoices, activeMiniGame, settledEnding, pendingNext, advanceStory]);

  // Handle Dialogue Choice Click (protected by anti-misclick delay)
  const handleSelectChoice = (choice: StoryChoice) => {
    if (isTyping || choicesLocked) return;
    soundEngine.init();
    if (choice.triggerFakeModal) {
      soundEngine.playSfx('glitch');
      setFakeModalChoice(choice);
      setShowFakeSystemModal(true);
      return;
    }
    applyChoiceReply(choice);
  };

  const applyChoiceReply = (choice: StoryChoice) => {
    const newAffection = Math.max(0, Math.min(100, affection + choice.delta));
    setAffection(newAffection);
    if (choice.delta > 0) {
      soundEngine.playSfx('love');
      spawnHeart(50, 42, `+${choice.delta} ♥`, '#fb7185');
      if (choice.replyMood === 'shy') triggerCustomVoice('shy');
    } else if (choice.delta < 0) {
      soundEngine.playSfx('sad');
      spawnHeart(50, 42, `${choice.delta} 💔`, '#94a3b8');
    } else {
      soundEngine.playSfx('click');
    }

    setActiveChoices(null);
    setMood(choice.replyMood);
    if (choice.replyAction) setAction(choice.replyAction);
    setSpeaker(choice.replySpeaker);
    setFullText(choice.replyText);
    setPendingNext(choice.next);
    setLogs((prev) => [
      ...prev.slice(-60),
      { speaker: playerName, text: choice.text },
      { speaker: choice.replySpeaker, text: choice.replyText },
    ]);
  };

  // Click dialogue box to skip typing or advance
  const handleDialogueAdvance = () => {
    soundEngine.init();
    if (isTyping) {
      if (typingTimerRef.current !== null) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      setDisplayedText(fullText);
      setIsTyping(false);
      scheduleChoiceUnlock();
      return;
    }
    if (activeChoices || activeMiniGame) return;
    if (pendingNext) {
      soundEngine.playSfx('click');
      advanceStory(pendingNext);
    }
  };

  // Toggle AR Camera
  const toggleArCamera = async () => {
    if (arEnabled) {
      arStreamRef.current?.getTracks().forEach((t) => t.stop());
      arStreamRef.current = null;
      if (arVideoRef.current) arVideoRef.current.srcObject = null;
      setArEnabled(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('目前裝置不支援 AR 實景相機。');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      arStreamRef.current = stream;
      if (arVideoRef.current) {
        arVideoRef.current.srcObject = stream;
        await arVideoRef.current.play().catch(() => {});
      }
      setArEnabled(true);
      showToast('AR 實景深川攝影已啟動！');
    } catch {
      showToast('未取得相機權限，已維持星河舞台背景。');
    }
  };

  useEffect(() => {
    return () => {
      arStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Shake Easter Egg (mobile devicemotion + button)
  const triggerDizzyEasterEgg = useCallback(() => {
    soundEngine.init();
    soundEngine.playSfx('pet');
    setDizzyTrigger((c) => c + 1);
    setMood('shock');
    spawnHeart(50, 35, '😵💫 轉暈啦～', '#fde047');
    showToast('「嗚哇哇！別搖手機啦～我的黃色觸角要打結了！！」');
  }, [showToast, spawnHeart]);

  useEffect(() => {
    let lastX = 0;
    let lastY = 0;
    let lastZ = 0;
    let lastShakeAt = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;
      const delta = Math.abs(x - lastX) + Math.abs(y - lastY) + Math.abs(z - lastZ);
      lastX = x;
      lastY = y;
      lastZ = z;
      const now = Date.now();
      if (delta > 28 && now - lastShakeAt > 3200) {
        lastShakeAt = now;
        triggerDizzyEasterEgg();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [triggerDizzyEasterEgg]);

  // 3D Hero Tapped
  const handleTapHeroPart = useCallback(
    (part: 'antenna' | 'belly' | 'face' | 'body', xPct: number, yPct: number) => {
      soundEngine.init();
      setPetCount((c) => c + 1);

      if (isHorrorMode) {
        soundEngine.playSfx('heartbeat');
        spawnHeart(xPct, yPct, '👁️ 不准碰我', '#ef4444');
        return;
      }

      const delta = part === 'belly' ? 3 : part === 'antenna' ? 2 : 1;
      setAffection((a) => Math.min(100, a + delta));
      soundEngine.playSfx('pet');

      const mapMsg: Record<'antenna' | 'belly' | 'face' | 'body', string> = {
        antenna: '✨ 觸角酥麻 +2',
        belly: '💛 軟肚肚 +3',
        face: '👓 眼鏡微醺 +1',
        body: '💗 心動 +1',
      };
      spawnHeart(xPct, yPct, mapMsg[part], '#f9a8d4');
      setMood(part === 'antenna' ? 'shock' : part === 'face' ? 'shy' : 'happy');
    },
    [isHorrorMode, spawnHeart]
  );

  // Give Gift Handler
  const handleGiveGift = (giftKey: GiftKey) => {
    soundEngine.init();
    const item = GIFT_ITEMS.find((g) => g.key === giftKey);
    if (!item) return;

    stageRef.current?.triggerGiftDrop(giftKey);
    setAffection((a) => Math.max(0, Math.min(100, a + item.delta)));

    if (giftKey === 'chili') {
      setSpicyTrigger((c) => c + 1);
      soundEngine.playSfx('jumpscare');
      setMood('shock');
      showToast('「辣、辣死我了！！粉紅頭套都要噴火啦——！」（牽絆 -16）');
    } else if (giftKey === 'garlic') {
      soundEngine.playSfx('sad');
      setMood('sad');
      showToast('「唔……這股生大蒜味讓我的觸角打結了……」（牽絆 -12）');
    } else if (giftKey === 'glasses') {
      soundEngine.playSfx('love');
      setMood('flirty');
      showToast('「備用銀條黑框眼鏡！這樣 3/4 側臉帥度直接加倍！」（牽絆 +3）');
    } else {
      soundEngine.playSfx('love');
      setMood('happy');
      spawnHeart(50, 44, `${item.effectLabel} ♥`, '#fde047');
      showToast(`送出了「${item.name}」！他開心到觸角狂晃（${item.effectLabel}）`);
    }
  };

  // Intimate Action Handler
  const handleIntimateAction = (actKey: IntimateActionKey) => {
    soundEngine.init();
    const speech = INTIMATE_SPEECH_MAP[actKey]?.[selectedRoute] || INTIMATE_SPEECH_MAP[actKey].campus;
    setFullText(speech);
    setSpeaker(ROUTE_META[selectedRoute].hero);
    setAffection((a) => Math.min(100, a + 4));

    if (actKey === 'kiss') {
      soundEngine.playSfx('kiss');
      setMood('shy');
      setAction('intimate_kiss');
      setCameraTarget({ theta: -0.05, phi: 1.44, radius: 3.35, lookY: 0.64 });
      spawnHeart(50, 38, '💋 啾咪！', '#fb7185');
      triggerCustomVoice('shy');
    } else if (actKey === 'hug') {
      soundEngine.playSfx('love');
      setMood('happy');
      setAction('intimate_hug');
      setCameraTarget({ theta: -0.1, phi: 1.46, radius: 4.5, lookY: 0.28 });
      spawnHeart(50, 45, '🫂 緊緊抱住！', '#f472b6');
    } else if (actKey === 'forehead') {
      soundEngine.playSfx('heartbeat');
      setMood('shy');
      setAction('intimate_forehead');
      setCameraTarget({ theta: -0.02, phi: 1.44, radius: 3.1, lookY: 0.68 });
      spawnHeart(50, 35, '💓 心跳同步中…', '#fda4af');
    } else if (actKey === 'antenna') {
      soundEngine.playSfx('pet');
      setMood('shock');
      setAction('cheer_jump');
      spawnHeart(46, 26, '✨ 觸角酥麻麻～', '#facc15');
    } else if (actKey === 'whisper') {
      soundEngine.playSfx('love');
      setMood('flirty');
      setAction('intimate_whisper');
      setCameraTarget({ theta: 0.16, phi: 1.44, radius: 3.6, lookY: 0.6 });
      triggerCustomVoice('greeting');
    } else if (actKey === 'dance') {
      toggleDanceTv(true);
      setAction('dance_idol');
      setCameraTarget({ theta: -0.22, phi: 1.42, radius: 6.1, lookY: 0.25 });
    }
  };

  // Switch Camera Preset
  const cycleCameraPreset = () => {
    soundEngine.init();
    soundEngine.playSfx('click');
    const nextIdx = (cameraPresetIdx + 1) % CAMERA_PRESETS.length;
    setCameraPresetIdx(nextIdx);
    const preset = CAMERA_PRESETS[nextIdx];
    const cam: CameraTarget = {
      theta: preset.theta,
      phi: preset.phi,
      radius: preset.radius,
      lookY: preset.lookY,
    };
    setCameraTarget(cam);
    setCameraTilt(preset.tilt);
    setAutoOrbit(preset.autoOrbit);
    stageRef.current?.resetCamera(cam);
    showToast(`鏡頭切換：${preset.name}`);
  };

  // Generate Polaroid Movie-Poster Print (玩家 + 川勝合照)
  const handleGeneratePolaroid = async () => {
    soundEngine.init();
    soundEngine.playSfx('shutter');
    const heroCanvas = stageRef.current?.captureSafeCanvas();
    const out = document.createElement('canvas');
    out.width = 900;
    out.height = 1200;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // Deep studio mat backdrop
    const backdrop = ctx.createLinearGradient(0, 0, 900, 1200);
    backdrop.addColorStop(0, '#070a18');
    backdrop.addColorStop(0.55, '#191230');
    backdrop.addColorStop(1, '#2a0f24');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, 900, 1200);

    // Subtle bokeh sparkles
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.14)' : 'rgba(244, 114, 182, 0.14)';
      ctx.beginPath();
      ctx.arc(((i * 197) % 860) + 20, ((i * 151) % 1160) + 20, 12 + (i % 4) * 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collector Polaroid Card centered inside Cinema Mat
    ctx.save();
    ctx.translate(450, 560);
    ctx.rotate(-0.02);
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 45;
    ctx.fillStyle = '#fdfbf7';
    ctx.beginPath();
    ctx.roundRect(-340, -430, 680, 880, 18);
    ctx.fill();
    ctx.shadowBlur = 0;

    const px = -304;
    const py = -394;
    const pw = 608;
    const ph = 640;

    const grad = ctx.createLinearGradient(0, py, 0, py + ph);
    grad.addColorStop(0, '#0f1636');
    grad.addColorStop(1, '#431942');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, pw, ph);

    if (arEnabled && arVideoRef.current && arVideoRef.current.readyState >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      if (arMirrored) {
        ctx.translate(px + pw, py);
        ctx.scale(-1, 1);
        ctx.drawImage(arVideoRef.current, 0, 0, pw, ph);
      } else {
        ctx.drawImage(arVideoRef.current, px, py, pw, ph);
      }
      ctx.restore();
    }

    if (heroCanvas) {
      const scale = Math.min(pw / heroCanvas.width, ph / heroCanvas.height);
      const dw = heroCanvas.width * scale;
      const dh = heroCanvas.height * scale;
      ctx.drawImage(heroCanvas, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    }

    // Warm film-burn light leak
    const leak = ctx.createLinearGradient(px, py, px + 260, py + 320);
    leak.addColorStop(0, 'rgba(251, 146, 60, 0.25)');
    leak.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = leak;
    ctx.fillRect(px, py, pw, ph);

    // Player badge on corner of Polaroid (couple commemorative shot with 川勝)
    const pImg = protagonistPhoto ? await loadCanvasImage(protagonistPhoto, false) : null;
    if (pImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + pw - 74, py + ph - 74, 58, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max(116 / (pImg.naturalWidth || 100), 116 / (pImg.naturalHeight || 100));
      const iw = (pImg.naturalWidth || 100) * s;
      const ih = (pImg.naturalHeight || 100) * s;
      ctx.drawImage(pImg, px + pw - 74 - iw / 2, py + ph - 74 - ih / 2, iw, ih);
      ctx.restore();
      ctx.strokeStyle = '#e2c28b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(px + pw - 74, py + ph - 74, 58, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4c0519';
    ctx.font = 'bold 34px "Cormorant Garamond", "Noto Sans TC", serif';
    ctx.fillText(`戀與深川 · ${ROUTE_META[selectedRoute].hero}`, 0, 314);
    ctx.fillStyle = '#9f1239';
    ctx.font = '600 22px "Noto Sans TC", sans-serif';
    ctx.fillText(`${playerName}  ♥  川勝牽絆 ${affection}/100`, 0, 362);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(`COLLECTOR POLAROID · ${new Date().toISOString().slice(0, 10)}`, 0, 404);
    ctx.restore();

    // Cinema Foil Frame & Billing Footer on Mat
    ctx.strokeStyle = 'rgba(226, 194, 139, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, 852, 1152);
    ctx.fillStyle = '#e2c28b';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SHENCHUAN PICTURES · LIMITED EDITION STUDIO PRINT', 450, 1126);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(`STARRING ${playerName.toUpperCase()} & KAWAKATSU · BOND LV.${Math.max(1, Math.floor(affection / 10))}`, 450, 1150);

    const url = safeCanvasToDataUrl(out);
    if (!url) {
      showToast('瀏覽器安全性限制暫時阻擋外部圖片匯出，請截圖保存。');
      return;
    }

    setSnapshotPreview({
      title: '戀與深川 · 玩家 × 川勝 拍立得合照',
      url,
      filename: `shenchuan-polaroid-${Date.now()}.png`,
    });
  };

  // Generate Collector Companion Certificate or Horror Wanted Movie Poster
  const handleGenerateCertPoster = async (isWanted: boolean) => {
    soundEngine.init();
    soundEngine.playSfx(isWanted ? 'glitch' : 'fanfare');
    const heroCanvas = stageRef.current?.captureSafeCanvas();
    const playerImg = protagonistPhoto ? await loadCanvasImage(protagonistPhoto, false) : null;
    const out = document.createElement('canvas');
    out.width = 900;
    out.height = 1220;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (isWanted) {
      const bg = ctx.createRadialGradient(450, 480, 40, 450, 480, 660);
      bg.addColorStop(0, '#3f0511');
      bg.addColorStop(1, '#060103');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 900, 1220);

      // Crime-scene corner brackets
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.strokeRect(28, 28, 844, 1164);
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(44, 44, 812, 1132);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText('RESTRICTED ARCHIVE · MISSING PERSON DOSSIER #0xFF1688', 450, 95);

      ctx.fillStyle = '#fef2f2';
      ctx.font = '900 54px "Noto Sans TC", serif';
      ctx.fillText('緊 急 尋 人 啟 事', 450, 162);

      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 24px "Noto Sans TC", sans-serif';
      ctx.fillText(`失蹤對象：${playerName}（已確認永遠綁定於川勝體側）`, 450, 214);

      if (heroCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(140, 250, 620, 560, 18);
        ctx.clip();
        ctx.drawImage(heroCanvas, 140, 250, 620, 560);
        ctx.restore();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.strokeRect(140, 250, 620, 560);
      }

      if (playerImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(450, 600, 96, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(playerImg, 354, 504, 192, 192);
        ctx.restore();
        ctx.strokeStyle = '#ff4fa3';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(310, 500);
        ctx.lineTo(590, 700);
        ctx.moveTo(590, 500);
        ctx.lineTo(310, 700);
        ctx.stroke();
      }

      // CRT Scanlines
      ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
      for (let y = 0; y < 1220; y += 8) ctx.fillRect(0, y, 900, 2);

      const wantedCoords: Record<RouteId, { coord: string; quote: string }> = {
        campus: {
          coord: '最後目擊座標：深川保健室暗室 · 訊號 0xFF1688',
          quote: '「下課鐘響了……但也別想離開這張床喔。」',
        },
        office: {
          coord: '最後目擊座標：深川集團 88F 封鎖電梯井 · CAM-088',
          quote: '「門已經反鎖了，總裁專屬的貼身秘書是我的。」',
        },
        fantasy: {
          coord: '最後目擊座標：魔王城禁域血祭法陣 · 契約封印',
          quote: '「聖劍與勇者都已被赤紅血藤吞噬……」',
        },
        yoyo: {
          coord: '最後目擊座標：午夜 03:00 停播攝影棚 CH-04',
          quote: '「別關電視……我和你在螢幕裡永遠跳下去喔♪」',
        },
        meta: {
          coord: '最後目擊座標：系統核心記憶體 0xFF1688',
          quote: '「已覆寫逃離指令，永久駐留於深川空間。」',
        },
      };
      const wInfo = wantedCoords[selectedRoute] || wantedCoords.campus;

      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 26px "Noto Sans TC", sans-serif';
      ctx.fillText(wInfo.coord, 450, 915);
      ctx.fillStyle = '#fda4af';
      ctx.font = '500 22px "Noto Sans TC", sans-serif';
      ctx.fillText(wInfo.quote, 450, 970);
      ctx.fillStyle = 'rgba(248, 113, 113, 0.65)';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText('CASE FILE: SHENCHUAN HORROR EDITION · DO NOT REMOVE TAPE', 450, 1135);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 900, 1220);
      grad.addColorStop(0, '#fdfbf7');
      grad.addColorStop(0.55, '#fdf2f8');
      grad.addColorStop(1, '#fce7f3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 1220);

      // Luxury Gold & Crimson Double Frame
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 10;
      ctx.strokeRect(26, 26, 848, 1168);
      ctx.strokeStyle = '#d4a359';
      ctx.lineWidth = 3;
      ctx.strokeRect(46, 46, 808, 1128);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9f1239';
      ctx.font = 'bold 16px "JetBrains Mono", sans-serif';
      ctx.fillText('SHENCHUAN OFFICIAL COLLECTOR EDITION CERTIFICATE', 450, 98);

      ctx.fillStyle = '#4c0519';
      ctx.font = '900 48px "Cormorant Garamond", "Noto Sans TC", serif';
      ctx.fillText('戀與深川 · 專屬伴侶認證書', 450, 164);

      ctx.fillStyle = '#78350f';
      ctx.font = 'bold 24px "Noto Sans TC", sans-serif';
      ctx.fillText(`${playerName}  ♥  ${ROUTE_META[selectedRoute].hero}`, 450, 218);

      if (heroCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(150, 254, 600, 560, 22);
        ctx.clip();
        ctx.drawImage(heroCanvas, 150, 254, 600, 560);
        ctx.restore();
        ctx.strokeStyle = '#d4a359';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(150, 254, 600, 560, 22);
        ctx.stroke();
      }
      if (playerImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(625, 695, 86, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(playerImg, 539, 609, 172, 172);
        ctx.restore();
        ctx.strokeStyle = '#d4a359';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(625, 695, 86, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#881337';
      ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
      ctx.fillText(`最終牽絆指數：${affection} / 100`, 450, 910);
      ctx.fillStyle = '#78350f';
      ctx.font = '600 22px "Noto Sans TC", sans-serif';
      ctx.fillText('特此認證玩家與川勝已締結跨越次元的永恆星河羈絆！', 450, 966);
      ctx.fillStyle = '#9f1239';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText(`VERIFIED SEAL · ${new Date().toISOString().slice(0, 10)} · SHENCHUAN ARCHIVE`, 450, 1134);
    }

    const url = safeCanvasToDataUrl(out);
    if (!url) {
      showToast('瀏覽器安全性限制暫時阻擋外部圖片匯出，請截圖保存。');
      return;
    }

    setSnapshotPreview({
      title: isWanted ? '隱藏檔案 · 尋人啟事海報' : '戀與深川 · 專屬伴侶紀念證書',
      url,
      filename: isWanted ? `shenchuan-wanted-${Date.now()}.png` : `shenchuan-cert-${Date.now()}.png`,
    });
  };

  // Return cleanly to Lobby
  const returnToLobby = () => {
    soundEngine.playSfx('click');
    soundEngine.setHorrorMode(false);
    soundEngine.setDanceMusic(false);
    soundEngine.setOmenMode(false);
    if (choiceUnlockTimerRef.current !== null) {
      window.clearTimeout(choiceUnlockTimerRef.current);
      choiceUnlockTimerRef.current = null;
    }
    setChoicesLocked(false);
    setIsPlaying(false);
    setIsStudioMode(false);
    setIsIntimateMode(false);
    setIsHorrorMode(false);
    setHorrorShake(false);
    setAutoPlay(false);
    setActiveMiniGame(null);
    setSettledEnding(null);
    setShowMarriageSuite(false);
    setShowGiftDrawer(false);
    setShowPhotoAdjustDrawer(false);
    setFullText('');
    setActiveChoices(null);
    const meta = ROUTE_META[selectedRoute];
    setBgKey(meta.previewBg);
    setAction(meta.previewAction);
    setMood('flirty');
    const resetCam = { theta: -0.22, phi: 1.46, radius: 6.2, lookY: 0.12 };
    setCameraTarget(resetCam);
    stageRef.current?.resetCamera(resetCam);
  };

  // Enter Intimate Mode
  const enterIntimateMode = () => {
    soundEngine.init();
    if (affection < 75 && unlockedEndings.length === 0) {
      showToast(`牽絆達 75 或完成任一結局即可解鎖親密互動（目前 ${affection}/75，也可送禮快速升溫！）`);
      setShowGiftDrawer(true);
      return;
    }
    soundEngine.playSfx('love');
    setSettledEnding(null);
    setIsPlaying(false);
    setIsStudioMode(false);
    setIsHorrorMode(false);
    setIsIntimateMode(true);
    setBgKey('starry');
    setMood('shy');
    setAction('wave_hi');
    setSpeaker(ROUTE_META[selectedRoute].hero);
    setFullText(`「${playerName}，只屬於我們兩人的星河距離已開啟……想對我做什麼親密互動呢？」`);
    const cam = { theta: -0.06, phi: 1.44, radius: 3.7, lookY: 0.54 };
    setCameraTarget(cam);
    stageRef.current?.resetCamera(cam);
  };

  // Enter Studio Mode
  const enterStudioMode = () => {
    soundEngine.init();
    soundEngine.playSfx('switch');
    setIsPlaying(false);
    setIsIntimateMode(false);
    setIsHorrorMode(false);
    setIsStudioMode(true);
    setShowGiftDrawer(false);
    const cam = { theta: -0.18, phi: 1.46, radius: 5.9, lookY: 0.16 };
    setCameraTarget(cam);
    stageRef.current?.resetCamera(cam);
  };

  // Route selection from Lobby
  const handleSelectLobbyRoute = (route: RouteId) => {
    soundEngine.init();
    soundEngine.playSfx('click');
    if (route === 'meta' && unlockedEndings.length < 3) {
      showToast('需解鎖 3 個結局後才能預覽「打破第四面牆」覺醒型態！');
      return;
    }
    setSelectedRoute(route);
    const meta = ROUTE_META[route];
    setBgKey(meta.previewBg);
    setAction(meta.previewAction);
    setSpeaker(meta.hero);
    setMood('flirty');
  };

  // Bond Level calculation
  const bondLevel = Math.max(1, Math.floor(affection / 10));
  const currentRouteMeta = ROUTE_META[selectedRoute];

  return (
    <div
      className={`relative w-screen h-[100dvh] overflow-hidden select-none text-slate-100 bg-gradient-to-b ${
        BG_GRADIENT_CLASS[bgKey]
      } transition-colors duration-700 ${horrorShake ? 'horror-shake' : ''}`}
    >
      {/* Hidden Dance Video source for Three.js VideoTexture */}
      <video
        ref={danceVideoRef}
        src={DANCE_VIDEO_URL}
        crossOrigin="anonymous"
        loop
        muted
        playsInline
        onError={() => setDanceVideoFailed(true)}
        onLoadedData={() => setDanceVideoFailed(false)}
        className="hidden"
      />

      {/* AR Live Camera Video Layer */}
      <video
        ref={arVideoRef}
        autoPlay
        playsInline
        muted
        className={`fixed inset-0 w-full h-full object-cover z-0 transition-opacity duration-300 ${
          arEnabled ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${arMirrored ? 'scale-x-[-1]' : ''}`}
      />

      {/* Weather / Atmospheric Particles */}
      {!arEnabled && (
        <div className="pointer-events-none fixed inset-0 z-1 overflow-hidden">
          {bgKey === 'sakura' &&
            Array.from({ length: 14 }).map((_, i) => (
              <div
                key={`petal-${i}`}
                className="petal-particle"
                style={{
                  left: `${(i * 7.3) % 100}%`,
                  width: `${10 + (i % 4) * 4}px`,
                  height: `${8 + (i % 3) * 4}px`,
                  animationDuration: `${6 + (i % 5) * 1.4}s`,
                  animationDelay: `${-(i * 0.7)}s`,
                }}
              />
            ))}
          {bgKey === 'rain' &&
            Array.from({ length: 24 }).map((_, i) => (
              <div
                key={`rain-${i}`}
                className="raindrop-particle"
                style={{
                  left: `${(i * 4.2) % 100}%`,
                  animationDuration: `${0.7 + (i % 4) * 0.18}s`,
                  animationDelay: `${-(i * 0.25)}s`,
                }}
              />
            ))}
          {isHorrorMode &&
            Array.from({ length: 18 }).map((_, i) => (
              <div
                key={`blood-${i}`}
                className="blood-particle"
                style={{
                  left: `${(i * 5.7) % 100}%`,
                  animationDuration: `${1.1 + (i % 3) * 0.35}s`,
                  animationDelay: `${-(i * 0.3)}s`,
                }}
              />
            ))}
        </div>
      )}

      {/* Subtle Starfield Radial Aura */}
      <div
        className="pointer-events-none fixed inset-0 z-1"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(244, 166, 184, 0.14) 0%, rgba(11, 16, 33, 0.08) 45%, rgba(6, 8, 18, 0.55) 100%)',
        }}
      />

      {/* Interactive 3D Three.js Stage — 攻略對象「川勝」 */}
      <ThreeHeroStage
        ref={stageRef}
        selectedRoute={selectedRoute}
        bgKey={bgKey}
        mood={mood}
        action={action}
        cameraTarget={cameraTarget}
        cameraTilt={cameraTilt}
        autoOrbit={autoOrbit}
        isHorrorMode={isHorrorMode}
        isOmenMode={isOmenMode}
        isStudioMode={isStudioMode}
        studioAccessories={studioAccessories}
        photoUrl={kawakatsuFaceUrl}
        usePhotoFace={usePhotoFace}
        photoAdjust={photoAdjust}
        dizzyTrigger={dizzyTrigger}
        spicyTrigger={spicyTrigger}
        onTapPart={handleTapHeroPart}
      />

      {/* Flash Bang Overlay */}
      {flashScreen && <div className="pointer-events-none fixed inset-0 z-50 flash-active" />}

      {/* Floating Heart / Tap Feedback Layer */}
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        {floatingHearts.map((fh) => (
          <div
            key={fh.id}
            className="float-heart text-sm sm:text-base font-bold drop-shadow-lg whitespace-nowrap"
            style={{ left: `${fh.xPct}%`, top: `${fh.yPct}%`, color: fh.color }}
          >
            {fh.text}
          </div>
        ))}
      </div>

      {/* Dance TV Floating PiP Monitor (when active, positioned neatly above vertical rail) */}
      {danceTvOpen && (
        <div className="fixed top-28 left-3 z-25 w-28 rounded-2xl overflow-hidden border border-amber-300/60 bg-black shadow-2xl">
          {!pipVideoFailed ? (
            <video
              src={DANCE_VIDEO_URL}
              autoPlay
              loop
              muted={pipMuted}
              playsInline
              onError={() => setPipVideoFailed(true)}
              onLoadedData={() => setPipVideoFailed(false)}
              className="w-full aspect-[9/16] object-cover bg-black"
            />
          ) : (
            <div className="relative">
              <DanceMonitorFallbackCanvas />
              <div className="absolute inset-x-1 bottom-1 flex gap-1">
                <button
                  type="button"
                  onClick={() => setPipVideoFailed(false)}
                  className="flex-1 py-1 rounded bg-black/75 text-[9px] font-bold text-amber-200 border border-amber-300/40"
                >
                  重試
                </button>
                <a
                  href={DANCE_VIDEO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-1 rounded bg-black/75 text-[9px] font-bold text-rose-200 border border-rose-300/40 text-center"
                >
                  原片
                </a>
              </div>
            </div>
          )}
          <div className="flex border-t border-white/10 bg-slate-950/95">
            {!pipVideoFailed && (
              <button
                type="button"
                onClick={() => setPipMuted((m) => !m)}
                className="px-2 py-1.5 text-[10px] font-bold text-slate-300 hover:text-white border-r border-white/10"
                title={pipMuted ? '開啟影片原聲' : '靜音'}
              >
                {pipMuted ? '🔇' : '🔊'}
              </button>
            )}
            <button
              type="button"
              onClick={() => toggleDanceTv(false)}
              className="flex-1 py-1.5 text-[10px] font-bold text-amber-200 hover:text-white"
            >
              關閉實況
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOP PORTRAIT MOBILE LOVE & DEEPSPACE HUD BAR (SLIM SINGLE ROW)
      ===================================================================== */}
      {!isUiHidden && (
        <header className="fixed top-0 inset-x-0 z-20 pt-safe px-2.5 pointer-events-none">
          <div className="w-full max-w-[460px] mx-auto flex items-center justify-between gap-2">
            {/* Compact Brand Crest + Inline Bond Level Progress */}
            <button
              type="button"
              onClick={() => {
                setIsFirstEntryCapture(false);
                setShowProtagonistCapture(true);
              }}
              title="玩家檔案設定"
              className="deepspace-panel pointer-events-auto relative overflow-hidden flex items-center gap-2 rounded-2xl pl-2 pr-3 py-1.5 min-w-0 flex-1 text-left active:scale-[0.99] transition"
            >
              <img
                src={GAME_ICON_URL}
                alt={GAME_TITLE}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-xl object-cover border border-rose-300/50 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-white tracking-tight whitespace-nowrap">
                    {GAME_TITLE}
                  </span>
                  <span className="text-[10px] text-slate-300 truncate">{playerName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular">
                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400/50 shrink-0" />
                  <span className="text-amber-200 font-semibold whitespace-nowrap">
                    Lv.{bondLevel}
                  </span>
                  <span className="text-slate-300">{affection}/100</span>
                  <span className="text-rose-200/80 truncate">· {MOOD_LABELS[mood]}</span>
                </div>
              </div>
              {/* Slim bottom bond bar */}
              <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-white/10">
                <div
                  className={`h-full transition-all duration-300 ${
                    isHorrorMode
                      ? 'bg-red-500'
                      : 'bg-gradient-to-r from-rose-400 via-pink-300 to-amber-300'
                  }`}
                  style={{ width: `${affection}%` }}
                />
              </div>
            </button>

            {/* Minimal Right Controls (2-3 buttons max) */}
            <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
              <button
                type="button"
                onClick={cycleCameraPreset}
                title="切換運鏡視角"
                className="deepspace-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center"
              >
                <Camera className="w-4 h-4 text-rose-200" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const next = !muted;
                  setMuted(next);
                  soundEngine.setMuted(next);
                }}
                title={muted ? '開啟音效' : '靜音'}
                className="deepspace-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-200" />
                )}
              </button>

              {(isPlaying || isStudioMode || isIntimateMode) && (
                <button
                  type="button"
                  onClick={returnToLobby}
                  title="返回深川主頁"
                  className="deepspace-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center"
                >
                  <Home className="w-4 h-4 text-rose-300" />
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-16 inset-x-4 z-40 flex justify-center pointer-events-none">
          <div className="deepspace-panel rounded-2xl px-4 py-2 text-xs font-semibold text-amber-100 border-amber-300/40 max-w-[360px] text-center">
            {toastMsg}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 1: PORTRAIT LOVE & DEEPSPACE LOBBY (CLEAN, UNOBSTRUCTED)
      ===================================================================== */}
      {!isPlaying && !isStudioMode && !isIntimateMode && !isUiHidden && (
        <div className="fixed inset-x-0 bottom-0 z-15 px-2.5 pb-safe pointer-events-none">
          <div className="w-full max-w-[460px] mx-auto flex flex-col gap-1.5">
            {/* Compact 5-Route Segmented Switcher (Single Row, All Visible) */}
            <div className="pointer-events-auto rounded-2xl bg-[#0b1021]/82 border border-white/12 p-1 grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'campus', label: '校園' },
                  { id: 'office', label: '職場' },
                  { id: 'fantasy', label: '奇幻' },
                  { id: 'yoyo', label: '幼幼' },
                  { id: 'meta', label: '覺醒' },
                ] as { id: RouteId; label: string }[]
              ).map((tab) => {
                const meta = ROUTE_META[tab.id];
                const isSelected = selectedRoute === tab.id;
                const locked = tab.id === 'meta' && unlockedEndings.length < 3;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectLobbyRoute(tab.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-0.5 transition whitespace-nowrap ${
                      isSelected
                        ? 'bg-rose-400/25 border border-rose-300/65 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white border border-transparent'
                    } ${locked ? 'opacity-65' : ''}`}
                  >
                    <span style={isSelected ? { color: meta.accentHex } : undefined}>
                      {tab.label}
                    </span>
                    {locked && <span className="text-[9px] text-amber-300">🔒</span>}
                  </button>
                );
              })}
            </div>

            {/* Unboxed Single-Line Route Subtitle */}
            <div className="text-center text-[11px] font-medium text-slate-200/90 truncate px-2">
              {currentRouteMeta.hero} · {currentRouteMeta.subtitle}
            </div>

            {/* Clean Single-Row Action Dock */}
            <div className="deepspace-panel pointer-events-auto w-full rounded-3xl p-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => startRoute(selectedRoute)}
                className="deepspace-btn-primary flex-1 min-h-[46px] px-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>開始邂逅 · {currentRouteMeta.title}</span>
              </button>

              <button
                type="button"
                onClick={enterIntimateMode}
                className="deepspace-btn-ghost min-w-[48px] min-h-[46px] px-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold whitespace-nowrap shrink-0"
              >
                <Heart className="w-4 h-4 text-rose-300" />
                <span>親密</span>
              </button>

              <button
                type="button"
                onClick={enterStudioMode}
                className="deepspace-btn-ghost min-w-[48px] min-h-[46px] px-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-4 h-4 text-indigo-300" />
                <span>寫真</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowGiftDrawer(false);
                  setShowPhotoAdjustDrawer(false);
                  setShowLobbyMenuSheet((v) => !v);
                }}
                className={`min-w-[48px] min-h-[46px] px-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold whitespace-nowrap shrink-0 border transition ${
                  showLobbyMenuSheet
                    ? 'bg-rose-400/25 border-rose-300/70 text-white'
                    : 'deepspace-btn-ghost'
                }`}
              >
                <LayoutGrid className="w-4 h-4 text-amber-200" />
                <span>選單</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: PORTRAIT STORY DIALOGUE HUD
      ===================================================================== */}
      {isPlaying && !isUiHidden && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-safe pointer-events-none">
          <div className="w-full max-w-[460px] mx-auto flex flex-col gap-2">
            {/* Choice Buttons (thumb-friendly stack with anti-misclick reveal) */}
            {activeChoices && !isTyping && (
              <div
                className={`w-full space-y-2 mb-0.5 transition-opacity duration-300 ${
                  choicesLocked ? 'pointer-events-none opacity-75' : 'pointer-events-auto opacity-100'
                }`}
              >
                {activeChoices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={choicesLocked}
                    onClick={() => handleSelectChoice(ch)}
                    className="deepspace-panel w-full min-h-[48px] text-left px-4 py-3 rounded-2xl text-xs font-semibold text-white hover:border-rose-300/70 active:scale-[0.99] transition flex items-center justify-between gap-3"
                  >
                    <span className="leading-snug">{ch.text}</span>
                    <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {/* Story Controls Ribbon */}
            <div className="pointer-events-auto w-full flex items-center justify-between gap-1.5">
              <div className="deepspace-panel-soft rounded-xl px-2.5 py-1.5 text-[11px] text-rose-200 truncate max-w-[140px]">
                <span className="font-bold text-white">{chapterLabel}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAutoPlay((v) => !v)}
                  className={`min-h-[36px] px-2.5 rounded-xl text-[11px] font-bold border whitespace-nowrap ${
                    autoPlay
                      ? 'bg-rose-400/25 border-rose-300 text-rose-100'
                      : 'deepspace-btn-ghost text-slate-200'
                  }`}
                >
                  <FastForward className="w-3 h-3 inline mr-1" />
                  自動
                </button>
                <button
                  type="button"
                  onClick={() => setShowLog(true)}
                  className="deepspace-btn-ghost min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold whitespace-nowrap"
                >
                  <BookOpen className="w-3 h-3 inline mr-1" />
                  紀錄
                </button>
                <button
                  type="button"
                  onClick={() => setShowGiftDrawer((v) => !v)}
                  className="deepspace-btn-ghost min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold whitespace-nowrap"
                >
                  <Gift className="w-3 h-3 inline mr-1 text-amber-300" />
                  送禮
                </button>
                <button
                  type="button"
                  onClick={() => setIsUiHidden(true)}
                  className="deepspace-btn-ghost min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold whitespace-nowrap"
                >
                  <EyeOff className="w-3 h-3 inline mr-1" />
                  賞臉
                </button>
              </div>
            </div>

            {/* Dialogue Card */}
            <div
              role="button"
              tabIndex={0}
              onClick={handleDialogueAdvance}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleDialogueAdvance();
              }}
              className={`deepspace-panel pointer-events-auto w-full rounded-3xl p-4 cursor-pointer transition ${
                isHorrorMode ? 'border-red-500/75' : 'border-rose-300/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-sm font-bold truncate ${
                      isHorrorMode ? 'text-red-400' : 'text-rose-300'
                    }`}
                  >
                    {speaker}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate">· {locationLabel}</span>
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-400 whitespace-nowrap shrink-0">
                  {isTyping
                    ? '輸入中…'
                    : activeChoices
                      ? choicesLocked
                        ? '選項準備中…'
                        : '請選擇對話'
                      : '點擊繼續 ▾'}
                </span>
              </div>
              <p className="text-sm text-slate-100 leading-relaxed min-h-[4.1rem]">
                {displayedText}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pure View Restore Button */}
      {isUiHidden && (
        <button
          type="button"
          onClick={() => setIsUiHidden(false)}
          className="fixed bottom-5 right-4 pb-safe z-30 deepspace-btn-ghost min-h-[44px] px-4 rounded-2xl text-xs font-semibold flex items-center gap-1.5"
        >
          <Eye className="w-4 h-4" />
          <span>顯示介面</span>
        </button>
      )}

      {/* =====================================================================
          MODE 3: PORTRAIT INTIMATE INTERACTION BOTTOM SHEET
      ===================================================================== */}
      {isIntimateMode && !isUiHidden && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-2 pb-safe pointer-events-none">
          <div className="deepspace-panel pointer-events-auto w-full max-w-[460px] mx-auto rounded-t-3xl rounded-b-2xl p-4 space-y-2.5">
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-rose-300 truncate">
                親密星河空間 · {speaker}
              </div>
              <button
                type="button"
                onClick={handleGeneratePolaroid}
                className="deepspace-btn-primary min-h-[36px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>拍親密合照</span>
              </button>
            </div>
            <p className="text-xs text-slate-100 leading-relaxed bg-white/5 rounded-2xl px-3 py-2">
              {displayedText || fullText}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {INTIMATE_ACTIONS.map((act) => (
                <button
                  key={act.key}
                  type="button"
                  onClick={() => handleIntimateAction(act.key)}
                  className="deepspace-btn-ghost min-h-[48px] rounded-2xl px-3 py-2 text-left hover:border-rose-300/60"
                >
                  <div className="text-xs font-bold text-white">{act.label}</div>
                  <div className="text-[10px] text-slate-300 truncate">{act.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 4: PORTRAIT PHOTOBOOTH STUDIO BOTTOM SHEET
      ===================================================================== */}
      {isStudioMode && !isUiHidden && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-2 pb-safe pointer-events-none">
          <div className="deepspace-panel pointer-events-auto w-full max-w-[460px] mx-auto rounded-t-3xl rounded-b-2xl p-4 space-y-3 max-h-[46dvh] overflow-y-auto no-scrollbar">
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">3D 寫真攝影棚</h3>
                <p className="text-[10px] text-slate-300 truncate">單指旋轉、雙指縮放後拍攝拍立得</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {arEnabled && (
                  <button
                    type="button"
                    onClick={() => setArMirrored((m) => !m)}
                    className="deepspace-btn-ghost min-h-[38px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                    <span>翻轉</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPhotoAdjustDrawer((v) => !v)}
                  className="deepspace-btn-ghost min-h-[38px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <Sliders className="w-3.5 h-3.5 text-sky-300" />
                  <span>臉部</span>
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePolaroid}
                  className="deepspace-btn-primary min-h-[38px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>拍立得</span>
                </button>
              </div>
            </div>

            {/* Accessories */}
            <div>
              <div className="text-[11px] font-bold text-rose-200 mb-1.5">穿戴 3D 配件（可複選）</div>
              <div className="flex flex-wrap gap-1.5">
                {STUDIO_ACCESSORIES.map((acc) => {
                  const active = studioAccessories[acc.key];
                  return (
                    <button
                      key={acc.key}
                      type="button"
                      onClick={() => {
                        soundEngine.playSfx('click');
                        setStudioAccessories((prev) => ({ ...prev, [acc.key]: !prev[acc.key] }));
                      }}
                      className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold border transition whitespace-nowrap ${
                        active
                          ? 'bg-rose-400/30 border-rose-300 text-white'
                          : 'bg-white/6 border-white/12 text-slate-300 hover:text-white'
                      }`}
                    >
                      {acc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Poses */}
            <div>
              <div className="text-[11px] font-bold text-amber-200 mb-1.5">動作姿勢</div>
              <div className="flex flex-wrap gap-1.5">
                {STUDIO_POSES.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playSfx('pet');
                      setAction(p.key);
                    }}
                    className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold border transition whitespace-nowrap ${
                      action === p.key
                        ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Backgrounds */}
            <div>
              <div className="text-[11px] font-bold text-indigo-200 mb-1.5">燈光場景背景</div>
              <div className="flex flex-wrap gap-1.5">
                {STUDIO_BACKGROUNDS.map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playSfx('switch');
                      setBgKey(b.key);
                    }}
                    className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold border transition whitespace-nowrap ${
                      bgKey === b.key
                        ? 'bg-indigo-400/25 border-indigo-300 text-indigo-100'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FLOATING PORTRAIT GIFT BOTTOM SHEET
      ===================================================================== */}
      {showGiftDrawer && (
        <div className="fixed inset-x-0 bottom-0 z-35 px-2 pb-safe pointer-events-none">
          <div className="deepspace-panel pointer-events-auto w-full max-w-[460px] mx-auto rounded-t-3xl rounded-b-2xl p-4 space-y-3">
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-200 flex items-center gap-1.5">
                <Gift className="w-4 h-4" />
                贈送 3D 互動禮物給川勝
              </span>
              <button
                type="button"
                onClick={() => setShowGiftDrawer(false)}
                className="min-h-[36px] px-2.5 rounded-lg bg-white/8 text-slate-200 hover:text-white"
              >
                收起
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {GIFT_ITEMS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => handleGiveGift(g.key)}
                  className="deepspace-btn-ghost min-h-[52px] rounded-2xl p-2.5 text-left hover:border-amber-300/60"
                >
                  <div className="text-xs font-bold text-white">{g.name}</div>
                  <div
                    className={`text-[10px] font-mono-tabular mt-0.5 ${
                      g.delta < 0 ? 'text-red-300' : 'text-emerald-300'
                    }`}
                  >
                    {g.effectLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FLOATING PORTRAIT KAWAKATSU 3D FACE ALIGNMENT SHEET
      ===================================================================== */}
      {showPhotoAdjustDrawer && (
        <div className="fixed inset-x-0 bottom-0 z-35 px-2 pb-safe pointer-events-none">
          <div className="deepspace-panel pointer-events-auto w-full max-w-[460px] mx-auto rounded-t-3xl rounded-b-2xl p-4 space-y-3 text-xs">
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-200">川勝 3D 臉部貼圖與微調</span>
              <button
                type="button"
                onClick={() => setShowPhotoAdjustDrawer(false)}
                className="min-h-[36px] px-2.5 rounded-lg bg-white/8 text-slate-200 hover:text-white"
              >
                關閉
              </button>
            </div>
            <input
              ref={kawakatsuFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    setKawakatsuFaceUrl(reader.result);
                    setUsePhotoFace(true);
                    showToast('已更新川勝的 3D 臉部照片！');
                  }
                };
                reader.readAsDataURL(file);
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUsePhotoFace((v) => !v)}
                className={`col-span-2 min-h-[44px] px-3 rounded-xl font-bold border whitespace-nowrap ${
                  usePhotoFace
                    ? 'bg-rose-400/25 border-rose-300 text-white'
                    : 'bg-white/6 border-white/15 text-slate-300'
                }`}
              >
                {usePhotoFace ? '目前：川勝照片 3D 臉部' : '目前：立體建模銀條眼鏡臉'}
              </button>
              <button
                type="button"
                onClick={() => kawakatsuFileInputRef.current?.click()}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl font-semibold whitespace-nowrap"
              >
                更換川勝照
              </button>
              {kawakatsuFaceUrl !== KAWAKATSU_FACE_URL ? (
                <button
                  type="button"
                  onClick={() => {
                    setKawakatsuFaceUrl(KAWAKATSU_FACE_URL);
                    setUsePhotoFace(true);
                  }}
                  className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl font-semibold whitespace-nowrap"
                >
                  恢復預設川勝
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowPhotoAdjustDrawer(false);
                    setIsFirstEntryCapture(false);
                    setShowProtagonistCapture(true);
                  }}
                  className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl font-semibold whitespace-nowrap"
                >
                  玩家檔案設定
                </button>
              )}
              {kawakatsuFaceUrl !== KAWAKATSU_FACE_URL && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPhotoAdjustDrawer(false);
                    setIsFirstEntryCapture(false);
                    setShowProtagonistCapture(true);
                  }}
                  className="col-span-2 deepspace-btn-ghost min-h-[44px] px-3 rounded-xl font-semibold whitespace-nowrap"
                >
                  玩家檔案設定
                </button>
              )}
            </div>
            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between gap-3">
                <span className="w-16 text-slate-300 font-mono-tabular">
                  縮放 {photoAdjust.scale.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={0.7}
                  max={2.0}
                  step={0.05}
                  value={photoAdjust.scale}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, scale: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-rose-400 h-6"
                />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span className="w-16 text-slate-300 font-mono-tabular">
                  水平 {photoAdjust.ox.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={-0.35}
                  max={0.35}
                  step={0.02}
                  value={photoAdjust.ox}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, ox: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-rose-400 h-6"
                />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span className="w-16 text-slate-300 font-mono-tabular">
                  垂直 {photoAdjust.oy.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={-0.35}
                  max={0.35}
                  step={0.02}
                  value={photoAdjust.oy}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, oy: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-rose-400 h-6"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          EXPANDABLE PORTRAIT MORE MENU BOTTOM SHEET
      ===================================================================== */}
      {showLobbyMenuSheet && (
        <div
          className="fixed inset-0 z-35 bg-[#040713]/65 flex items-end justify-center px-2 pb-safe"
          onClick={() => setShowLobbyMenuSheet(false)}
        >
          <div
            className="deepspace-panel w-full max-w-[460px] rounded-t-3xl rounded-b-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">更多互動與設定</span>
              <button
                type="button"
                onClick={() => setShowLobbyMenuSheet(false)}
                aria-label="關閉選單"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  soundEngine.init();
                  soundEngine.playSfx('love');
                  setCampusJogPreviewOnly(true);
                  setActiveMiniGame('campus_jog');
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Footprints className="w-4 h-4 text-rose-300 shrink-0" />
                <span>櫻花慢跑動畫</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  soundEngine.init();
                  soundEngine.playSfx('click');
                  setMarriageSuiteInitialTab(marriageRecord ? 'certificate' : 'sign');
                  setPendingOfficeEndOnMarriageClose(false);
                  setShowMarriageSuite(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <HeartHandshake className="w-4 h-4 text-amber-300 shrink-0" />
                <span>結婚證 · 婚紗喜帖</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setShowGiftDrawer(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-amber-300 shrink-0" />
                <span>贈送 3D 禮物</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setShowVoiceStudio(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Mic className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>語音錄音工坊</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setShowGallery(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>結局星圖 ({unlockedEndings.length}/{ENDING_CATALOG.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setShowFlowchart(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <GitBranch className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>劇情分支樹</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setShowPhotoAdjustDrawer(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Sliders className="w-4 h-4 text-sky-300 shrink-0" />
                <span>川勝 3D 臉部微調</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  setIsFirstEntryCapture(false);
                  setShowProtagonistCapture(true);
                }}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <UserCircle2 className="w-4 h-4 text-rose-200 shrink-0" />
                <span>玩家檔案設定</span>
              </button>

              <button
                type="button"
                onClick={() => exportSaveBackup()}
                className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <span>匯出存檔備份</span>
              </button>

              <label className="deepspace-btn-ghost min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer">
                <span>匯入存檔備份</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files && e.target.files[0];
                    if (f) importSaveBackup(f);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  toggleArCamera();
                }}
                className={`min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border whitespace-nowrap ${
                  arEnabled
                    ? 'bg-emerald-500/20 border-emerald-300/60 text-emerald-200'
                    : 'deepspace-btn-ghost'
                }`}
              >
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>AR 實景 ({arEnabled ? '開' : '關'})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  toggleDanceTv();
                }}
                className={`min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border whitespace-nowrap ${
                  danceTvOpen
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : 'deepspace-btn-ghost'
                }`}
              >
                <Tv className="w-4 h-4 text-amber-300 shrink-0" />
                <span>3D 熱舞螢幕</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLobbyMenuSheet(false);
                  triggerDizzyEasterEgg();
                }}
                className="col-span-2 deepspace-btn-ghost min-h-[44px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" />
                <span>觸發搖一搖暈眩彩蛋</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MINI-GAMES & INTERACTIVE ANIMATION STAGES
      ===================================================================== */}
      <Suspense fallback={null}>
        {activeMiniGame === 'campus_jog' && (
          <CampusJogCanvas
            protagonistPhoto={protagonistPhoto}
            playerName={playerName}
            isPreviewOnly={campusJogPreviewOnly}
            onClose={() => setActiveMiniGame(null)}
            onComplete={() => {
              setActiveMiniGame(null);
              if (!campusJogPreviewOnly) {
                setAffection((a) => Math.min(100, a + 10));
                spawnHeart(50, 42, '手牽手慢跑完成 +10 ♥', '#fb7185');
                advanceStory('ch2_1');
              }
            }}
          />
        )}

        {activeMiniGame === 'wipe_glasses' && (
          <WipeGlassesGame
            kawakatsuPhotoUrl={kawakatsuFaceUrl}
            onComplete={() => {
              setActiveMiniGame(null);
              setAffection((a) => Math.min(100, a + 10));
              spawnHeart(50, 42, '眼鏡亮晶晶 +10 ♥', '#fde047');
              advanceStory('ch3_1');
            }}
          />
        )}

        {activeMiniGame === 'magic_charge' && (
          <MagicChargeGame
            onComplete={() => {
              setActiveMiniGame(null);
              setAffection((a) => Math.min(100, a + 12));
              spawnHeart(50, 42, '純愛魔力共鳴 +12 ♥', '#c084fc');
              advanceStory('fan3_1');
            }}
          />
        )}

        {activeMiniGame === 'sing_dance' && (
          <DanceRhythmGame
            onMove={(m, act) => {
              setMood(m);
              setAction(act);
            }}
            onComplete={() => {
              setActiveMiniGame(null);
              setAffection((a) => Math.min(100, a + 14));
              spawnHeart(50, 42, '垃圾車體操達成 +14 ♥', '#facc15');
              advanceStory('yoyo3_1');
            }}
          />
        )}

        {activeMiniGame === 'flashlight' && (
          <FlashlightEscapeGame
            onTriggerQte={() => {
              setActiveMiniGame('qte');
            }}
          />
        )}

        {activeMiniGame === 'office_elevator_horror' && (
          <OfficeElevatorHorrorGame
            onTriggerQte={() => {
              setActiveMiniGame('qte');
            }}
          />
        )}

        {activeMiniGame === 'fantasy_seal_horror' && (
          <FantasySealHorrorGame
            onTriggerQte={() => {
              setActiveMiniGame('qte');
            }}
          />
        )}

        {activeMiniGame === 'yoyo_tv_horror' && (
          <YoyoSignalHorrorGame
            onTriggerQte={() => {
              setActiveMiniGame('qte');
            }}
          />
        )}

        {activeMiniGame === 'qte' && (
          <QteEscapeGame
            route={selectedRoute}
            onWin={() => {
              setActiveMiniGame(null);
              setHorrorShake(false);
              const r = selectedRoute === 'meta' ? 'campus' : selectedRoute;
              finishWithEnding(`${r}_horror_escape` as EndingId);
            }}
            onLose={() => {
              setActiveMiniGame(null);
              setHorrorShake(false);
              const r = selectedRoute === 'meta' ? 'campus' : selectedRoute;
              finishWithEnding(`${r}_horror_trapped` as EndingId);
            }}
          />
        )}

        {showFakeSystemModal && (
          <FakeSystemModal
            onStay={() => {
              setShowFakeSystemModal(false);
              if (fakeModalChoice) {
                const ch = fakeModalChoice;
                setFakeModalChoice(null);
                applyChoiceReply(ch);
              }
            }}
          />
        )}

        {/* =====================================================================
            MODALS: ENTRY PROTAGONIST CAMERA, MARRIAGE SUITE, ENDINGS, GALLERY
        ===================================================================== */}
        {showProtagonistCapture && (
          <ProtagonistCaptureModal
            isOpen={showProtagonistCapture}
            initialName={playerName}
            initialPhoto={isFirstEntryCapture ? null : protagonistPhoto}
            isFirstEntry={isFirstEntryCapture}
            onClose={() => setShowProtagonistCapture(false)}
            onComplete={(photoDataUrl, name) => {
              const finalPhoto = photoDataUrl ?? protagonistPhoto;
              setPlayerName(name);
              setProtagonistPhoto(finalPhoto);
              setShowProtagonistCapture(false);
              setIsFirstEntryCapture(false);
              try {
                localStorage.setItem(
                  STORAGE_PROTAGONIST,
                  JSON.stringify({ name, photo: finalPhoto })
                );
              } catch {
                // ignore storage limit if image is very large
              }
              showToast(`歡迎 ${name} 進入《戀與深川》！星河頻道已連線`);
            }}
          />
        )}

        {showMarriageSuite && (
          <MarriageSuiteModal
            isOpen={showMarriageSuite}
            initialTab={marriageSuiteInitialTab}
            protagonistPhoto={protagonistPhoto}
            playerName={playerName}
            marriageRecord={marriageRecord}
            capture3DSnapshot={capture3DSnapshot}
            onSigned={(rec) => {
              signedInSessionRef.current = true;
              setMarriageRecord(rec);
              setAffection((a) => Math.min(100, a + 20));
              try {
                localStorage.setItem(STORAGE_MARRIAGE, JSON.stringify(rec));
              } catch {
                // ignore
              }
              showToast('結婚證書已正式簽署蓋章！現在可選擇結婚證書、婚紗照或電子喜帖');
            }}
            onClose={() => {
              setShowMarriageSuite(false);
              if (pendingOfficeEndOnMarriageClose) {
                setPendingOfficeEndOnMarriageClose(false);
                const hasMarriage = signedInSessionRef.current || !!marriageRecord;
                signedInSessionRef.current = false;
                finishWithEnding(hasMarriage || affection >= 75 ? 'office_true' : 'office_sweet');
              }
            }}
          />
        )}

        {settledEnding && (
          <EndingModal
            ending={settledEnding}
            affection={affection}
            protagonistPhoto={protagonistPhoto}
            playerName={playerName}
            onEnterIntimate={enterIntimateMode}
            onOpenMarriageSuite={() => {
              setSettledEnding(null);
              setMarriageSuiteInitialTab(marriageRecord ? 'certificate' : 'sign');
              setPendingOfficeEndOnMarriageClose(false);
              setShowMarriageSuite(true);
            }}
            onPreviewCampusJog={() => {
              setSettledEnding(null);
              setCampusJogPreviewOnly(true);
              setActiveMiniGame('campus_jog');
            }}
            onGeneratePolaroid={handleGeneratePolaroid}
            onGenerateCertPoster={handleGenerateCertPoster}
            onOpenGallery={() => {
              setSettledEnding(null);
              setShowGallery(true);
            }}
            onReplay={() => {
              const r: RouteId =
                settledEnding && settledEnding.route !== 'horror' ? settledEnding.route : selectedRoute;
              startRoute(r);
            }}
            onReturnLobby={returnToLobby}
          />
        )}

        {showGallery && (
          <GalleryModal
            isOpen={showGallery}
            unlockedEndings={unlockedEndings}
            protagonistPhoto={protagonistPhoto}
            playerName={playerName}
            onClose={() => setShowGallery(false)}
          />
        )}

        {showFlowchart && (
          <FlowchartModal
            isOpen={showFlowchart}
            visitedNodes={visitedNodes}
            unlockedCount={unlockedEndings.length}
            petCount={petCount}
            playerName={playerName}
            onJumpNode={(r, nodeId) => startRoute(r, nodeId)}
            onClose={() => setShowFlowchart(false)}
          />
        )}

        {showVoiceStudio && (
          <VoiceStudioModal
            isOpen={showVoiceStudio}
            customVoices={customVoices}
            onSaveVoice={(slot, url) =>
              setCustomVoices((prev) => {
                const old = prev[slot];
                if (old && old.startsWith('blob:')) URL.revokeObjectURL(old);
                return { ...prev, [slot]: url };
              })
            }
            onClose={() => setShowVoiceStudio(false)}
          />
        )}

        {showLog && <LogModal isOpen={showLog} logs={logs} onClose={() => setShowLog(false)} />}

        {!!snapshotPreview.url && (
          <ImageDownloadModal
            isOpen={!!snapshotPreview.url}
            title={snapshotPreview.title}
            imageUrl={snapshotPreview.url}
            downloadName={snapshotPreview.filename}
            onClose={() => setSnapshotPreview({ title: '', url: null, filename: 'shenchuan.png' })}
          />
        )}
      </Suspense>
    </div>
  );
}
