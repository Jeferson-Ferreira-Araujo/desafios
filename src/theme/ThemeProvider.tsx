import { createContext, useContext, type ReactNode } from 'react';
import { lightTheme, type Theme } from './index';

const ThemeContext = createContext<Theme>(lightTheme);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // The app is light-only for now. `darkTheme` is kept in ./index for a future
  // toggle, but the system colour scheme no longer flips it.
  return <ThemeContext.Provider value={lightTheme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
