/**
 * Clipboard helper with Bilibili WebView (iOS WKWebView & Android WebView) compatibility.
 * - Uses modern `navigator.clipboard.writeText` with a hardened textarea `execCommand('copy')` fallback.
 * - In mobile / Bilibili WebViews, attempts synchronous `execCommand('copy')` first while the user
 *   gesture activation is still active, then falls back to `navigator.clipboard.writeText`.
 */

function execCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  let ta: HTMLTextAreaElement | null = null;
  try {
    ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    // CRITICAL: explicitly override body { user-select: none } so mobile WebViews actually select the text!
    ta.style.cssText =
      'position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:0;outline:0;box-shadow:none;background:transparent;opacity:0.01;z-index:9999;font-size:16px;user-select:text;-webkit-user-select:text;';
    document.body.appendChild(ta);

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    if (isIOS) {
      ta.contentEditable = 'true';
      ta.readOnly = false;
      const range = document.createRange();
      range.selectNodeContents(ta);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      ta.setSelectionRange(0, text.length);
    } else {
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, text.length);
    }

    const selectedLen = Math.abs((ta.selectionEnd || 0) - (ta.selectionStart || 0));
    const ok = selectedLen > 0 && document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    if (ta && ta.parentNode) {
      try {
        ta.parentNode.removeChild(ta);
      } catch {
        // Ignore cleanup errors
      }
    }
    return false;
  }
}

function isMobileOrBiliWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /BiliApp|Bilibili|BiliComic|iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
}

async function tryAsyncClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (isMobileOrBiliWebView()) {
    // Try synchronous execCommand('copy') FIRST while user gesture is active (iOS WKWebView & Android WebView)
    if (execCommandCopy(text)) return true;
    return tryAsyncClipboard(text);
  }

  // Standard desktop / secure context: prefer Async Clipboard API, fall back to execCommand textarea
  if (await tryAsyncClipboard(text)) return true;
  return execCommandCopy(text);
}
