import { Spinner } from '../ui/spinner';

/** Keep the stage visible even when the server has no percentage estimate. */
export function CaptureProgress({
  label,
  stage,
  percent,
}: {
  label: string;
  stage: string;
  percent: number | null;
}): React.ReactElement {
  const value =
    percent !== null && Number.isFinite(percent)
      ? Math.max(0, Math.min(100, Math.round(percent)))
      : null;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span
          className="flex min-w-0 items-center gap-2 text-[var(--color-app-subtle)]"
          role="status"
        >
          <span aria-hidden className="inline-flex shrink-0 text-[var(--color-accent-primary)]">
            <Spinner size={14} />
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{stage}</span>
        </span>
        {value !== null && <span className="font-medium tabular-nums">{value}%</span>}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value === null ? stage : undefined}
        className="h-1.5 overflow-hidden rounded-full bg-[var(--color-app-border)]"
      >
        {value !== null && (
          <div
            className="h-full rounded-full bg-[var(--color-accent-primary)] transition-[width] duration-200 ease-out motion-reduce:transition-none"
            style={{ width: `${value}%` }}
          />
        )}
      </div>
    </div>
  );
}
