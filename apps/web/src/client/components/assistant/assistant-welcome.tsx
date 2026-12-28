import { assistantCopy } from '../../lib/assistant-i18n';
import { useI18n } from '../../lib/i18n';
import { Folio } from '../layout/folio';
import { Button } from '../ui/button';
import { Link2, Search } from '../ui/icons';

export function AssistantWelcome(): React.ReactElement {
  const { locale } = useI18n();
  const copy = assistantCopy[locale];
  return (
    <div data-chat-welcome className="mx-auto w-full max-w-[46rem] text-center">
      <Folio compact />
      <h2 className="font-display text-[clamp(1.625rem,3.3vw,2.375rem)] font-semibold leading-tight tracking-[-0.03em] text-balance">
        {copy.empty}
      </h2>
      <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-balance text-[var(--color-app-muted)] sm:text-base">
        {copy.hint}
      </p>
    </div>
  );
}

export function AssistantSuggestions({
  onChoose,
}: {
  onChoose: (prompt: string) => void;
}): React.ReactElement {
  const { locale } = useI18n();
  const copy = assistantCopy[locale];
  return (
    <div
      data-chat-suggestions
      className="mx-auto w-full max-w-[46rem] flex-wrap justify-center gap-2.5"
    >
      {(
        [
          [Search, copy.recentSuggestion, copy.recentPrompt],
          [Link2, copy.connectSuggestion, copy.connectPrompt],
        ] as const
      ).map(([Icon, label, prompt]) => (
        <Button
          key={label}
          variant="ghost"
          className="min-h-11 max-w-full border border-[var(--color-app-border)] text-[var(--color-app-fg)]"
          onClick={() => onChoose(prompt)}
        >
          <Icon className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)]" />
          {label}
        </Button>
      ))}
    </div>
  );
}
