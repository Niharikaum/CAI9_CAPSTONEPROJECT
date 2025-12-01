import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export type ThemeType = 'system' | 'light' | 'dark';
export type LanguageType = 'en' | 'hi' | 'ta' | 'kn';

interface ThemePreferences {
  theme: ThemeType;
  language: LanguageType;
  voiceAssistant: boolean;
  kioskMode: boolean;
}

const DEFAULT_PREFERENCES: ThemePreferences = {
  theme: 'system',
  language: 'en',
  voiceAssistant: false,
  kioskMode: false,
};

interface ThemeContextType {
  preferences: ThemePreferences;
  setTheme: (theme: ThemeType) => void;
  setLanguage: (language: LanguageType) => void;
  setVoiceAssistant: (enabled: boolean) => void;
  setKioskMode: (enabled: boolean) => void;
  updatePreferences: (prefs: Partial<ThemePreferences>) => void;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<ThemePreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);

  // Load preferences from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('theme-preferences');
    if (stored) {
      try {
        setPreferences(JSON.parse(stored));
      } catch (e) {
        setPreferences(DEFAULT_PREFERENCES);
      }
    }
    setLoading(false);
  }, []);

  // Save preferences to localStorage and Supabase when they change
  useEffect(() => {
    localStorage.setItem('theme-preferences', JSON.stringify(preferences));

    // Sync to Supabase if user is authenticated
    if (user) {
      (async () => {
        try {
          await supabase
            .from('profiles')
            .update({
              notification_settings: preferences as any,
              updated_at: new Date().toISOString(),
            })
            .eq('id', user.id)
            .throwOnError();
        } catch (err) {
          console.debug('Failed to sync preferences to profile:', err);
        }
      })();
    }
  }, [preferences, user]);

  // Apply theme to DOM
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else if (preferences.theme === 'light') {
      root.classList.remove('dark');
    } else {
      // system - respect system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }, [preferences.theme]);

  // Apply language
  useEffect(() => {
    document.documentElement.lang = preferences.language;
  }, [preferences.language]);

  // Handle kiosk mode fullscreen
  useEffect(() => {
    if (preferences.kioskMode) {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // ignore fullscreen errors
        });
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          // ignore exit fullscreen errors
        });
      }
    }
  }, [preferences.kioskMode]);

  const setTheme = (theme: ThemeType) => {
    setPreferences((prev) => ({ ...prev, theme }));
  };

  const setLanguage = (language: LanguageType) => {
    setPreferences((prev) => ({ ...prev, language }));
  };

  const setVoiceAssistant = (enabled: boolean) => {
    setPreferences((prev) => ({ ...prev, voiceAssistant: enabled }));
  };

  const setKioskMode = (enabled: boolean) => {
    setPreferences((prev) => ({ ...prev, kioskMode: enabled }));
  };

  const updatePreferences = (prefs: Partial<ThemePreferences>) => {
    setPreferences((prev) => ({ ...prev, ...prefs }));
  };

  return (
    <ThemeContext.Provider
      value={{
        preferences,
        setTheme,
        setLanguage,
        setVoiceAssistant,
        setKioskMode,
        updatePreferences,
        loading,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
