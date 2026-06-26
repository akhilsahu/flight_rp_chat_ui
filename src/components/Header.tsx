import { Sparkles, User, LogOut, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { signOut } from '../services/auth';
import { useTheme } from '../contexts/ThemeContext';

interface HeaderProps {
  onOpenDrawer: () => void;
  isLoggedIn?: boolean;
  onOpenLogin?: () => void;
  onOpenProfile?: () => void;
}

export default function Header({
  onOpenDrawer,
  isLoggedIn = false,
  onOpenLogin,
  onOpenProfile,
}: HeaderProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await signOut();
      setShowProfileMenu(false);
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      setIsLoggingOut(false);
    }
  };
  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 text-white shadow-2xl shadow-cyan-500/30 dark:shadow-slate-900/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <button
            onClick={onOpenDrawer}
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 transition-all duration-200 shadow-lg shadow-orange-500/30"
            aria-label="Open AI Hub"
          >
            <Sparkles className="w-5 h-5 text-white" />
          </button>

          <div className="absolute left-1/2 transform -translate-x-1/2">
            <h1 className="text-sm sm:text-base font-medium text-slate-300 dark:text-slate-400 text-center">
              Millions of cheap flights. One simple search.
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 transition-all duration-200"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5 text-white" />
              ) : (
                <Sun className="w-5 h-5 text-white" />
              )}
            </button>

            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 transition-all duration-200 shadow-lg shadow-teal-500/30"
                  aria-label="Profile"
                >
                  <User className="w-5 h-5" />
                </button>
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg py-2 z-50">
                    {onOpenProfile && (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          onOpenProfile();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-left"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </button>
                    )}
                    <button
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className="px-6 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-bold rounded-full transition-all duration-200 shadow-lg shadow-pink-500/40 hover:shadow-xl active:scale-95"
                aria-label="Login"
              >
                LOGIN
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
