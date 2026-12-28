import { useEffect, useState } from 'react';
import { Check, CheckCircle2, X } from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { Button } from '../components/ui/button';
import { UserActions } from '../components/admin/user-actions';
import { FetchError } from '../components/ui/fetch-error';
import { Skeleton } from '../components/ui/skeleton';
import { Badge } from '../components/ui/badge';
import { Spinner } from '../components/ui/spinner';
import { ApiError, apiPost, api } from '../lib/api';
import { useFetch } from '../lib/hooks';
import type { AdminUser } from '../lib/types';
import { formatRelative } from '../lib/format';
import { PageHeader, PageShell } from '../components/ui/page-shell';
import { useI18n } from '../lib/i18n';
import { InstanceAccessSettings } from '../components/admin/instance-access-settings';
import { DataSurface } from '../components/ui/data-surface';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';

interface InstanceResponse {
  allowSignups: boolean;
  timezone: string;
}

export function AdminUsuariosPage(): React.ReactElement {
  const { data, loading, error, refresh } = useFetch<{ users: AdminUser[] }>('/api/admin/usuarios');
  const { locale, t } = useI18n();
  const {
    data: instance,
    error: instanceError,
    loading: instanceLoading,
    refresh: refreshInstance,
  } = useFetch<InstanceResponse>('/api/admin/instance');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | null>(null);
  const [allowSignups, setAllowSignups] = useState<boolean | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [togglingSignups, setTogglingSignups] = useState(false);
  const [savingTimezone, setSavingTimezone] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<AdminUser | null>(null);
  const [deleteEmail, setDeleteEmail] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!instance) return;
    setAllowSignups(instance.allowSignups);
    setTimezone(instance.timezone);
  }, [instance]);

  async function reviewSignup(id: string, action: 'approve' | 'reject'): Promise<void> {
    setPendingId(id);
    setReviewAction(action);
    try {
      await apiPost(`/api/admin/usuarios/${id}/${action}`, {});
      if (action === 'approve') toast.success(t('admin.users.approvedToast'));
      else
        toast(t('admin.users.rejectedToast'), {
          description: t('admin.users.rejectedDescription'),
        });
      refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : t(action === 'approve' ? 'admin.users.approveError' : 'admin.users.rejectError'),
      );
    } finally {
      setPendingId(null);
      setReviewAction(null);
    }
  }

  async function changeUser(id: string, action: 'disable' | 'enable'): Promise<void> {
    setPendingId(id);
    try {
      await apiPost(`/api/admin/usuarios/${id}/${action}`, {});
      toast.success(
        action === 'disable'
          ? locale === 'en'
            ? 'User blocked.'
            : 'Usuário bloqueado.'
          : locale === 'en'
            ? 'User reactivated.'
            : 'Usuário reativado.',
      );
      refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : locale === 'en'
            ? 'Could not update the user.'
            : 'Não foi possível atualizar o usuário.',
      );
    } finally {
      setPendingId(null);
    }
  }

  async function toggleAdmin(user: AdminUser): Promise<void> {
    const role = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setPendingId(user.id);
    try {
      await api(`/api/admin/usuarios/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      toast.success(
        role === 'ADMIN'
          ? locale === 'en'
            ? 'Administrator assigned.'
            : 'Administrador definido.'
          : locale === 'en'
            ? 'Administrator access removed.'
            : 'Acesso administrativo removido.',
      );
      refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : locale === 'en'
            ? 'Could not update the role.'
            : 'Não foi possível atualizar o papel.',
      );
    } finally {
      setPendingId(null);
    }
  }

  async function deleteUser(): Promise<void> {
    if (!deleteCandidate) return;
    setDeleteError(null);
    setPendingId(deleteCandidate.id);
    try {
      await api(`/api/admin/usuarios/${deleteCandidate.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ confirmEmail: deleteEmail }),
      });
      toast.success(
        locale === 'en' ? 'Account and workspace deleted.' : 'Conta e workspace excluídos.',
      );
      setDeleteCandidate(null);
      setDeleteEmail('');
      refresh();
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.message
          : locale === 'en'
            ? 'Could not delete the user.'
            : 'Não foi possível excluir o usuário.',
      );
    } finally {
      setPendingId(null);
    }
  }

  async function toggleSignups(next: boolean): Promise<void> {
    const previous = allowSignups;
    setAllowSignups(next);
    setTogglingSignups(true);
    try {
      const res = await api<InstanceResponse>('/api/admin/instance', {
        method: 'PATCH',
        body: JSON.stringify({ allowSignups: next }),
      });
      if (res.timezone) setTimezone(res.timezone);
      toast.success(next ? t('admin.users.signupsOpen') : t('admin.users.signupsClosed'), {
        description: next
          ? t('admin.users.signupsOpenDescription')
          : t('admin.users.signupsClosedDescription'),
      });
    } catch (err) {
      setAllowSignups(previous);
      toast.error(err instanceof ApiError ? err.message : t('admin.users.updateError'));
    } finally {
      setTogglingSignups(false);
    }
  }

  async function saveTimezone(next: string): Promise<void> {
    const previous = timezone;
    setTimezone(next);
    setSavingTimezone(true);
    try {
      const res = await api<InstanceResponse>('/api/admin/instance', {
        method: 'PATCH',
        body: JSON.stringify({ timezone: next }),
      });
      setTimezone(res.timezone);
      toast.success(t('admin.users.timezoneSaved'), {
        description: t('admin.users.timezoneSavedDescription', { timezone: res.timezone }),
      });
    } catch (err) {
      setTimezone(previous);
      toast.error(err instanceof ApiError ? err.message : t('admin.users.updateError'));
    } finally {
      setSavingTimezone(false);
    }
  }

  const users = data?.users ?? [];
  const pending = users.filter((u) => u.status === 'PENDING');
  const others = users.filter((u) => u.status !== 'PENDING');

  return (
    <PageShell width="wide">
      <div data-page-content className="space-y-6 sm:space-y-10">
        <PageHeader title={t('admin.users.title')} description={t('admin.users.description')} />

        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-8">
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold tracking-tight">
                {t('admin.users.pendingApproval')}
                {pending.length > 0 && (
                  <Badge variant="warning" className="ml-2">
                    {pending.length}
                  </Badge>
                )}
              </h2>

              {loading && <Skeleton className="h-32 w-full" />}

              {!loading && error && <FetchError message={error} onRetry={refresh} />}

              {!loading && !error && pending.length === 0 && (
                <p className="flex items-center gap-2 text-sm text-[var(--color-app-subtle)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-app-success-fg)]" />
                  {t('admin.users.noPending')}
                </p>
              )}

              {!loading && pending.length > 0 && (
                <DataSurface>
                  <ul className="divide-y divide-[var(--color-app-border)]">
                    {pending.map((u) => (
                      <li
                        key={u.id}
                        className="flex flex-col items-stretch gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center hover:bg-[var(--color-app-surface-hover)]/50"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                            <span className="min-w-0 font-medium text-[var(--color-app-fg)] [overflow-wrap:anywhere]">
                              {u.name}
                            </span>
                          </div>
                          <p className="text-balance text-sm text-[var(--color-app-subtle)] [overflow-wrap:anywhere]">
                            {u.email}
                          </p>
                          <p className="text-xs text-[var(--color-app-muted)]">
                            {t('admin.users.registered', {
                              time: formatRelative(new Date(u.createdAt), locale),
                            })}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0 sm:max-w-[55%] sm:justify-end">
                          <Button
                            variant="primary"
                            className="min-h-11"
                            size="sm"
                            disabled={pendingId !== null}
                            onClick={() => void reviewSignup(u.id, 'approve')}
                          >
                            {pendingId === u.id && reviewAction === 'approve' ? (
                              <Spinner />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            {t('admin.users.approve')}
                          </Button>
                          <Button
                            variant="ghost"
                            className="min-h-11 text-[var(--color-app-danger)]"
                            size="sm"
                            disabled={pendingId !== null}
                            onClick={() => void reviewSignup(u.id, 'reject')}
                          >
                            {pendingId === u.id && reviewAction === 'reject' ? (
                              <Spinner />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            {t('admin.users.reject')}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </DataSurface>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold tracking-tight">
                {t('admin.users.allUsers')}
                {!loading && !error && (
                  <span className="ml-2 text-sm font-medium tabular-nums text-[var(--color-app-muted)]">
                    {others.length}
                  </span>
                )}
              </h2>

              {!loading && !error && others.length === 0 && (
                <p className="text-sm text-[var(--color-app-muted)]">
                  {t('admin.users.firstUser')}
                </p>
              )}

              {!loading && others.length > 0 && (
                <DataSurface>
                  <ul className="divide-y divide-[var(--color-app-border)]">
                    {others.map((u) => (
                      <li
                        key={u.id}
                        className="flex flex-col items-stretch gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center hover:bg-[var(--color-app-surface-hover)]/50"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-x-3 gap-y-1 flex-wrap min-w-0">
                            <span className="min-w-0 font-medium text-[var(--color-app-fg)] [overflow-wrap:anywhere]">
                              {u.name}
                            </span>
                            {u.role === 'ADMIN' && <Badge variant="default">Admin</Badge>}
                          </div>
                          <p className="text-balance text-sm text-[var(--color-app-subtle)] [overflow-wrap:anywhere]">
                            {u.email}
                          </p>
                          <p className="text-xs text-[var(--color-app-muted)]">
                            {u.status === 'APPROVED'
                              ? u.approvedAt &&
                                t('admin.users.approvedAt', {
                                  time: formatRelative(new Date(u.approvedAt), locale),
                                })
                              : u.status === 'REJECTED'
                                ? t('admin.users.rejected')
                                : t('admin.users.disabled')}
                          </p>
                        </div>
                        <UserActions
                          user={u}
                          pendingId={pendingId}
                          onStatusChange={changeUser}
                          onRoleChange={toggleAdmin}
                          onDelete={() => {
                            setDeleteCandidate(u);
                            setDeleteEmail('');
                            setDeleteError(null);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                </DataSurface>
              )}
            </section>
          </div>
          <section className="min-w-0 space-y-4">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              {locale === 'en' ? 'Instance settings' : 'Preferências da instância'}
            </h2>
            {instanceError ? (
              <FetchError
                message={instanceError}
                onRetry={refreshInstance}
                retrying={instanceLoading}
              />
            ) : (
              <InstanceAccessSettings
                allowSignups={allowSignups}
                timezone={timezone}
                togglingSignups={togglingSignups}
                savingTimezone={savingTimezone}
                onSignupsChange={toggleSignups}
                onTimezoneChange={saveTimezone}
              />
            )}
          </section>
        </div>
        <Dialog
          open={deleteCandidate !== null}
          onOpenChange={(open) => {
            if (!open && pendingId !== deleteCandidate?.id) {
              setDeleteCandidate(null);
              setDeleteEmail('');
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {locale === 'en' ? 'Permanently delete account?' : 'Excluir conta definitivamente?'}
              </DialogTitle>
              <DialogDescription>
                {locale === 'en'
                  ? 'This removes the account, sessions, personal credentials and the entire workspace. Type exactly '
                  : 'Isso remove a conta, sessões, credenciais pessoais e todo o workspace. Digite exatamente '}
                <strong className="break-all">{deleteCandidate?.email}</strong>
                {locale === 'en' ? ' to confirm.' : ' para confirmar.'}
              </DialogDescription>
            </DialogHeader>
            <Input
              value={deleteEmail}
              onChange={(event) => setDeleteEmail(event.target.value)}
              placeholder={deleteCandidate?.email ?? 'email@exemplo.com'}
              autoComplete="off"
              aria-label={
                locale === 'en'
                  ? 'Deletion confirmation email'
                  : 'E-mail de confirmação da exclusão'
              }
            />
            {deleteError && (
              <p role="alert" className="text-sm text-[var(--color-app-danger)]">
                {deleteError}
              </p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteCandidate(null);
                  setDeleteEmail('');
                }}
                disabled={pendingId === deleteCandidate?.id}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="destructive"
                onClick={() => void deleteUser()}
                disabled={
                  !deleteCandidate ||
                  deleteEmail !== deleteCandidate.email ||
                  pendingId === deleteCandidate.id
                }
              >
                {pendingId === deleteCandidate?.id && <Spinner />}
                {locale === 'en' ? 'Delete permanently' : 'Excluir definitivamente'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}
