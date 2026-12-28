import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '../../lib/theme-provider';
import { TOAST_DURATION_MS } from '../../lib/toast';

export function Toaster(props: ToasterProps): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Sonner
      {...props}
      theme={theme}
      position="bottom-right"
      richColors={false}
      closeButton={false}
      duration={TOAST_DURATION_MS}
      visibleToasts={1}
      toastOptions={{
        classNames: {
          toast:
            '!bg-[var(--color-app-bg-elevated)] !border !border-[var(--color-app-border-strong)] !text-[var(--color-app-fg)] !rounded-xl',
          title: '!font-medium !text-[var(--color-app-fg)] !tracking-tight',
          description: '!text-[var(--color-app-muted)] !text-xs',
          actionButton:
            '!bg-[var(--color-accent-primary)] !text-[var(--color-app-bg)] !rounded-md !font-medium hover:!brightness-110 !transition-colors',
          cancelButton:
            '!bg-[var(--color-app-surface)] !text-[var(--color-app-subtle)] !rounded-md hover:!bg-[var(--color-app-surface-hover)] !transition-colors',
          success: '!border-emerald-500/30',
          error: '!border-rose-500/30',
          warning: '!border-amber-500/30',
        },
      }}
    />
  );
}
