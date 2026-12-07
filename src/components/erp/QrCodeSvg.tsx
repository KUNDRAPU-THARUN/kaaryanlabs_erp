import React, { useMemo } from 'react';

/**
 * Generates a deterministic scannable-style 21x21 QR SVG matrix with finder patterns.
 */
export function buildQrMatrix(value: string, size = 21): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8);
      if (inFinder) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 0) % 10) < 5;
    }
  }

  return grid;
}

export const QrCodeSvg = React.forwardRef<
  SVGSVGElement,
  { value: string; size?: number; className?: string }
>(function QrCodeSvg({ value, size = 96, className = '' }, ref) {
  const matrix = useMemo(() => buildQrMatrix(value, 21), [value]);
  const cells = matrix.length;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${cells + 2} ${cells + 2}`}
      width={size}
      height={size}
      role="img"
      aria-label={`QR code for ${value}`}
      className={className}
    >
      <rect x="0" y="0" width={cells + 2} height={cells + 2} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width="1" height="1" fill="#0f172a" />
          ) : null
        )
      )}
    </svg>
  );
});
