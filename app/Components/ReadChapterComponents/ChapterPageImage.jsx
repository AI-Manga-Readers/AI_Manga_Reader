/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useRef, useState } from "react";

const RETRY_DELAYS_MS = [1000, 4000];
const LOAD_AHEAD = "2000px 0px";

const stop = (event) => {
    event.stopPropagation();
    event.nativeEvent?.stopImmediatePropagation();
};

/**
 * One chapter page. A failed page retries on its own, twice, and then offers a button.
 * With `waitUntilNear`, nothing is downloaded until the page is about two screens away.
 */
function ChapterPageImage({ page, alt, id, imgRef, className, priority = false, waitUntilNear = false, onLoaded }) {
    const holderRef = useRef(null);
    const timerRef = useRef(null);
    const [isNear, setIsNear] = useState(false);
    const [progress, setProgress] = useState({ page, attempt: 0, failed: false });
    const { attempt, failed } = progress.page === page ? progress : { attempt: 0, failed: false };

    useEffect(() => () => clearTimeout(timerRef.current), [page]);

    useEffect(() => {
        if (!waitUntilNear || isNear) return;
        // The image itself is hidden until it loads, so watch the box around it.
        const box = holderRef.current?.parentElement;
        if (!box) return;
        const observer = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && setIsNear(true),
            // The margin only counts when measured against the element that actually scrolls.
            { root: box.closest(".overflow-y-auto"), rootMargin: LOAD_AHEAD }
        );
        observer.observe(box);
        return () => observer.disconnect();
    }, [waitUntilNear, isNear]);

    const handleError = () => {
        clearTimeout(timerRef.current);
        if (attempt >= RETRY_DELAYS_MS.length) {
            setProgress({ page, attempt, failed: true });
            return;
        }
        timerRef.current = setTimeout(
            () => setProgress({ page, attempt: attempt + 1, failed: false }),
            RETRY_DELAYS_MS[attempt]
        );
    };

    const shouldLoad = !waitUntilNear || isNear;

    return (
        <>
            <span ref={holderRef} hidden />
            <img
                ref={imgRef}
                id={id}
                src={shouldLoad ? (attempt ? `${page}?retry=${attempt}` : page) : undefined}
                alt={alt}
                width={1680}
                height={1680}
                decoding="async"
                fetchPriority={priority ? "high" : undefined}
                className={className}
                onLoad={() => onLoaded(page)}
                onError={handleError}
            />
            {failed && (
                <div className="absolute inset-0 z-20 flex items-center justify-center">
                    <button
                        type="button"
                        onMouseUp={stop}
                        onClick={(event) => {
                            stop(event);
                            setProgress({ page, attempt: attempt + 1, failed: false });
                        }}
                        className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold shadow-lg"
                    >
                        Page didn&apos;t load. Try again
                    </button>
                </div>
            )}
        </>
    );
}

export default ChapterPageImage;
