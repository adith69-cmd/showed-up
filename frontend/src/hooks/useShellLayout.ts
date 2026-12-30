import { createContext, useContext } from 'react';
import type { ShellLayout } from '../lib/shellLayout';

export const ShellLayoutContext = createContext<ShellLayout>('mobile');

/** Lets pages adapt to the shell (e.g. 2-col cards only in expanded desktop). */
export function useShellLayout(): ShellLayout {
  return useContext(ShellLayoutContext);
}
