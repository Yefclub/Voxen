import { assistantCopy } from '../../lib/assistant-i18n';
import { useFetch } from '../../lib/hooks';
import { useI18n } from '../../lib/i18n';
import { resolveTranscriptPreviewSrc } from '../../lib/preview-src';
import { Engraving } from '../layout/engraving';
import { Button } from '../ui/button';
import { ArrowRight, Link2, Search } from '../ui/icons';

export function AssistantWelcome(): React.ReactElement {
  const { locale } = useI18n();
  const copy = assistantCopy[locale];
  return (
    <div data-chat-welcome className="mx-auto w-full max-w-[46rem] text-center">
      <Engraving scene="voyage" className="mx-auto mb-5 w-[min(95%,48dvh,26rem)]" />
      <h2 className="font-editorial text-[clamp(2.125rem,4.25vw,3.5rem)] font-medium leading-[1.08] tracking-[-0.04em] text-balance">
        {copy.empty}
      </h2>
      <p className="mx-auto mt-2 max-w-[55ch] text-sm leading-relaxed text-balance text-[var(--color-app-muted)] sm:text-base">
        {copy.hint}
      </p>
    </div>
  );
}

interface RecentSources {
  transcripts: { id: string; title: string; thumbnailUrl: string | null }[];
}

export function AssistantSuggestions({
  visible,
  onChoose,
}: {
  visible: boolean;
  onChoose: (prompt: string) => void;
}): React.ReactElement | null {
  const { locale } = useI18n();
  const copy = assistantCopy[locale];
  // Only the empty, signed-in conversation loads suggestions. Keep its request
  // independent of typing and preserve a useful starting point if it fails.
  const { data, error } = useFetch<RecentSources>('/api/transcripts?limit=2');
  if (!visible) return null;
  const recent = error ? [] : (data?.transcripts.slice(0, 2) ?? []);
  return (
    <div data-chat-suggestions className="mx-auto w-full max-w-[46rem] flex-col gap-5 sm:gap-9">
      <div className="flex flex-wrap justify-center gap-x-2 gap-y-1">
        {(
          [
            [Search, copy.recentSuggestion, copy.recentPrompt],
            [Link2, copy.connectSuggestion, copy.connectPrompt],
          ] as const
        ).map(([Icon, label, prompt]) => (
          <Button
            key={label}
            variant="ghost"
            className="min-h-11 max-w-full rounded-full px-3 text-[13px]"
            onClick={() => onChoose(prompt)}
          >
            <Icon className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)]" />
            {label}
          </Button>
        ))}
      </div>
      {recent.length > 0 && (
        <section aria-label={copy.fromLibrary}>
          <h3 className="mb-2.5 text-[13px] font-medium tracking-normal text-[var(--color-app-muted)]">
            {copy.fromLibrary}
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {recent.map((source) => (
              <button
                type="button"
                key={source.id}
                onClick={() => onChoose(copy.aboutSource(source.title))}
                className="group flex min-h-16 min-w-0 items-center gap-3 rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] p-2.5 text-left text-sm font-medium leading-snug transition-colors hover:border-[var(--color-accent-primary)] motion-reduce:transition-none"
              >
                <img
                  alt=""
                  width={52}
                  height={48}
                  src={resolveTranscriptPreviewSrc(source.id, source.thumbnailUrl)}
                  className="h-12 w-[3.25rem] shrink-0 rounded-md object-cover"
                />
                <span className="line-clamp-2 min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {source.title}
                </span>
                <ArrowRight
                  aria-hidden
                  isAnimated={false}
                  className="mr-1 size-4 shrink-0 -rotate-45 text-[var(--color-app-muted)] group-hover:text-[var(--color-accent-primary)]"
                />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
