'use client';
import React, { forwardRef, useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const HOVER_DELAY_MS = 80;

/**
 * next/link that prefetches only when someone hovers or focuses it. With plain
 * `prefetch={true}`, every link that scrolled into view cost a request.
 */
const IntentLink = forwardRef(function IntentLink({ onMouseEnter, onMouseLeave, onFocus, ...props }, ref) {
  const [wanted, setWanted] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Link
      {...props}
      ref={ref}
      prefetch={wanted}
      onMouseEnter={(event) => {
        timer.current = setTimeout(() => setWanted(true), HOVER_DELAY_MS);
        onMouseEnter?.(event);
      }}
      onMouseLeave={(event) => {
        clearTimeout(timer.current);
        onMouseLeave?.(event);
      }}
      onFocus={(event) => {
        setWanted(true);
        onFocus?.(event);
      }}
    />
  );
});

export default IntentLink;
