import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Map, Camera, Search, Clock, Menu, Bell, LogOut, User, Moon, Sun } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuRadioItem,
  DropdownMenuRadioGroup,
} from "@/components/ui/dropdown-menu";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { getVoiceSettings, setVoiceSettings, speak } from '@/lib/voice';

interface NavigationProps {
  activeView: 'map' | 'ar' | 'search' | 'alerts';
  onViewChange: (view: 'map' | 'ar' | 'search' | 'alerts') => void;
}

export const Navigation = ({ activeView, onViewChange }: NavigationProps) => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { preferences, setTheme, setLanguage, setVoiceAssistant, setKioskMode } = useTheme();
  const [notificationCount] = useState(3);

  const handleLogout = async () => {
    await signOut();
    navigate('/auth/login');
  };

  // Voice assistant effect
  useEffect(() => {
    setVoiceSettings({ enabled: preferences.voiceAssistant, language: preferences.language });
    if (preferences.voiceAssistant) {
      speak('Voice assistance enabled', { lang: preferences.language });
    }
  }, [preferences.voiceAssistant]);

  // Voice assistant pointer listener
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (!preferences.voiceAssistant) return;
      try {
        const target = e.target as Element | null;
        if (!target) return;
        const actionable = (target.closest && (target.closest('button, a, [role="button"]'))) as Element | null;
        if (!actionable) return;
        if (actionable.matches && actionable.matches('input, textarea, [contenteditable="true"]')) return;
        const aria = actionable.getAttribute('aria-label');
        const text = (aria && aria.trim()) || (actionable.textContent && actionable.textContent.trim()) || '';
        if (!text) return;
        speak(text, { lang: preferences.language });
      } catch (err) {
        // ignore
      }
    }
    window.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => window.removeEventListener('pointerdown', onPointerDown, { capture: true });
  }, [preferences.voiceAssistant, preferences.language]);

  const navItems = [
    { id: 'map' as const, label: 'Station Map', icon: Map },
    { id: 'ar' as const, label: 'AR Navigate', icon: Camera },
    { id: 'search' as const, label: 'Find Facilities', icon: Search },
    { id: 'alerts' as const, label: 'Alerts', icon: Bell },
  ];

  return (
    <Card className="sticky top-16 z-50 bg-card/95 backdrop-blur-sm border shadow-station">
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-primary">Railway Navigator</h1>
            <p className="text-sm text-muted-foreground">Central Station • Terminal A</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={preferences.voiceAssistant ? "default" : "outline"}
              size="sm"
              onClick={() => setVoiceAssistant(!preferences.voiceAssistant)}
              aria-label="Toggle Voice Assistance"
            >
              {preferences.voiceAssistant ? (
                <span className="flex items-center gap-1"><Sun className="h-4 w-4" /> Voice On</span>
              ) : (
                <span className="flex items-center gap-1"><Moon className="h-4 w-4" /> Voice Off</span>
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Menu className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Options</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Language</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={preferences.language} onValueChange={(v) => setLanguage(v as 'en'|'hi'|'ta'|'kn')}>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="hi">Hindi</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="ta">Tamil</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="kn">Kannada</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={preferences.theme} onValueChange={(v) => setTheme(v as any)}>
                  <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setKioskMode(!preferences.kioskMode)}>
                  <div className="flex items-center justify-between w-full">
                    <span>Kiosk Mode (fullscreen)</span>
                    <span className="text-xs text-muted-foreground">{preferences.kioskMode ? 'Exit' : 'Enter'}</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Account</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate('/profile')}>
                  <User className="h-4 w-4 mr-2" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  <span>Logout ({user?.email})</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            
            return (
              <Button
                key={item.id}
                variant={isActive ? "default" : "ghost"}
                onClick={() => onViewChange(item.id)}
                className={`relative h-auto p-3 flex flex-col gap-2 ${
                  isActive 
                    ? 'bg-primary text-primary-foreground shadow-facility' 
                    : 'hover:bg-accent/10 hover:text-accent'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-medium">{item.label}</span>
                
              </Button>
            );
          })}
        </div>

        {/* Quick Stats */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Next train: 8 min</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span>GPS Active</span>
          </div>
        </div>
      </div>
    </Card>
  );
};