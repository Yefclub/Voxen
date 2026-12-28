import { Check, ChevronDown, ShieldCheck, ShieldX, Trash2 } from '@/components/ui/icons';
import { useI18n, type TranslateFn } from '../../lib/i18n';
import type { AdminUser } from '../../lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface UserActionsProps {
  user: AdminUser;
  pendingId: string | null;
  onStatusChange: (id: string, action: 'disable' | 'enable') => Promise<void>;
  onRoleChange: (user: AdminUser) => Promise<void>;
  onDelete: () => void;
}

export function UserActions({
  user,
  pendingId,
  onStatusChange,
  onRoleChange,
  onDelete,
}: UserActionsProps): React.ReactElement {
  const { t, locale } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:max-w-[55%] shrink-0">
      <StatusBadge status={user.status} t={t} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            aria-label={locale === 'en' ? `Manage ${user.email}` : `Gerenciar ${user.email}`}
            disabled={pendingId !== null}
          >
            {locale === 'en' ? 'Manage' : 'Gerenciar'}
            {pendingId === user.id ? <Spinner /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" collisionPadding={12}>
          {user.status === 'DISABLED' ? (
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() => void onStatusChange(user.id, 'enable')}
            >
              <Check className="h-4 w-4" />
              {locale === 'en' ? 'Reactivate' : 'Reativar'}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() => void onStatusChange(user.id, 'disable')}
            >
              <ShieldX className="h-4 w-4" />
              {locale === 'en' ? 'Block' : 'Bloquear'}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11" onSelect={() => void onRoleChange(user)}>
            <ShieldCheck className="h-4 w-4" />
            {user.role === 'ADMIN'
              ? locale === 'en'
                ? 'Remove admin'
                : 'Remover admin'
              : locale === 'en'
                ? 'Make admin'
                : 'Tornar admin'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive className="min-h-11" onSelect={onDelete}>
            <Trash2 className="h-4 w-4" />
            {t('common.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function StatusBadge({
  status,
  t,
}: {
  status: AdminUser['status'];
  t: TranslateFn;
}): React.ReactElement {
  if (status === 'APPROVED') {
    return <Badge variant="success">{t('admin.users.status.active')}</Badge>;
  }
  if (status === 'PENDING') {
    return <Badge variant="warning">{t('admin.users.status.pending')}</Badge>;
  }
  if (status === 'REJECTED') {
    return <Badge variant="danger">{t('admin.users.status.rejected')}</Badge>;
  }
  return <Badge variant="muted">{t('admin.users.status.disabled')}</Badge>;
}
