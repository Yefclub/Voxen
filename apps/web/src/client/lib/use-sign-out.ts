import { useNavigate } from 'react-router-dom';
import { apiPost } from './api';
import { useMe } from './hooks';
import { useI18n } from './i18n';
import { toast } from './toast';

export function useSignOut(): () => Promise<void> {
  const navigate = useNavigate();
  const { refresh } = useMe();
  const { t } = useI18n();
  return async () => {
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
