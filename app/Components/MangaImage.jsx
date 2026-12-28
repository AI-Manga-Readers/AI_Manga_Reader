/* eslint-disable @next/next/no-img-element */
'use client';
import React, { forwardRef, useRef } from 'react';
import { proxiedImage } from '../util/imageUrl';

const FILL_STYLE = { position: 'absolute', height: '100%', width: '100%', left: 0, top: 0, right: 0, bottom: 0 };

/**
 * Stand-in for next/image that never uses the Vercel image optimizer.
 *
 * `onError` runs once per source. next/image re-requests a failed image on every render,
 * which turned one broken cover into over a hundred requests per second.
 */
const MangaImage = forwardRef(function MangaImage(
  { src, alt = '', fill = false, priority = false, loading, fetchPriority, onError, style, ...rest },
  ref
) {
  const url = proxiedImage(src);
  const failedUrl = useRef(null);

  return (
    <img
      decoding="async"
      {...rest}
      ref={ref}
      alt={alt}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      fetchPriority={fetchPriority ?? (priority ? 'high' : undefined)}
      style={{ color: 'transparent', ...(fill ? FILL_STYLE : null), ...style }}
      onError={(event) => {
        if (failedUrl.current === url) return;
        failedUrl.current = url;
        onError?.(event);
      }}
      src={url || undefined}
    />
  );
});

export default MangaImage;
