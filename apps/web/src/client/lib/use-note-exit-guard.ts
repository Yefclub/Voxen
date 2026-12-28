import { useContext, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { SignOutGuardContext } from './use-sign-out';

interface NoteExit {
  noteId: string;
  dirty: boolean;
  saving: boolean;
  failed: boolean;
  save: () => Promise<boolean>;
}

function focusRecovery(): void {
  document.querySelector<HTMLElement>('[data-note-editor-toolbar]')?.focus();
}

/** An unsuccessful write cancels the original navigation, including Back.
 * Retrying should save in place, not send the user away unexpectedly. */
export function useNoteExitGuard({ noteId, dirty, saving, failed, save }: NoteExit): void {
  const signOut = useContext(SignOutGuardContext);
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) => {
    if (!dirty || nextLocation.pathname === currentLocation.pathname) return false;
    // Never retain private content on a revoked session, or try to re-save a
    // note after its confirmed deletion (including deletion of its parent).
    if (nextLocation.pathname === '/entrar' || nextLocation.pathname === '/pendente') return false;
    return !(
      historyAction === 'REPLACE' &&
      nextLocation.pathname === '/notas' &&
      nextLocation.state?.deletedNoteId === noteId
    );
  });

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (!dirty) {
      blocker.proceed();
    } else if (failed) {
      blocker.reset();
      focusRecovery();
    } else if (!saving) {
      void save();
    }
  }, [blocker, dirty, saving, failed, save]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', beforeUnload);
    if (signOut) {
      signOut.current = async () => {
        if (!failed && (await save())) return true;
        focusRecovery();
        return false;
      };
    }
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      if (signOut) signOut.current = null;
    };
  }, [dirty, failed, save, signOut]);
}
