import { useEffect, useReducer } from 'react';
import { enableAlerts, isAudioUnlocked, isSoundEnabled, notifyPermission, playAlert, setSoundEnabled, subscribeAlerts } from './alertSound';

/** Estado do som/avisos para os botões da interface (liga/desliga, ativar, testar). */
export function useAlertPrefs() {
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => subscribeAlerts(force), []);
  return {
    soundOn: isSoundEnabled(),
    unlocked: isAudioUnlocked(),
    permission: notifyPermission(),
    setSoundOn: setSoundEnabled,
    enable: enableAlerts,
    test: () => playAlert({ force: true }),
    testSuccess: () => playAlert({ force: true, kind: 'success' }),
  };
}
