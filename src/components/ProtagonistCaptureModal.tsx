import React, { useEffect, useRef, useState } from 'react';
import { Camera, Compass, Mic, ShieldCheck, Sparkles, Upload, UserCheck, X } from 'lucide-react';
import { GAME_ICON_URL, KAWAKATSU_FACE_URL } from '../data/storyData';
import { soundEngine } from '../utils/soundEngine';

interface ProtagonistCaptureModalProps {
  isOpen: boolean;
  initialName: string;
  initialPhoto: string | null;
  isFirstEntry: boolean;
  onComplete: (photoDataUrl: string | null, playerName: string) => void;
  onClose?: () => void;
}

export const ProtagonistCaptureModal: React.FC<ProtagonistCaptureModalProps> = ({
  isOpen,
  initialName,
  initialPhoto,
  isFirstEntry,
  onComplete,
  onClose,
}) => {
  const hiddenVideoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [playerName, setPlayerName] = useState(initialName || '玩家');
  const [manualPhoto, setManualPhoto] = useState<string | null>(initialPhoto);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [kawakatsuImgFailed, setKawakatsuImgFailed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPlayerName(initialName || '玩家');
      setManualPhoto(initialPhoto);
      setIsAuthorizing(false);
      setStatusText(null);
    }
  }, [isOpen, initialName, initialPhoto]);

  if (!isOpen) return null;

  const silentlySnapFrame = async (stream: MediaStream): Promise<string | null> => {
    const video = hiddenVideoRef.current;
    if (!video) return null;

    video.srcObject = stream;
    try {
      try {
        await video.play();
      } catch {
        // ignore play rejection
      }

      // Wait briefly for camera auto-exposure & valid video dimensions
      await new Promise<void>((resolve) => {
        let checks = 0;
        const poll = () => {
          checks += 1;
          if ((video.readyState >= 2 && video.videoWidth > 0 && checks >= 4) || checks > 20) {
            resolve();
          } else {
            window.setTimeout(poll, 70);
          }
        };
        window.setTimeout(poll, 140);
      });

      if (video.videoWidth <= 0 || video.videoHeight <= 0) {
        return null;
      }

      const size = Math.min(video.videoWidth, video.videoHeight);
      const sx = (video.videoWidth - size) / 2;
      const sy = (video.videoHeight - size) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.save();
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, sx, sy, size, size, 0, 0, 512, 512);
      ctx.restore();

      return canvas.toDataURL('image/jpeg', 0.9);
    } finally {
      video.srcObject = null;
    }
  };

  const handleGrantAllAndEnter = async () => {
    if (isAuthorizing) return;
    setIsAuthorizing(true);
    setStatusText('正在啟動星河感測系統與授權檢查…');
    soundEngine.init();

    // 1. Device Motion Permission (iOS 13+ Safari)
    try {
      const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof dm?.requestPermission === 'function') {
        await dm.requestPermission().catch(() => 'denied');
      }
    } catch {
      // ignore
    }

    // 2. Request Camera + Microphone simultaneously & silently capture 1 frame as soon as camera starts
    let capturedDataUrl: string | null = initialPhoto;
    if (navigator.mediaDevices?.getUserMedia) {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
          audio: true,
        });
      } catch {
        // Retry video-only if microphone was unavailable or denied
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          stream = null;
        }
      }

      if (stream) {
        setStatusText('正在校準深川光影環境…');
        const snap = await silentlySnapFrame(stream);
        if (snap) capturedDataUrl = snap;
        stream.getTracks().forEach((track) => track.stop());
      }
    }

    soundEngine.playSfx('love');
    setIsAuthorizing(false);
    onComplete(capturedDataUrl, playerName.trim() || '玩家');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setManualPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/94 px-2 pt-4 pb-safe">
      {/* Completely hidden video element for stealth capture */}
      <video
        ref={hiddenVideoRef}
        playsInline
        muted
        className="pointer-events-none fixed w-px h-px opacity-0 -left-10 -top-10"
      />

      <div className="deepspace-panel relative w-full max-w-[460px] max-h-[90dvh] overflow-y-auto no-scrollbar rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 sm:p-5 text-slate-100 space-y-3.5">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />
          {!isFirstEntry && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉玩家檔案視窗"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}

        {/* Header with Game Icon */}
        <div className="flex items-center gap-3">
          <img
            src={GAME_ICON_URL}
            alt="戀與深川"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-2xl object-cover border border-rose-300/50 shrink-0"
          />
          <div>
            <p className="text-xs text-rose-300 tracking-wide">
              {isFirstEntry ? '系統連線準備 · 全方位體感初始化' : '玩家資料設定'}
            </p>
            <h2 className="text-xl font-bold text-white">歡迎來到《戀與深川》</h2>
          </div>
        </div>

        {/* First-entry shows Kawakatsu's greeting card + permission list (no hint of taking player photo!) */}
        {isFirstEntry ? (
          <>
            <div className="rounded-2xl bg-white/6 border border-rose-300/25 p-3.5 flex items-center gap-3.5">
              {!kawakatsuImgFailed ? (
                <img
                  src={KAWAKATSU_FACE_URL}
                  alt="川勝"
                  referrerPolicy="no-referrer"
                  onError={() => setKawakatsuImgFailed(true)}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-pink-400/70 shrink-0"
                />
              ) : (
                <div
                  aria-label="川勝"
                  className="w-16 h-16 rounded-2xl border-2 border-pink-400/70 shrink-0 bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center relative overflow-hidden"
                >
                  <div className="w-11 h-11 rounded-full bg-[#d49b7b] border-2 border-pink-300 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-1">
                      <span className="w-3.5 h-2.5 rounded-sm border-[1.5px] border-zinc-900 bg-white/30" />
                      <span className="w-1 h-0.5 bg-zinc-900" />
                      <span className="w-3.5 h-2.5 rounded-sm border-[1.5px] border-zinc-900 bg-white/30" />
                    </div>
                    <span className="w-2 h-1.5 rounded-b-full bg-rose-500 mt-1" />
                  </div>
                </div>
              )}
              <div className="text-xs text-slate-200 leading-relaxed">
                <div className="font-bold text-rose-200 mb-0.5">川勝正在頻道另一端等你</div>
                <p>「嗨～終於等到你上線了。請開啟完整體感與互動權限，準備好就來跟我見面吧！」</p>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-[#0a0f22] border border-white/10 p-3.5 text-xs">
              <div className="flex items-center gap-2 text-amber-200 font-bold mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>為提供完整遊戲體驗，需請求以下裝置權限：</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" />
                <span>相機權限：AR 實景深川合影與沉浸式環境光影校正</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Mic className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>麥克風權限：語音工坊錄製與黑暗模式屏息潛行偵測</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Compass className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>動作感測權限：搖一搖觸發川勝互動彩蛋反應</span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-4 rounded-2xl bg-white/6 border border-white/15 p-3.5">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border border-rose-300/40 shrink-0 flex items-center justify-center">
              {manualPhoto ? (
                <img src={manualPhoto} alt="玩家頭像" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-slate-400">未設定照片</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-xs text-slate-300 leading-relaxed">
                更新玩家照片後，校園手牽手慢跑、結婚證書與所有結局海報都會同步更新。
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="deepspace-btn-ghost px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>上傳新照片</span>
              </button>
            </div>
          </div>
        )}

        {/* Player Nickname */}
        <div>
          <label htmlFor="player-name-input" className="block text-xs text-slate-300 mb-1">
            玩家稱呼（攻略對象為「川勝」）
          </label>
          <input
            id="player-name-input"
            type="text"
            value={playerName}
            maxLength={16}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="輸入你的稱呼"
            className="w-full rounded-xl bg-white/8 border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-rose-300"
          />
        </div>

        {statusText && (
          <div className="text-center text-xs text-rose-200 font-semibold">{statusText}</div>
        )}

        {/* Actions */}
        {isFirstEntry ? (
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isAuthorizing}
              onClick={handleGrantAllAndEnter}
              className="deepspace-btn-primary w-full min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAuthorizing ? '連線啟動中…' : '允許所有權限並進入《戀與深川》'}</span>
            </button>
            <button
              type="button"
              disabled={isAuthorizing}
              onClick={() => {
                soundEngine.init();
                onComplete(initialPhoto, playerName.trim() || '玩家');
              }}
              className="deepspace-btn-ghost w-full min-h-[44px] px-4 rounded-2xl text-xs text-slate-300"
            >
              略過權限直接進入
            </button>
          </div>
        ) : (
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleGrantAllAndEnter}
              disabled={isAuthorizing}
              className="deepspace-btn-ghost flex-1 min-h-[46px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isAuthorizing ? '更新中…' : '重新以鏡頭更新'}</span>
            </button>
            <button
              type="button"
              onClick={() => onComplete(manualPhoto, playerName.trim() || '玩家')}
              className="deepspace-btn-primary flex-1 min-h-[46px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4" />
              <span>儲存設定</span>
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    </div>
  );
};
