import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Eraser,
  FileCheck2,
  HeartHandshake,
  Image as ImageIcon,
  Mail,
  PenTool,
  X,
} from 'lucide-react';
import { KAWAKATSU_FACE_URL } from '../data/storyData';
import { MarriageRecord } from '../types/game';
import { loadCanvasImage, safeCanvasToDataUrl } from '../utils/imageLoader';
import { soundEngine } from '../utils/soundEngine';

type SuiteTab = 'sign' | 'certificate' | 'wedding_photo' | 'invitation';
type SuiteView = SuiteTab | 'choose';

interface MarriageSuiteModalProps {
  isOpen: boolean;
  initialTab?: SuiteTab;
  protagonistPhoto: string | null;
  playerName: string;
  marriageRecord: MarriageRecord | null;
  capture3DSnapshot: () => HTMLCanvasElement | null;
  onSigned: (record: MarriageRecord) => void;
  onClose: () => void;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return loadCanvasImage(src, false);
}

function drawPortraitInCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | HTMLCanvasElement | null,
  fallbackColor: string,
  label: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = fallbackColor;
  ctx.fill();
  ctx.clip();

  if (img) {
    const w = img instanceof HTMLCanvasElement ? img.width : img.naturalWidth || img.width;
    const h = img instanceof HTMLCanvasElement ? img.height : img.naturalHeight || img.height;
    const scale = Math.max((radius * 2) / Math.max(1, w), (radius * 2) / Math.max(1, h));
    const dw = w * scale;
    const dh = h * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } else {
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 10);
  }
  ctx.restore();
}

export const MarriageSuiteModal: React.FC<MarriageSuiteModalProps> = ({
  isOpen,
  initialTab = 'sign',
  protagonistPhoto,
  playerName,
  marriageRecord,
  capture3DSnapshot,
  onSigned,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SuiteView>(initialTab);
  const brideName = marriageRecord?.playerName || playerName || '玩家';
  const partnerName = marriageRecord?.partnerName || '川勝總裁';
  const dateStr = marriageRecord?.dateStr || new Date().toISOString().slice(0, 10);
  const vowText =
    marriageRecord?.vowText || '以深川星河為證，從今往後無論晴雨，皆與川勝攜手共度餘生。';

  const signCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasSigned, setHasSigned] = useState(!!marriageRecord?.signatureDataUrl);
  const isDrawingRef = useRef(false);

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [renderingPreview, setRenderingPreview] = useState(false);
  const [previewTainted, setPreviewTainted] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastRenderedCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const wasOpenRef = useRef(false);
  const capture3DSnapshotRef = useRef(capture3DSnapshot);
  capture3DSnapshotRef.current = capture3DSnapshot;

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setActiveTab(initialTab === 'sign' ? 'sign' : marriageRecord ? 'choose' : initialTab);
      if (marriageRecord?.signatureDataUrl) {
        setHasSigned(true);
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialTab, marriageRecord]);

  // Initialize signature pad
  useEffect(() => {
    if (!isOpen || activeTab !== 'sign') return;
    const canvas = signCanvasRef.current;
    if (!canvas) return;
    canvas.width = 560;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (marriageRecord?.signatureDataUrl) {
      loadImg(marriageRecord.signatureDataUrl).then((img) => {
        if (img && signCanvasRef.current) {
          const c = signCanvasRef.current.getContext('2d');
          c?.drawImage(img, 0, 0, 560, 200);
        }
      });
    }
  }, [isOpen, activeTab, marriageRecord]);

  const getSignPoint = (clientX: number, clientY: number) => {
    const canvas = signCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handleSignStart = (clientX: number, clientY: number) => {
    const canvas = signCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    setHasSigned(true);
    const p = getSignPoint(clientX, clientY);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const handleSignMove = (clientX: number, clientY: number) => {
    if (!isDrawingRef.current) return;
    const ctx = signCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getSignPoint(clientX, clientY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const handleSignEnd = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = signCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const confirmSignature = () => {
    const canvas = signCanvasRef.current;
    if (!canvas || !hasSigned) return;
    const sigUrl = canvas.toDataURL('image/png');
    const record: MarriageRecord = {
      playerName: brideName.trim() || '玩家',
      partnerName: partnerName.trim() || '川勝總裁',
      dateStr,
      vowText: vowText.trim() || '以星辰為證，永恆相伴。',
      signatureDataUrl: sigUrl,
    };
    soundEngine.playSfx('fanfare');
    onSigned(record);
    setActiveTab('choose');
  };

  // Generate high-res preview whenever tab changes
  useEffect(() => {
    if (!isOpen || activeTab === 'sign' || activeTab === 'choose') return;
    let cancelled = false;

    const renderAsset = async () => {
      setRenderingPreview(true);
      const out = document.createElement('canvas');
      const W = 900;
      const H = activeTab === 'invitation' ? 1260 : 1200;
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');
      if (!ctx) {
        if (!cancelled) setRenderingPreview(false);
        return;
      }

      const heroCanvas = capture3DSnapshotRef.current();
      const kawakatsuImg = await loadImg(KAWAKATSU_FACE_URL);
      if (cancelled) return;
      const groomSource = heroCanvas || kawakatsuImg;
      const playerImg = protagonistPhoto ? await loadImg(protagonistPhoto) : null;
      if (cancelled) return;
      const sigImg = marriageRecord?.signatureDataUrl
        ? await loadImg(marriageRecord.signatureDataUrl)
        : null;
      if (cancelled) return;

      const pName = marriageRecord?.playerName || brideName || '玩家';
      const gName = marriageRecord?.partnerName || partnerName || '川勝總裁';
      const mDate = marriageRecord?.dateStr || dateStr;
      const mVow = marriageRecord?.vowText || vowText;

      if (activeTab === 'certificate') {
        // Luxury Cream & Crimson-Gold Marriage Certificate
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#fdfbf7');
        bg.addColorStop(0.5, '#f9f1e7');
        bg.addColorStop(1, '#f4e4d4');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Ornate double gold/crimson border
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 14;
        ctx.strokeRect(28, 28, W - 56, H - 56);
        ctx.strokeStyle = '#d4a359';
        ctx.lineWidth = 4;
        ctx.strokeRect(48, 48, W - 96, H - 96);

        ctx.fillStyle = '#9f1239';
        ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SHENCHUAN GROUP · OFFICIAL MARRIAGE CERTIFICATE', W / 2, 110);

        ctx.font = '900 54px "Cormorant Garamond", "Noto Sans TC", serif';
        ctx.fillStyle = '#4c0519';
        ctx.fillText('結 婚 證 書', W / 2, 178);

        ctx.fillStyle = '#d4a359';
        ctx.fillRect(W / 2 - 140, 202, 280, 3);

        // Couple circular portraits
        drawPortraitInCircle(ctx, 290, 385, 130, playerImg, '#fce7f3', pName);
        drawPortraitInCircle(ctx, 610, 385, 130, groomSource, '#fdf2f8', gName);

        ctx.strokeStyle = '#d4a359';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(290, 385, 134, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(610, 385, 134, 0, Math.PI * 2);
        ctx.stroke();

        // Interlocking wedding rings emblem
        ctx.strokeStyle = '#d4a359';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(440, 385, 22, 0, Math.PI * 2);
        ctx.arc(462, 385, 22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#4c0519';
        ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
        ctx.fillText(pName, 290, 565);
        ctx.fillText(gName, 610, 565);

        ctx.fillStyle = '#78350f';
        ctx.font = '600 22px "Noto Sans TC", sans-serif';
        ctx.fillText(`締約日期：${mDate}   ·   登記編號：SC-${mDate.replace(/-/g, '')}-01`, W / 2, 642);

        // Vow box
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.strokeStyle = '#e2c28b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(105, 685, 690, 150, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#881337';
        ctx.font = 'bold 22px "Noto Sans TC", sans-serif';
        ctx.fillText('婚姻誓詞', W / 2, 725);
        ctx.fillStyle = '#334155';
        ctx.font = '600 22px "Noto Sans TC", sans-serif';
        ctx.fillText(mVow.slice(0, 34), W / 2, 775);
        if (mVow.length > 34) {
          ctx.fillText(mVow.slice(34, 68), W / 2, 810);
        }

        // Signature section
        ctx.textAlign = 'left';
        ctx.fillStyle = '#4c0519';
        ctx.font = 'bold 22px "Noto Sans TC", sans-serif';
        ctx.fillText('伴侶親筆簽署：', 120, 930);
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(120, 1055);
        ctx.lineTo(440, 1055);
        ctx.stroke();

        if (sigImg) {
          ctx.drawImage(sigImg, 130, 945, 290, 104);
        }

        // Official Red Wax Seal
        ctx.save();
        ctx.translate(680, 985);
        ctx.rotate(-0.14);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.12)';
        ctx.beginPath();
        ctx.arc(0, 0, 86, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.font = '900 24px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('戀與深川', 0, -10);
        ctx.fillText('結婚生效印', 0, 24);
        ctx.restore();
      } else if (activeTab === 'wedding_photo') {
        // Dream Wedding Photo Portrait (Starry Cathedral)
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#312e81');
        grad.addColorStop(1, '#4c1d95');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Bokeh & light rays
        for (let i = 0; i < 42; i++) {
          ctx.fillStyle = 'rgba(253, 230, 138, 0.16)';
          ctx.beginPath();
          ctx.arc(
            ((i * 197) % W),
            ((i * 131) % (H - 220)),
            10 + (i % 5) * 11,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        // Cathedral arch frame
        ctx.strokeStyle = '#e2c28b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(90, 950);
        ctx.lineTo(90, 420);
        ctx.arc(W / 2, 420, 360, Math.PI, 0);
        ctx.lineTo(W - 90, 950);
        ctx.stroke();

        // Tuxedo & Bridal Gown stylized silhouettes behind portraits
        // Left: Bride / Protagonist
        ctx.fillStyle = '#fff5f7';
        ctx.beginPath();
        ctx.moveTo(295, 580);
        ctx.quadraticCurveTo(190, 740, 150, 945);
        ctx.lineTo(440, 945);
        ctx.quadraticCurveTo(400, 740, 295, 580);
        ctx.fill();
        // Bridal veil glow
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(295, 420, 165, Math.PI * 0.9, Math.PI * 2.1);
        ctx.fill();

        // Right: Groom / Shenchuan
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(605, 570);
        ctx.lineTo(475, 945);
        ctx.lineTo(735, 945);
        ctx.closePath();
        ctx.fill();
        // White shirt V & bow tie
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(575, 575);
        ctx.lineTo(635, 575);
        ctx.lineTo(605, 690);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(605, 595, 11, 0, Math.PI * 2);
        ctx.fill();

        // Portraits
        drawPortraitInCircle(ctx, 295, 435, 132, playerImg, '#fce7f3', pName);
        drawPortraitInCircle(ctx, 605, 435, 132, groomSource, '#fdf2f8', gName);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(295, 435, 135, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(605, 435, 135, 0, Math.PI * 2);
        ctx.stroke();

        // Bouquet in center
        ctx.fillStyle = '#fb7185';
        [
          [450, 705],
          [428, 725],
          [472, 725],
          [450, 742],
        ].forEach(([bx, by]) => {
          ctx.beginPath();
          ctx.arc(bx, by, 20, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(450, 722, 12, 0, Math.PI * 2);
        ctx.fill();

        // Bottom caption plate
        ctx.fillStyle = 'rgba(11, 16, 33, 0.86)';
        ctx.beginPath();
        ctx.roundRect(70, 945, W - 140, 200, 24);
        ctx.fill();
        ctx.strokeStyle = '#e2c28b';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f9e5b4';
        ctx.font = '700 38px "Cormorant Garamond", "Noto Sans TC", serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${pName}  ♥  ${gName}`, W / 2, 1012);
        ctx.fillStyle = '#fbcfe8';
        ctx.font = '500 20px "Noto Sans TC", sans-serif';
        ctx.fillText(`戀與深川 · 婚紗紀念寫真 · ${mDate}`, W / 2, 1056);

        if (sigImg) {
          ctx.save();
          ctx.filter = 'brightness(2.5)';
          ctx.drawImage(sigImg, W / 2 - 110, 1068, 220, 68);
          ctx.restore();
        }
      } else if (activeTab === 'invitation') {
        // Luxury Wedding Invitation Card
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#130b1c');
        bg.addColorStop(0.5, '#25102d');
        bg.addColorStop(1, '#140c1f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Gold foil frame
        ctx.strokeStyle = '#e2c28b';
        ctx.lineWidth = 8;
        ctx.strokeRect(36, 36, W - 72, H - 72);
        ctx.strokeStyle = 'rgba(244, 166, 184, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(54, 54, W - 108, H - 108);

        ctx.fillStyle = '#e2c28b';
        ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WEDDING INVITATION · 婚 禮 喜 帖', W / 2, 122);

        ctx.fillStyle = '#fff1f2';
        ctx.font = '900 56px "Cormorant Garamond", "Noto Sans TC", serif';
        ctx.fillText('誠 摯 邀 請', W / 2, 198);

        ctx.fillStyle = '#f4a6b8';
        ctx.font = '600 22px "Noto Sans TC", sans-serif';
        ctx.fillText('謹訂於星辰璀璨之日，舉辦《戀與深川》婚禮盛典', W / 2, 248);

        // Dual Portraits
        drawPortraitInCircle(ctx, 315, 445, 118, playerImg, '#fce7f3', pName);
        drawPortraitInCircle(ctx, 585, 445, 118, groomSource, '#fdf2f8', gName);
        ctx.strokeStyle = '#e2c28b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(315, 445, 122, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(585, 445, 122, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 42px "Cormorant Garamond", "Noto Sans TC", serif';
        ctx.fillText(`${pName}  &  ${gName}`, W / 2, 645);

        // Event Details Card
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.strokeStyle = 'rgba(226, 194, 139, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(105, 695, 690, 290, 24);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f9e5b4';
        ctx.font = 'bold 26px "Noto Sans TC", sans-serif';
        ctx.fillText(`典禮日期：${mDate}  18:30 入席`, W / 2, 765);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 24px "Noto Sans TC", sans-serif';
        ctx.fillText('典禮地點：深川集團 88F · 星辰空中花園教堂', W / 2, 825);
        ctx.fillStyle = '#fbcfe8';
        ctx.font = '500 21px "Noto Sans TC", sans-serif';
        ctx.fillText(`新人誓約：「${mVow.slice(0, 26)}」`, W / 2, 890);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 18px "Noto Sans TC", sans-serif';
        ctx.fillText('Dress Code：粉金星夜正裝 · 敬請光臨見證幸福', W / 2, 945);

        if (sigImg) {
          ctx.fillStyle = '#e2c28b';
          ctx.font = '600 18px "Noto Sans TC", sans-serif';
          ctx.fillText('新人親筆署名確認', W / 2, 1045);
          ctx.save();
          ctx.filter = 'brightness(2.5)';
          ctx.drawImage(sigImg, W / 2 - 125, 1058, 250, 82);
          ctx.restore();
        }
      }

      if (!cancelled) {
        lastRenderedCanvasRef.current = out;
        const dataUrl = safeCanvasToDataUrl(out);
        if (dataUrl) {
          setPreviewDataUrl(dataUrl);
          setPreviewTainted(false);
        } else {
          setPreviewDataUrl('');
          setPreviewTainted(true);
        }
        setRenderingPreview(false);
      }
    };

    renderAsset();
    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, protagonistPhoto, marriageRecord, brideName, partnerName, dateStr, vowText]);

  useEffect(() => {
    if (!previewTainted || renderingPreview) return;
    const target = previewCanvasRef.current;
    const source = lastRenderedCanvasRef.current;
    if (!target || !source) return;
    target.width = source.width;
    target.height = source.height;
    const tctx = target.getContext('2d');
    if (tctx) {
      tctx.clearRect(0, 0, target.width, target.height);
      tctx.drawImage(source, 0, 0);
    }
  }, [previewTainted, renderingPreview, activeTab]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!previewDataUrl) return;
    const names: Record<SuiteView, string> = {
      sign: 'signature',
      choose: 'marriage',
      certificate: 'marriage-certificate',
      wedding_photo: 'wedding-photo',
      invitation: 'wedding-invitation',
    };
    const a = document.createElement('a');
    a.href = previewDataUrl;
    a.download = `shenchuan-${names[activeTab]}-${Date.now()}.png`;
    a.click();
    soundEngine.playSfx('love');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060812]/90 px-2 pt-4 pb-safe">
      <div className="deepspace-panel relative w-full max-w-[460px] max-h-[90dvh] flex flex-col rounded-t-3xl rounded-b-2xl sm:rounded-3xl p-4 text-slate-100">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2 sm:hidden" />
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="min-w-0">
            <p className="text-[11px] text-amber-200/90">
              {activeTab === 'sign'
                ? 'STEP 1 · 婚約親筆簽署'
                : activeTab === 'choose'
                  ? 'STEP 2 · 婚禮紀念領取大廳'
                  : '婚禮典藏圖檔預覽'}
            </p>
            <h2 className="text-base font-bold text-white truncate">
              {activeTab === 'sign'
                ? '簽署《戀與深川》結婚證'
                : activeTab === 'choose'
                  ? '選擇領取：結婚證 · 婚紗照 · 喜帖'
                  : activeTab === 'certificate'
                    ? '正式結婚證書'
                    : activeTab === 'wedding_photo'
                      ? '星辰教堂夢幻婚紗照'
                      : '88F 婚禮精裝電子喜帖'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉結婚工坊"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3.5 pt-3">
          {activeTab === 'sign' ? (
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                  <span>在下方直接手寫簽名</span>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/8 text-rose-300 hover:text-rose-200 flex items-center gap-1 shrink-0"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>重簽</span>
                  </button>
                </div>
                <div className="relative rounded-2xl bg-[#fdfbf7] border-2 border-amber-300/70 overflow-hidden">
                  {!hasSigned && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-rose-900/35 font-semibold">
                      請在此處手寫簽名
                    </div>
                  )}
                  <canvas
                    ref={signCanvasRef}
                    onMouseDown={(e) => handleSignStart(e.clientX, e.clientY)}
                    onMouseMove={(e) => handleSignMove(e.clientX, e.clientY)}
                    onMouseUp={handleSignEnd}
                    onMouseLeave={handleSignEnd}
                    onTouchStart={(e) => {
                      if (e.touches[0]) handleSignStart(e.touches[0].clientX, e.touches[0].clientY);
                    }}
                    onTouchMove={(e) => {
                      if (e.touches[0]) handleSignMove(e.touches[0].clientX, e.touches[0].clientY);
                    }}
                    onTouchEnd={handleSignEnd}
                    className="w-full h-52 block cursor-crosshair touch-none"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={confirmSignature}
                disabled={!hasSigned}
                className="deepspace-btn-primary w-full min-h-[50px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-45"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>繼續</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : activeTab === 'choose' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                簽署完成！請選擇要查看並儲存的婚禮紀念項目：
              </p>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  setActiveTab('certificate');
                }}
                className="deepspace-panel-soft w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left border border-amber-300/35 hover:border-amber-300/80 active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-5 h-5 text-amber-200" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">正式結婚證書</div>
                    <div className="text-[11px] text-amber-200/85 truncate">
                      親筆簽署生效印鑑 · {brideName} ♥ {partnerName}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-200 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  setActiveTab('wedding_photo');
                }}
                className="deepspace-panel-soft w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left border border-rose-300/35 hover:border-rose-300/80 active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-rose-400/20 border border-rose-300/40 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5 text-rose-200" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">夢幻婚紗照</div>
                    <div className="text-[11px] text-rose-200/85 truncate">
                      星辰教堂白紗西裝雙人合成寫真
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-200 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  setActiveTab('invitation');
                }}
                className="deepspace-panel-soft w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left border border-indigo-300/35 hover:border-indigo-300/80 active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-400/20 border border-indigo-300/40 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-indigo-200" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">精裝電子喜帖</div>
                    <div className="text-[11px] text-indigo-200/85 truncate">
                      深川集團 88F 空中教堂婚禮請帖
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-200 shrink-0" />
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('sign')}
                  className="deepspace-btn-ghost min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>重新簽名</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="deepspace-btn-primary min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap"
                >
                  完成並繼續
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#070a17] border border-white/15 p-2.5 flex items-center justify-center min-h-[280px]">
                {renderingPreview ? (
                  <p className="text-xs text-slate-300">正在合成高解析度紀念圖檔…</p>
                ) : previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt="婚禮紀念圖預覽"
                    className="max-h-[50dvh] w-auto rounded-xl shadow-2xl object-contain"
                  />
                ) : previewTainted ? (
                  <canvas
                    ref={previewCanvasRef}
                    className="max-h-[50dvh] w-auto rounded-xl shadow-2xl object-contain"
                  />
                ) : null}
              </div>

              {previewTainted && !renderingPreview && (
                <p className="text-[11px] text-amber-200/90 text-center">
                  因外部照片跨網域限制無法直接下載 PNG，可直接長按或手機截圖保存預覽圖。
                </p>
              )}

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!previewDataUrl}
                  className="deepspace-btn-primary w-full min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-45"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {activeTab === 'certificate'
                      ? '儲存正式結婚證書 (PNG)'
                      : activeTab === 'wedding_photo'
                        ? '儲存夢幻婚紗照 (PNG)'
                        : '儲存精裝電子喜帖 (PNG)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('choose')}
                  className="deepspace-btn-ghost w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回選擇結婚證 · 婚紗照 · 喜帖</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
