/**
 * Unified poster save service supporting the full Bilibili Toy App save/share chain:
 * 1. Bilibili App Toy SDK `saveMediaToAlbum` -> fallback `saveImageToAlbum`
 * 2. Bilibili App Toy SDK `sharePicture` (dataUrl -> retry rawBase64)
 * 3. Mobile Web Share API (`navigator.share` with PNG File)
 * 4. Bilibili Mobile WebView fullscreen save overlay (`openPosterSave`)
 * 5. Desktop / standard mobile Blob `<a download>` + iframe/failure `openPosterSave` fallback
 */

interface HostPosterMediaAPI {
  saveMediaToAlbum?: (params: {
    type: string;
    mimeType: string;
    fileName: string;
    base64Data: string;
    hintMsg?: string;
    metadata?: { width: number; height: number };
  }) => Promise<unknown>;
  saveImageToAlbum?: (params: { base64Data: string; hintMsg?: string }) => Promise<unknown>;
  sharePicture?: (params: { base64Data: string }) => Promise<unknown>;
}

interface EncodedPosterPayload {
  dataUrl: string;
  rawBase64: string;
  mimeType: string;
  ext: string;
  width: number;
  height: number;
}

export interface SavePosterImageOptions {
  dataUrl: string;
  filename: string;
  shareTitle?: string;
  openPosterSave: (payload: { src: string; tip?: string }) => void;
  showToast: (msg: string, ms?: number) => void;
}

let posterSaveInFlight = false;

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = String(dataUrl || '').split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bin = atob(parts[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

export function sanitizeBiliFileName(rawName: string, ext = 'jpg'): string {
  const safeExt = String(ext || 'jpg').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
  const stripped = String(rawName || 'deepwhale_poster').replace(/\.[^.]+$/, '');
  const cleaned = stripped.replace(/[^A-Za-z0-9_\-\u4e00-\u9fa5]+/g, '_').replace(/^_+|_+$/g, '');
  const maxStem = Math.max(8, 64 - safeExt.length - 1);
  const stem = (cleaned || 'deepwhale_poster').slice(0, maxStem);
  return `${stem}.${safeExt}`;
}

export async function encodePosterForBiliHost(
  dataUrl: string,
  maxChars = 1850000,
): Promise<EncodedPosterPayload> {
  const fallback: EncodedPosterPayload = {
    dataUrl,
    rawBase64: dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl,
    mimeType: /^data:([^;,]+)/i.exec(dataUrl)?.[1]?.toLowerCase() || 'image/png',
    ext: 'png',
    width: 0,
    height: 0,
  };
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const natW = img.naturalWidth || img.width || 1200;
    const natH = img.naturalHeight || img.height || 2016;
    const attempts = [
      { scale: 1, quality: 0.92 },
      { scale: 1, quality: 0.85 },
      { scale: 1, quality: 0.78 },
      { scale: 0.82, quality: 0.84 },
      { scale: 0.68, quality: 0.8 },
    ];
    let best: EncodedPosterPayload | null = null;
    for (const { scale, quality } of attempts) {
      const w = Math.max(320, Math.round(natW * scale));
      const h = Math.max(320, Math.round(natH * scale));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#080D1A';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const out = cv.toDataURL('image/jpeg', quality);
      best = {
        dataUrl: out,
        rawBase64: out.slice(out.indexOf(',') + 1),
        mimeType: 'image/jpeg',
        ext: 'jpg',
        width: w,
        height: h,
      };
      if (out.length <= maxChars) return best;
    }
    return best || fallback;
  } catch {
    return fallback;
  }
}

export async function savePosterImage({
  dataUrl,
  filename,
  shareTitle = '梁圣驭鲸：大肥鱼狂轰大模型',
  openPosterSave,
  showToast,
}: SavePosterImageOptions): Promise<void> {
  if (!dataUrl || posterSaveInFlight) return;
  posterSaveInFlight = true;
  try {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isMobile = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony/i.test(ua);
    const isBiliAppUA = /BiliApp/i.test(ua);
    const isBiliMobile =
      document.documentElement.classList.contains('is-bili-mobile') ||
      (isMobile && /BiliApp|Bilibili|BiliComic|mobi_app\/|;\s*wv\)/i.test(ua));
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    const isPreviewPage = /^\/toy\/preview(?:\/|$)/i.test(location.pathname || '');
    const rawHost =
      (typeof window !== 'undefined' &&
        (window.toy || window.biliToy || window.studio?.sdk?.toy)) ||
      null;
    const host = rawHost as unknown as HostPosterMediaAPI | null;

    // 1. Official Bilibili App Toy SDK: direct album write on published Toy + native sharePicture panel
    if (host && (isBiliAppUA || isBiliMobile)) {
      const encoded = await encodePosterForBiliHost(dataUrl, 1850000);
      const safeFileName = sanitizeBiliFileName(filename, encoded.ext);
      let previewRejected = isPreviewPage;
      const hintMsg = '用于保存高清战报海报到手机相册';

      // 1a. Published Toy: direct one-tap save to system gallery via saveMediaToAlbum -> fallback saveImageToAlbum
      if (
        !isPreviewPage &&
        (typeof host.saveMediaToAlbum === 'function' ||
          typeof host.saveImageToAlbum === 'function')
      ) {
        const hasSaveMedia = typeof host.saveMediaToAlbum === 'function';
        try {
          if (hasSaveMedia && host.saveMediaToAlbum) {
            await host.saveMediaToAlbum({
              type: 'image',
              mimeType: encoded.mimeType,
              fileName: safeFileName,
              base64Data: encoded.dataUrl,
              hintMsg,
              metadata:
                encoded.width && encoded.height
                  ? { width: encoded.width, height: encoded.height }
                  : undefined,
            });
          } else if (typeof host.saveImageToAlbum === 'function') {
            await host.saveImageToAlbum({
              base64Data: encoded.dataUrl,
              hintMsg,
            });
          }
          showToast('高清海报已保存到手机相册！', 2600);
          return;
        } catch (err) {
          const e = err as { saveReason?: string; type?: string; message?: string } | null;
          const reason = String(e?.saveReason || '');
          const errType = String(e?.type || '');
          const errMsg = String(e?.message || err || '');
          if (reason === 'user_cancelled') return;
          if (reason === 'permission_denied' || errType === 'user_denied') {
            showToast('请在手机系统设置中允许哔哩哔哩访问相册后重试', 3000);
            return;
          }
          if (/preview/i.test(errMsg)) {
            previewRejected = true;
          } else if (
            hasSaveMedia &&
            typeof host.saveImageToAlbum === 'function' &&
            errType !== 'unsupported'
          ) {
            try {
              await host.saveImageToAlbum({
                base64Data: encoded.dataUrl,
                hintMsg,
              });
              showToast('高清海报已保存到手机相册！', 2600);
              return;
            } catch (err2) {
              const e2 = err2 as { saveReason?: string; type?: string; message?: string } | null;
              if (/preview/i.test(String(e2?.message || err2 || ''))) previewRejected = true;
              if (e2?.saveReason === 'user_cancelled') return;
              if (e2?.saveReason === 'permission_denied' || e2?.type === 'user_denied') {
                showToast('请在手机系统设置中允许哔哩哔哩访问相册后重试', 3000);
                return;
              }
            }
          }
        }
      }

      // 1b. Preview pages or older clients: native Bilibili Picture Share/Save panel (dataUrl -> retry rawBase64)
      if (typeof host.sharePicture === 'function') {
        let sharedOk = false;
        let shareCanceled = false;
        try {
          await host.sharePicture({ base64Data: encoded.dataUrl });
          sharedOk = true;
        } catch (spErr) {
          const se = spErr as { type?: string; message?: string } | null;
          const spType = String(se?.type || '');
          const spMsg = String(se?.message || spErr || '');
          if (spType === 'user_denied' || /cancel/i.test(spMsg)) {
            shareCanceled = true;
          } else if (spType !== 'unsupported' && encoded.rawBase64) {
            try {
              await host.sharePicture({ base64Data: encoded.rawBase64 });
              sharedOk = true;
            } catch (spErr2) {
              const se2 = spErr2 as { type?: string; message?: string } | null;
              if (se2?.type === 'user_denied' || /cancel/i.test(String(se2?.message || ''))) {
                shareCanceled = true;
              }
            }
          }
        }
        if (sharedOk) {
          showToast(
            previewRejected
              ? '已拉起 B 站存图/分享面板（正式发布后点此可直接存入相册）'
              : '已拉起 B 站存图与分享面板！',
            2800,
          );
          return;
        }
        if (shareCanceled) return;
      }
    }

    const blob = dataUrlToBlob(dataUrl);

    // 2. Mobile Web Share API with PNG File
    if (isMobile && blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: shareTitle });
          return;
        }
      } catch (err) {
        if ((err as { name?: string } | null)?.name === 'AbortError') return;
      }
    }

    // 3. Bilibili Mobile App / In-App WebView final fallback
    if (isBiliMobile) {
      openPosterSave({
        src: dataUrl,
        tip: isPreviewPage
          ? '预览页受平台安全策略限制禁止直写相册，建议截屏保存（提交发布后即可一键直存相册）'
          : 'B 站 App 内请长按上方高清海报保存相册，或直接截屏分享',
      });
      showToast('已放大为高清原图，可直接截屏或长按保存', 2600);
      return;
    }

    // 4. Desktop & regular mobile browsers: Blob URL + DOM-mounted <a download>
    let triggered = false;
    let objUrl = '';
    try {
      objUrl = blob ? URL.createObjectURL(blob) : dataUrl;
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      triggered = true;
      if (blob && objUrl) {
        setTimeout(() => {
          try {
            URL.revokeObjectURL(objUrl);
          } catch {
            // ignore
          }
        }, 15000);
      }
    } catch {
      if (blob && objUrl) {
        try {
          URL.revokeObjectURL(objUrl);
        } catch {
          // ignore
        }
      }
    }

    if (inIframe) {
      openPosterSave({
        src: dataUrl,
        tip: isMobile
          ? '已尝试下载；若未自动保存，长按上方高清海报即可保存相册'
          : '已尝试下载；若站内页拦截下载，右键上方高清图片选「图片另存为」即可',
      });
    } else if (triggered) {
      showToast('已开始下载高清 PNG 海报！', 2000);
    } else {
      openPosterSave({
        src: dataUrl,
        tip: isMobile
          ? '请长按上方高清海报保存相册'
          : '请右键上方高清海报选「图片另存为」',
      });
    }
  } finally {
    posterSaveInFlight = false;
  }
}
