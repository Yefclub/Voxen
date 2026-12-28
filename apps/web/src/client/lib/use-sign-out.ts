import { createContext, useContext, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiPost } from './api';
import { useMe } from './hooks';
import { useI18n } from './i18n';
import { toast } from './toast';

export type SignOutGuard = () => Promise<boolean>;
export const SignOutGuardContext = createContext<RefObject<SignOutGuard | null> | null>(null);

// A mobile menu owns focus until its dialog or drawer has actually closed.
export type CloseForRecovery = (restoreFocus: () => void) => void;
export const ExitRecoveryContext = createContext<RefObject<CloseForRecovery | null> | null>(null);

export function useSignOut(): () => Promise<void> {
  const navigate = useNavigate();
  const guard = useContext(SignOutGuardContext);
  const { refresh } = useMe();
  const { t } = useI18n();
  return async () => {
    // Revoking the session is irreversible even if the later redirect is blocked.
    if (guard?.current && !(await guard.current())) return;
    try {
      await apiPost('/api/auth/sign-out');
    } catch {
      toast.error(t('shell.signOutFailed'));
      return;
    }
    await refresh();
    navigate('/entrar', { replace: true });
  };
}
