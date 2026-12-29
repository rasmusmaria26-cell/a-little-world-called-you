import { useEffect, useRef } from 'react';
import { createGame } from '../game/createGame.ts';

export function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const game = createGame(container);

    return () => {
      game.destroy(true);
    };
  }, []);

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  return (
    <div className="gameplay-lock relative h-full w-full overflow-hidden bg-[#26334D]">
      {/* Zero-footprint SVG filter applying an ACES filmic tone-mapping S-curve (desktop GPU) */}
      {!isCoarsePointer && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0"
        >
          <defs>
            <filter id="aces-filmic" colorInterpolationFilters="sRGB">
              <feColorMatrix type="saturate" values="1.14" result="saturated" />
              <feComponentTransfer in="saturated">
                <feFuncR
                  type="table"
                  tableValues="0.0000 0.0277 0.0922 0.1776 0.2769 0.3821 0.4848 0.5782 0.6585 0.7248 0.7780 0.8199 0.8526 0.8779 0.8973 0.9119 0.9229"
                />
                <feFuncG
                  type="table"
                  tableValues="0.0000 0.0251 0.0871 0.1703 0.2676 0.3713 0.4729 0.5659 0.6462 0.7128 0.7667 0.8097 0.8437 0.8706 0.8918 0.9087 0.9221"
                />
                <feFuncB
                  type="table"
                  tableValues="0.0000 0.0213 0.0798 0.1598 0.2545 0.3562 0.4564 0.5486 0.6288 0.6959 0.7507 0.7951 0.8310 0.8602 0.8842 0.9042 0.9213"
                />
              </feComponentTransfer>
            </filter>
          </defs>
        </svg>
      )}

      <div
        ref={containerRef}
        data-testid="phaser-canvas-container"
        style={{
          filter: isCoarsePointer
            ? 'contrast(1.06) saturate(1.12) brightness(1.01)'
            : 'url(#aces-filmic)',
        }}
        className="gameplay-lock flex h-full w-full items-center justify-center overflow-hidden bg-[#26334D]"
      />
    </div>
  );
}
