import React, { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextValue {
  isDark: boolean;
  toggleDark: () => void;
  isGlass: boolean;
  toggleGlass: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('taskflow-theme');
    return saved === 'dark';
  });

  const [isGlass, setIsGlass] = useState<boolean>(() => {
    const saved = localStorage.getItem('taskflow-glass');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('taskflow-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('taskflow-theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('taskflow-glass', String(isGlass));
  }, [isGlass]);

  const toggleDark = () => setIsDark((prev) => !prev);
  const toggleGlass = () => setIsGlass((prev) => !prev);

  return (
    <ThemeContext.Provider value={{ isDark, toggleDark, isGlass, toggleGlass }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
