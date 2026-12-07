import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Footprints,
  GitBranch,
  Heart,
  HeartHandshake,
  Home,
  Lock,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  ENDING_CATALOG,
  GAME_ICON_URL,
  getDynamicStoryRoutes,
  ROUTE_META,
} from '../data/storyData';
import { EndingId, EndingInfo, RouteId, VoiceSlot } from '../types/game';
import { EndingCanvasStage, EndingCanvasStageHandle } from './EndingCanvasStage';
import { soundEngine } from '../utils/soundEngine';

/* ============================================================================
   1. Full-Screen Ending Settlement Poster Modal
============================================================================ */
interface EndingModalProps {
  ending: EndingInfo | null;
  affection: number;
  protagonistPhoto: string | null;
  playerName: string;
  onEnterIntimate: () => void;
  onOpenMarriageSuite: () => void;
  onPreviewCampusJog: () => void;
  onGeneratePolaroid: () => void;
  onGenerateCertPoster: (isWanted: boolean) => void;
  onOpenGallery: () => void;
  onReplay: () => void;
  onReturnLobby: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  ending,
  affection,
  protagonistPhoto,
  playerName,
  onEnterIntimate,
  onOpenMarriageSuite,
  onPreviewCampusJog,
  onGeneratePolaroid,
  onGenerateCertPoster,
  onOpenGallery,
  onReplay,
  onReturnLobby,
}) => {
  const posterRef = useRef<EndingCanvasStageHandle | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setActionsOpen(false);
    setExportError(null);
  }, [ending?.id]);

  if (!ending) return null;
  const isHorrorEnding = ending.route === 'horror';
  const isOffice = ending.route === 'office';
  const isCampus = ending.route === 'campus';

  const handleSavePoster = () => {
    setExportError(null);
    const url = posterRef.current?.capturePosterDataUrl();
    if (!url) {
      setExportError('瀏覽器安全性限制暫時阻擋海報匯出，請直接截圖保存。');
      return;
    }
    soundEngine.playSfx('love');
    const a = document.createElement('a');
    a.href = url;
    a.download = `shenchuan-poster-${ending.id}-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050711] flex flex-col justify-between overflow-hidden">
      {/* Full-Screen Animated Poster Canvas Layer */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        onClick={() => {
          if (actionsOpen) setActionsOpen(false);
        }}
      >
        <EndingCanvasStage
          ref={posterRef}
          endingId={ending.id}
          playerPhoto={protagonistPhoto}
          playerName={playerName}
          fullScreen
        />
      </div>

      {/* Top Ultra-Slim Header */}
      <div className="relative z-10 pt-safe px-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="deepspace-panel pointer-events-auto flex items-center gap-2 rounded-2xl px-2.5 py-1.5 min-w-0">
          <img
            src={GAME_ICON_URL}
            alt="戀與深川"
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <span className="text-[11px] font-bold text-white truncate">{ending.title}</span>
          <span className="font-mono-tabular text-[11px] font-bold text-rose-300 shrink-0">
            {affection}/100
          </span>
        </div>

        <button
          type="button"
          onClick={handleSavePoster}
          className="deepspace-btn-primary pointer-events-auto min-h-[38px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>存海報</span>
        </button>
      </div>

      {exportError && (
        <div className="relative z-10 px-3 flex justify-center pointer-events-none">
          <div className="deepspace-panel rounded-2xl px-3.5 py-2 text-xs text-amber-100 border-amber-300/45 max-w-[360px] text-center">
            {exportError}
          </div>
        </div>
      )}

      {/* Bottom: Compact Dock by Default, Expandable Full Settlement Drawer */}
      <div className="relative z-10 px-2.5 pb-safe flex justify-center pointer-events-none">
        {!actionsOpen ? (
          <div
            className={`deepspace-panel pointer-events-auto w-full max-w-[460px] rounded-2xl px-3 py-2 flex items-center justify-between gap-2 ${
              isHorrorEnding ? 'border-red-500/75' : 'border-rose-300/35'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="font-display-serif text-xl font-bold leading-none shrink-0"
                style={{ color: ending.accentColor }}
              >
                {ending.rank}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-mono-tabular text-amber-200/90 truncate">
                  {ending.badge}
                </div>
                <div className="text-xs font-bold text-white truncate">{ending.title}</div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onReturnLobby}
                className="deepspace-btn-ghost min-h-[40px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Home className="w-3.5 h-3.5 text-amber-200" />
                <span>大廳</span>
              </button>
              <button
                type="button"
                onClick={() => setActionsOpen(true)}
                className="deepspace-btn-primary min-h-[40px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <span>選單</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`deepspace-panel pointer-events-auto w-full max-w-[460px] max-h-[55dvh] overflow-y-auto no-scrollbar rounded-t-3xl rounded-b-2xl p-4 text-slate-100 space-y-2.5 ${
              isHorrorEnding ? 'border-red-500/75' : 'border-rose-300/35'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white">{ending.title}</h2>
                  <span
                    className="font-display-serif text-xl font-bold leading-none shrink-0"
                    style={{ color: ending.accentColor }}
                  >
                    {ending.rank}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed mt-1">
                  {ending.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionsOpen(false)}
                aria-label="收合選單賞海報"
                className="deepspace-btn-ghost min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>收合</span>
              </button>
            </div>

            {(isOffice || isCampus) && (
              <div className="flex flex-col gap-2">
                {isOffice && (
                  <button
                    type="button"
                    onClick={onOpenMarriageSuite}
                    className="deepspace-btn-primary w-full min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <HeartHandshake className="w-4 h-4" />
                    <span>簽署結婚證 · 婚紗照 · 喜帖</span>
                  </button>
                )}
                {isCampus && (
                  <button
                    type="button"
                    onClick={onPreviewCampusJog}
                    className="deepspace-btn-primary w-full min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Footprints className="w-4 h-4" />
                    <span>重溫櫻花手牽手慢跑動畫</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {!isHorrorEnding && (
                <button
                  type="button"
                  onClick={onEnterIntimate}
                  className="deepspace-btn-primary min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>親密互動</span>
                </button>
              )}
              <button
                type="button"
                onClick={onGeneratePolaroid}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-rose-300" />
                <span>生成拍立得</span>
              </button>
              <button
                type="button"
                onClick={() => onGenerateCertPoster(ending.id.endsWith('horror_trapped'))}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {ending.id.endsWith('horror_trapped') ? '下載尋人啟事' : '戀愛紀念證書'}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenGallery}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5 text-indigo-300" />
                <span>結局星圖</span>
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-300" />
                <span>重玩此路線</span>
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>返回大廳</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. 12-Ending Gallery Modal (replay & download any unlocked Ending Poster!)
============================================================================ */
interface GalleryModalProps {
  isOpen: boolean;
  unlockedEndings: EndingId[];
  protagonistPhoto: string | null;
  playerName: string;
  onClose: () => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  isOpen,
  unlockedEndings,
  protagonistPhoto,
  playerName,
  onClose,
}) => {
  const [previewEndingId, setPreviewEndingId] = useState<EndingId | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const galleryPosterRef = useRef<EndingCanvasStageHandle | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPreviewEndingId(unlockedEndings[0] || null);
      setExportError(null);
    }
  }, [isOpen, unlockedEndings]);

  if (!isOpen) return null;

  const previewInfo = ENDING_CATALOG.find((e) => e.id === previewEndingId) || null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] max-h-[88dvh] flex flex-col rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2 sm:hidden" />
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="min-w-0">
            <p className="text-[11px] text-rose-300">深川記憶星圖 · 結局海報庫</p>
            <h2 className="text-base font-bold text-white truncate">
              全 {ENDING_CATALOG.length} 種結局圖鑑（{unlockedEndings.length}/{ENDING_CATALOG.length}）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉結局圖鑑"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pt-3">
          {previewInfo ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-bold text-amber-200">
                  正在重播：{previewInfo.title}（{previewInfo.badge}）
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setExportError(null);
                    const url = galleryPosterRef.current?.capturePosterDataUrl();
                    if (!url) {
                      setExportError('瀏覽器安全性限制暫時阻擋海報匯出，請直接截圖保存。');
                      return;
                    }
                    soundEngine.playSfx('love');
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `shenchuan-poster-${previewInfo.id}.png`;
                    a.click();
                  }}
                  className="deepspace-btn-ghost px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>儲存海報</span>
                </button>
              </div>
              {exportError && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-300/45 px-3 py-1.5 text-[11px] text-amber-100">
                  {exportError}
                </div>
              )}
              <EndingCanvasStage
                ref={galleryPosterRef}
                endingId={previewInfo.id}
                playerPhoto={protagonistPhoto}
                playerName={playerName}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center text-xs text-slate-300">
              尚未解鎖任何結局海報。完成任一條路線即可解鎖玩家與川勝的專屬滿版結局海報！
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ENDING_CATALOG.map((item) => {
              const unlocked = unlockedEndings.includes(item.id);
              const active = previewEndingId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) {
                      soundEngine.playSfx('click');
                      setPreviewEndingId(item.id);
                    }
                  }}
                  className={`text-left rounded-2xl p-3.5 border transition ${
                    unlocked
                      ? active
                        ? 'bg-rose-500/20 border-rose-300/60'
                        : 'bg-white/6 border-white/15 hover:bg-white/12'
                      : 'bg-white/3 border-white/8 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono-tabular text-amber-200">{item.badge}</span>
                    {unlocked ? (
                      <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                        <Play className="w-3 h-3" />
                        重播海報
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        未解鎖
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-white">
                    {unlocked ? item.title : '？？？ · 待探索結局'}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                    {unlocked ? item.desc : `解鎖提示：${item.hint}`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. Story Flowchart Modal
============================================================================ */
interface FlowchartModalProps {
  isOpen: boolean;
  visitedNodes: string[];
  unlockedCount: number;
  petCount: number;
  playerName: string;
  onJumpNode: (route: RouteId, nodeId: string) => void;
  onClose: () => void;
}

export const FlowchartModal: React.FC<FlowchartModalProps> = ({
  isOpen,
  visitedNodes,
  unlockedCount,
  petCount,
  playerName,
  onJumpNode,
  onClose,
}) => {
  if (!isOpen) return null;

  const routes = getDynamicStoryRoutes(unlockedCount, petCount, playerName);
  const routeOrder: RouteId[] = ['campus', 'office', 'fantasy', 'yoyo', 'meta'];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] max-h-[86dvh] flex flex-col rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2 sm:hidden" />
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <GitBranch className="w-5 h-5 text-indigo-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-indigo-300">時空分歧節點跳轉</p>
              <h2 className="text-base font-bold text-white truncate">故事分支樹狀圖</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉故事分支圖"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pt-3">
          {routeOrder.map((rId) => {
            const meta = ROUTE_META[rId];
            const nodes = routes[rId] || [];
            const isMetaLocked = rId === 'meta' && unlockedCount < 3;
            return (
              <div key={rId} className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{meta.title} · {meta.hero}</h3>
                  {isMetaLocked && (
                    <span className="text-[11px] text-amber-300">集滿 3 結局解鎖</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {nodes.map((nd) => {
                    const visited = visitedNodes.includes(nd.id);
                    const clickable = visited && !isMetaLocked;
                    return (
                      <button
                        key={nd.id}
                        type="button"
                        disabled={!clickable}
                        onClick={() => {
                          if (clickable) {
                            soundEngine.playSfx('click');
                            onJumpNode(rId, nd.id);
                            onClose();
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                          clickable
                            ? 'bg-indigo-500/20 border-indigo-300/50 text-indigo-100 hover:bg-indigo-500/35'
                            : 'bg-white/4 border-white/10 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {visited ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> : <Lock className="w-3 h-3" />}
                        <span>{nd.chapter}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Friend Voice Studio Modal
============================================================================ */
interface VoiceStudioModalProps {
  isOpen: boolean;
  customVoices: Partial<Record<VoiceSlot, string>>;
  onSaveVoice: (slot: VoiceSlot, audioUrl: string) => void;
  onClose: () => void;
}

const VOICE_SLOTS: { slot: VoiceSlot; title: string; hint: string }[] = [
  { slot: 'greeting', title: '川勝登場甜言配音', hint: '在劇情開場或點擊互動時自動播放' },
  { slot: 'shy', title: '川勝害羞心跳配音', hint: '在臉紅、擦眼鏡或親密模式時觸發' },
  { slot: 'horror', title: '川勝黑化低語配音', hint: '在黑化警訊或異常模式時觸發' },
];

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  isOpen,
  customVoices,
  onSaveVoice,
  onClose,
}) => {
  const [recordingSlot, setRecordingSlot] = useState<VoiceSlot | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const startRecording = async (slot: VoiceSlot) => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('目前環境不支援麥克風錄音。');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      setRecordingSlot(slot);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        onSaveVoice(slot, url);
        stream.getTracks().forEach((t) => t.stop());
        setRecordingSlot(null);
        soundEngine.playSfx('love');
      };

      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 3200);
    } catch {
      setErrorMsg('請先允許麥克風權限才能錄製專屬語音。');
      setRecordingSlot(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100 space-y-3.5">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-rose-300" />
            <div>
              <p className="text-[11px] text-rose-300">川勝 3D 角色語音自訂</p>
              <h2 className="text-base font-bold text-white">深川語音錄製工坊</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉語音工坊"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-red-500/20 border border-red-400/50 px-3 py-2 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {VOICE_SLOTS.map(({ slot, title, hint }) => {
            const url = customVoices[slot];
            const isRec = recordingSlot === slot;
            return (
              <div key={slot} className="rounded-2xl bg-white/6 border border-white/12 p-3 space-y-2">
                <div>
                  <div className="text-sm font-bold text-white">{title}</div>
                  <div className="text-[11px] text-slate-300">{hint}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={recordingSlot !== null}
                    onClick={() => startRecording(slot)}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      isRec
                        ? 'bg-red-500 text-white'
                        : 'bg-rose-400/25 hover:bg-rose-400/40 text-rose-100 border border-rose-300/40'
                    }`}
                  >
                    {isRec ? <Square className="w-3 h-3" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isRec ? '錄音中 (3秒)…' : '錄製 3 秒'}</span>
                  </button>
                  {url && (
                    <button
                      type="button"
                      onClick={() => {
                        const audio = new Audio(url);
                        audio.play().catch(() => {});
                      }}
                      className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-amber-200 flex items-center gap-1 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>試聽</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. Dialogue Log Modal
============================================================================ */
export interface LogEntry {
  speaker: string;
  text: string;
}

export const LogModal: React.FC<{
  isOpen: boolean;
  logs: LogEntry[];
  onClose: () => void;
}> = ({ isOpen, logs, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] max-h-[82dvh] flex flex-col rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2 sm:hidden" />
        <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-rose-300" />
            <h2 className="text-base font-bold text-white">深川對話回顧紀錄</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉對話紀錄"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pt-3">
          {logs.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">尚未產生劇情對話紀錄。</p>
          ) : (
            logs.map((entry, idx) => (
              <div key={idx} className="rounded-2xl bg-white/6 border border-white/10 p-3">
                <div className="text-xs font-bold text-rose-300 mb-1">{entry.speaker}</div>
                <p className="text-xs text-slate-100 leading-relaxed">{entry.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. Snapshot / Polaroid / Certificate Preview Modal
============================================================================ */
export const ImageDownloadModal: React.FC<{
  isOpen: boolean;
  title: string;
  imageUrl: string | null;
  downloadName: string;
  onClose: () => void;
}> = ({ isOpen, title, imageUrl, downloadName, onClose }) => {
  if (!isOpen || !imageUrl) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel w-full max-w-[460px] rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100 space-y-3">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white truncate">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉預覽"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="rounded-2xl bg-[#070a17] border border-white/15 p-2 flex items-center justify-center">
          <img src={imageUrl} alt={title} className="max-h-[54dvh] w-auto rounded-xl object-contain" />
        </div>
        <div className="flex gap-2">
          <a
            href={imageUrl}
            download={downloadName}
            onClick={() => soundEngine.playSfx('love')}
            className="deepspace-btn-primary flex-1 min-h-[48px] px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>儲存至手機相簿 (PNG)</span>
          </a>
        </div>
      </div>
    </div>
  );
};
