import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
  density: 'standard',
  isCompact: false,
  toggleDensity: () => {},
  setDensity: () => {},
});

const STORAGE_KEY = 'theme';
const DENSITY_STORAGE_KEY = 'ui_density';

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

function getInitialDensity() {
  if (typeof window === 'undefined') return 'standard';
  try {
    const saved = window.localStorage.getItem(DENSITY_STORAGE_KEY);
    if (saved === 'compact' || saved === 'standard') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'standard';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  const [density, setDensityState] = useState(getInitialDensity);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (density === 'compact') {
      root.classList.add('compact');
    } else {
      root.classList.remove('compact');
    }
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // Ignore storage access errors
    }
  }, [density]);

  function setTheme(nextTheme) {
    setThemeState(nextTheme === 'dark' ? 'dark' : 'light');
  }

  function toggleTheme() {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function setDensity(nextDensity) {
    setDensityState(nextDensity === 'compact' ? 'compact' : 'standard');
  }

  function toggleDensity() {
    setDensityState((prev) => (prev === 'compact' ? 'standard' : 'compact'));
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        setTheme,
        density,
        isCompact: density === 'compact',
        toggleDensity,
        setDensity,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export default ThemeContext;
