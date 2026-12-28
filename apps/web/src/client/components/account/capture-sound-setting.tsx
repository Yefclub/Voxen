import { useState } from 'react';
import { Volume2, VolumeX } from '../ui/icons';
import { Switch } from '../ui/switch';
import { useI18n } from '../../lib/i18n';
import { playCaptureComplete, setCaptureSound, soundEnabled } from '../../lib/completion-sound';

export function CaptureSoundSetting(): React.ReactElement {
  const { t } = useI18n();
  const [enabled, setEnabled] = useState(soundEnabled);
  const [failed, setFailed] = useState(false);
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <div className="mt-5 border-t border-[var(--color-app-border)] pt-4">
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 shrink-0 text-[var(--color-app-muted)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <label htmlFor="completion-sound" className="cursor-pointer text-sm font-medium">
            {t('account.captureSound')}
          </label>
          <p
            id="sound-scope"
            className="mt-1 text-xs leading-relaxed text-[var(--color-app-muted)]"
          >
            {t('account.captureSoundHint')}
          </p>
        </div>
        <Switch
          id="completion-sound"
          aria-describedby="sound-scope"
          className="shrink-0"
          checked={enabled}
          onCheckedChange={(next) => {
            const saved = setCaptureSound(next);
            setFailed(!saved);
            if (!saved) return;
            setEnabled(next);
            if (next) playCaptureComplete();
          }}
        />
      </div>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-[var(--color-app-danger)]">
          {t('account.captureSoundError')}
        </p>
      )}
    </div>
  );
}
