import { createContext, useContext, type RefObject } from 'react';

/** The element inside the active shell (page, phone canvas, or expanded) that hosts bottom sheets. */
export const SheetHostContext = createContext<RefObject<HTMLDivElement | null> | null>(null);

export function useSheetHost(): RefObject<HTMLDivElement | null> | null {
  return useContext(SheetHostContext);
}
