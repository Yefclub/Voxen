import { useId } from 'react';
import './folio.css';

/** The covers and leaves share a spine. The small version keeps only the main folds. */
export function Folio({ compact = false }: { compact?: boolean }): React.ReactElement {
  const id = useId();
  const leaves = compact ? [0, 0.5, 1] : Array.from({ length: 12 }, (_, i) => i / 11);
  return (
    <svg
      viewBox="0 0 400 208"
      aria-hidden="true"
      focusable="false"
      className={compact ? 'mx-auto mb-5 w-20' : 'voxen-folio mx-auto mb-10 w-4/5 max-w-[26rem]'}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.35">
          <stop stopColor="var(--color-accent-primary)" />
          <stop offset=".66" stopColor="var(--color-accent-violet)" />
          <stop offset="1" stopColor="var(--color-app-bg)" />
        </linearGradient>
      </defs>
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? 'translate(400 0) scale(-1 1)' : undefined}>
          <path
            d="M200 190 13 143 13 136 200 176Z"
            fill="var(--color-accent-primary)"
            opacity=".65"
          />
          {leaves.map((t) => {
            const x = 20 + 98 * t * t;
            const y = 71 - 59 * t;
            return (
              <path
                key={t}
                d={`M200 95 Q${149 + 48 * t} ${59 - 18 * t} ${x} ${y} l0 59 Q${148 + 35 * t} ${121 - 11 * t} 200 177Z`}
                fill={`url(#${id})`}
                fillOpacity={0.16 + t * 0.33}
                stroke="var(--color-accent-primary)"
                strokeWidth={compact ? 5 : 1.1}
                strokeOpacity={0.24 + t * 0.67}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
