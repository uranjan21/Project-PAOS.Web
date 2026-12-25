import type { ReactNode } from 'react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { GlobalStyles } from './GlobalStyles';
import { buildTheme } from './theme';
import type { Theme } from './theme';

export interface ThemeProviderProps {
  /** The theme to apply. Defaults to a neutral light theme. */
  theme?: Theme;
  /** Inject global styles + CSS reset. Defaults to true. */
  globalStyles?: boolean;
  children: ReactNode;
}

/**
 * Neutral fallback so the package is usable standalone. Applications supply
 * their own palette — the web shell builds one per palette+mode in
 * `@ct/shared/theme/ctTheme`.
 */
const defaultTheme: Theme = buildTheme({
  name: 'default-light',
  mode: 'light',
  color: {
    background: '#f1ebe0', foreground: '#14352a',
    card: '#fbf7ef', cardForeground: '#14352a',
    popover: '#fbf7ef', popoverForeground: '#14352a',
    muted: '#ebe3d4', mutedForeground: '#59665d',
    primary: '#e6ac3f', primaryForeground: '#2c2108', primaryHover: '#d19a2f',
    accent: '#e6ac3f', accentForeground: '#2c2108',
    destructive: '#a94028', destructiveForeground: '#ffffff',
    success: '#2f6b47', successForeground: '#ffffff',
    warning: '#d98b3a', warningForeground: '#2c2108',
    info: '#2c5f8f', infoForeground: '#ffffff',
    border: '#e4d9c6', input: '#d8cbb4', ring: '#154638',
    overlay: 'rgba(20,30,24,0.4)',
    subtle: '#e8dfcf', primaryText: '#2f6b47', accentText: '#7d560e', warningText: '#7d560e',
    sage: '#e3eadb', sageText: '#2f6b47', goldSoft: '#f5e2b4',
    primaryDeep: '#154638', heroEnd: '#0f3a2d', heroForeground: '#ffffff', heroMuted: 'rgba(255,255,255,0.7)',
    sheet: '#fbf7ef', tabBar: '#fbf7ef', iconAccent: '#dc9d2c',
  },
});

/**
 * Wraps styled-components ThemeProvider, injects GlobalStyles, and provides
 * the semantic theme to every component in this package.
 */
export function ThemeProvider({
  theme = defaultTheme,
  globalStyles = true,
  children,
}: ThemeProviderProps) {
  return (
    <StyledThemeProvider theme={theme}>
      {globalStyles && <GlobalStyles />}
      {children}
    </StyledThemeProvider>
  );
}
