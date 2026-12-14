import { createContext, useContext, type ReactNode } from 'react';

/**
 * Something every screen shows above its content, e.g. "Brak połączenia". The root layout
 * provides it, so `ui/` stays free of app logic.
 */
export const ScreenBannerContext = createContext<ReactNode>(null);

export function useScreenBanner(): ReactNode {
  return useContext(ScreenBannerContext);
}
