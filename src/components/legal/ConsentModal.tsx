import { useState } from 'react';

import AppleTermsDialog from './AppleTermsDialog';
import { acceptRequiredConsents } from '../../lib/consents';

interface ConsentModalProps {
  isOpen: boolean;
  userId: string;
  onAccepted: () => void | Promise<void>;
  /** Tocar em "cancelar" (ou Esc). */
  onClose?: () => void;
  /** Mostra a opção de novidades (padrão: sim). */
  showMarketing?: boolean;
  /** Mantidos por compatibilidade; o balão usa sempre o mesmo texto. */
  title?: string;
  description?: string;
}

/** Aceite dos termos e da política para quem já tem conta (ex.: primeiro acesso pelo Google). */
export function ConsentModal({ isOpen, userId, onAccepted, onClose, showMarketing = true }: ConsentModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const accept = async ({ marketing }: { marketing: boolean }) => {
    if (!userId) return;
    setBusy(true);
    setError('');
    const res = await acceptRequiredConsents(userId, { marketing });
    setBusy(false);
    if (!res.ok) {
      setError('não foi possível registrar o aceite. tente de novo.');
      return;
    }
    await onAccepted();
  };

  return <AppleTermsDialog open={isOpen} onAccept={accept} onCancel={onClose || (() => undefined)} busy={busy} error={error} showMarketing={showMarketing} />;
}
