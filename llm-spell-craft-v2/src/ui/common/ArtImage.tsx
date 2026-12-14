import React, { useEffect, useRef, useState } from 'react';
import { getArtUrl, getFallbackUrl, IMG_CACHE, TRANSPARENT_PIXEL } from '@/services/art/ArtManager';

export interface ArtImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  slot: string;
  fallbackText?: string;
}

function isSlotCached(slot: string): boolean {
  const cached = slot ? IMG_CACHE[slot] : undefined;
  return Boolean(cached && cached.complete && cached.naturalWidth > 0);
}

const MANAGED_IMG_CLASSES = new Set(['img-lazy', 'img-retrying', 'img-ready', 'is-loaded']);

function stripManagedClasses(className: string): string {
  return className
    .split(/\s+/)
    .filter((token) => token && !MANAGED_IMG_CLASSES.has(token))
    .join(' ');
}

export const ArtImage: React.FC<ArtImageProps> = ({ slot, className = '', alt = '', onError, onLoad, ...rest }) => {
  const [src, setSrc] = useState<string>(() => (slot ? getArtUrl(slot) : TRANSPARENT_PIXEL));
  const [loaded, setLoaded] = useState<boolean>(() => isSlotCached(slot));
  const [retrying, setRetrying] = useState<boolean>(false);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baseSrcRef = useRef<string>(slot ? getArtUrl(slot) : TRANSPARENT_PIXEL);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    retryCountRef.current = 0;
    setRetrying(false);
    const next = slot ? getArtUrl(slot) : TRANSPARENT_PIXEL;
    baseSrcRef.current = next;
    setSrc(next);

    const imgEl = imgRef.current;
    const alreadyReady =
      isSlotCached(slot) ||
      Boolean(
        imgEl &&
          imgEl.getAttribute('src') === next &&
          imgEl.complete &&
          imgEl.naturalWidth > 0 &&
          !next.startsWith('data:image/gif'),
      );
    setLoaded(alreadyReady);

    return () => {
      if (retryTimerRef.current !== null) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [slot]);

  useEffect(() => {
    const imgEl = imgRef.current;
    if (
      imgEl &&
      imgEl.complete &&
      imgEl.naturalWidth > 0 &&
      !src.startsWith('data:image/gif')
    ) {
      setLoaded(true);
      setRetrying(false);
    }
  }, [src]);

  const cleanClass = stripManagedClasses(className);
  const computedClassName =
    `${cleanClass} ${retrying ? 'img-retrying' : loaded ? 'is-loaded img-ready' : 'img-lazy'}`.trim();

  return (
    <img
      {...rest}
      ref={imgRef}
      src={src}
      alt={alt}
      data-art-slot={slot}
      data-art-managed="react"
      className={computedClassName}
      onLoad={(e) => {
        if (retryTimerRef.current !== null) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        setRetrying(false);
        if (!src.startsWith('data:image/gif')) {
          setLoaded(true);
        }
        onLoad?.(e);
      }}
      onError={(e) => {
        const base = baseSrcRef.current;
        const attempt = retryCountRef.current;
        if (base && !base.startsWith('data:') && attempt < 3) {
          const nextAttempt = attempt + 1;
          retryCountRef.current = nextAttempt;
          setRetrying(true);
          setLoaded(false);
          if (retryTimerRef.current !== null) {
            clearTimeout(retryTimerRef.current);
          }
          const delay = 550 * Math.pow(2, attempt);
          retryTimerRef.current = setTimeout(() => {
            retryTimerRef.current = null;
            if (baseSrcRef.current !== base) return;
            const sep = base.includes('?') ? '&' : '?';
            setSrc(`${base}${sep}r=${nextAttempt}`);
          }, delay);
        } else {
          if (retryTimerRef.current !== null) {
            clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
          }
          setRetrying(false);
          const fb = getFallbackUrl(slot) || TRANSPARENT_PIXEL;
          if (src !== fb) {
            setSrc(fb);
          } else {
            setLoaded(true);
          }
        }
        onError?.(e);
      }}
    />
  );
};

export const ArtIcon: React.FC<{ slot: string; className?: string; alt?: string }> = ({
  slot,
  className = 'art-icon',
  alt = '',
}) => {
  return <ArtImage slot={slot} className={className} alt={alt} decoding="async" />;
};
