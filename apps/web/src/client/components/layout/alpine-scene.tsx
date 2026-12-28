import { useState } from 'react';
import { Pause, Play } from '@/components/ui/icons';
import { useMediaQuery } from '../../lib/use-media-query';
import { useI18n } from '../../lib/i18n';
import './alpine-scene.css';

/** The sail, hull and wake use the same inks as the print behind them. */
function PaperBoat(): React.ReactElement {
  return (
    <svg className="alpine-boat" viewBox="0 0 240 150" aria-hidden="true">
      <g strokeLinecap="round" fill="none">
        <path stroke="#08265b" strokeWidth="4" d="M12 103h178m-145 7h115m-69 8h38" />
        <path
          stroke="#ffebca"
          strokeWidth="1.7"
          d="M1 99h68m-54 9h11m-2-3h39m7-1h113m10-6h31m-47 9h22"
        />
        <path
          className="alpine-reflection"
          stroke="#ffe4b5"
          strokeWidth="3"
          d="M76 109h86m-58 5h40m-57 1h8m6 5h43m-33 5h26m-13 6h6m-16 5h10"
        />
      </g>
      <g className="alpine-fold" stroke="#12356c" strokeWidth="1" strokeLinejoin="round">
        <path fill="#a3b4d0" d="M34 56l90 16 83-19-42 45-93 3Z" />
        <path fill="#fff1cc" d="M79 83l57-76 18 74Z" />
        <path fill="#5273ab" d="M136 7l-17 78 35-4Z" />
        <path fill="#244990" d="M136 7l7 55-23 21Z" />
        <path fill="#ffb678" d="M136 7l-23 6 17 3Z" />
        <path fill="#eddfca" d="M34 56l86 25 46 17-94 3Z" />
        <path fill="#fff6df" d="M207 53l-43 46-93 2 49-20Z" />
        <path
          fill="none"
          stroke="#6485b4"
          d="M50 66l55 17M55 70l32 10m8-8 30-45m12 0 10 41M93 97l71-3m-18-4 42-24"
        />
      </g>
    </svg>
  );
}

export function AlpineScene(): React.ReactElement {
  const { t } = useI18n();
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  const still = reduced || paused;
  return (
    <aside className="alpine-scene order-first" data-still={still}>
      <img
        className="alpine-print"
        src="/brand/alpine.webp"
        alt=""
        width={1122}
        height={1402}
        decoding="async"
        draggable={false}
      />
      <h2 className="alpine-title font-editorial">{t('design.storyTitle')}</h2>
      <img
        className="alpine-swifts"
        src={still ? '/brand/swifts.svg' : '/brand/swifts.gif'}
        alt=""
        width={384}
        height={156}
        draggable={false}
      />
      <div aria-hidden="true" className="alpine-glints" />
      <PaperBoat />
      {!reduced && (
        <button
          type="button"
          className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-[var(--color-app-scrim)] outline-offset-2 transition-colors hover:bg-[var(--color-app-action)] focus-visible:outline-2 focus-visible:outline-current lg:right-6 lg:bottom-6"
          aria-label={t(paused ? 'design.playScene' : 'design.pauseScene')}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play isAnimated={false} className="size-4" />
          ) : (
            <Pause isAnimated={false} className="size-4" />
          )}
        </button>
      )}
    </aside>
  );
}
