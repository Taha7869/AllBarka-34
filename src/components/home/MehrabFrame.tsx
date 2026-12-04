import React, { useId } from 'react';

/**
 * Ultra-minimal Mughal mehrab (pointed arch) frame.
 *
 * The content is masked to the arch, and one 1px brushed-gold hairline is drawn
 * just inside it. The SVG viewBox always matches the frame's aspect ratio, so
 * the arch is never stretched and the hairline stays exactly 1px
 * (non-scaling stroke). Design guardrail (owner, 4 Dec 2026): use only on a few
 * hero / occasion / story frames, never on product cards.
 */
export function mehrabPath(width: number, height: number, inset = 0): string {
  const left = inset;
  const right = width - inset;
  const top = inset;
  const bottom = height - inset;
  const halfWidth = (right - left) / 2;
  const centre = width / 2;
  const rise = Math.min(halfWidth * 0.9, (bottom - top) * 0.38);
  const spring = top + rise;
  const r = (n: number) => Number(n.toFixed(2));
  return [
    `M${r(left)} ${r(bottom)}`,
    `L${r(left)} ${r(spring)}`,
    `C${r(left)} ${r(spring - rise * 0.55)} ${r(centre - halfWidth * 0.42)} ${r(top + rise * 0.18)} ${r(centre)} ${r(top)}`,
    `C${r(centre + halfWidth * 0.42)} ${r(top + rise * 0.18)} ${r(right)} ${r(spring - rise * 0.55)} ${r(right)} ${r(spring)}`,
    `L${r(right)} ${r(bottom)}`,
    'Z',
  ].join(' ');
}

const maskCache = new Map<string, string>();
function maskFor(width: number, height: number) {
  const key = `${width}x${height}`;
  let mask = maskCache.get(key);
  if (!mask) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'><path d='${mehrabPath(width, height)}' fill='#000'/></svg>`;
    mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    maskCache.set(key, mask);
  }
  return mask;
}

export interface MehrabFrameProps {
  /** Frame aspect, e.g. 4 x 5. Must match the rendered box (set via aspect-ratio). */
  width: number;
  height: number;
  className?: string;
  /** Hairline inset as a fraction of the shorter side. */
  lineInset?: number;
  /** Optional different aspect below 1024px (e.g. a wider 16 x 10 frame on phones). */
  compact?: { width: number; height: number };
  children: React.ReactNode;
}

function HairlineSvg({ width, height, inset, gradientId, className }: { width: number; height: number; inset: number; gradientId: string; className: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`mehrab-line pointer-events-none absolute inset-0 z-[2] h-full w-full ${className}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3DEA6" stopOpacity="0.9" />
          <stop offset="38%" stopColor="#C7982F" stopOpacity="0.75" />
          <stop offset="62%" stopColor="#E9CF8A" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#9C7420" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <path d={mehrabPath(width, height, Math.min(width, height) * inset)} fill="none" stroke={`url(#${gradientId})`} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function MehrabFrame({ width, height, className = '', lineInset = 0.04, compact, children }: MehrabFrameProps) {
  const baseId = `mehrab-gilt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const wide = compact ?? { width, height };
  const style = {
    '--mehrab-mask': maskFor(width, height),
    '--mehrab-ratio': `${width} / ${height}`,
    '--mehrab-mask-compact': maskFor(wide.width, wide.height),
    '--mehrab-ratio-compact': `${wide.width} / ${wide.height}`,
  } as React.CSSProperties;
  return (
    <div className={`mehrab-frame relative overflow-hidden ${className}`} style={style}>
      {children}
      {compact ? (
        <>
          <HairlineSvg {...wide} inset={lineInset} gradientId={`${baseId}-c`} className="lg:hidden" />
          <HairlineSvg width={width} height={height} inset={lineInset} gradientId={baseId} className="max-lg:hidden" />
        </>
      ) : (
        <HairlineSvg width={width} height={height} inset={lineInset} gradientId={baseId} className="" />
      )}
    </div>
  );
}
