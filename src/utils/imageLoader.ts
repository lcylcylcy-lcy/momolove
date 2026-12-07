export function loadCanvasImage(
  src: string | null,
  corsOnly = false
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const tryLoad = (useCors: boolean) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      if (useCors && !src.startsWith('data:') && !src.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (useCors && !corsOnly) {
          tryLoad(false);
        } else {
          resolve(null);
        }
      };
      img.src = src;
    };
    tryLoad(true);
  });
}

export function safeCanvasToDataUrl(canvas: HTMLCanvasElement): string | null {
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
