import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Globe, LogOut, Menu, Moon, Sun, User, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../lib/api';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleLanguage = async () => {
    const next = i18n.language === 'hi' ? 'en' : 'hi';
    i18n.changeLanguage(next);
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem('ns_lang', next);
    }
    if (user) {
      api.patch('/users/profile', { preferredLanguage: next }).catch(() => {});
    }
  };

  const dashboardPath =
    user?.primaryRole === 'SUPER_ADMIN' || user?.primaryRole === 'DISTRICT_ADMIN'
      ? '/admin/dashboard'
      : user?.primaryRole === 'AUTHORITY'
      ? '/authority/dashboard'
      : '/citizen/dashboard';

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.services') },
    { to: '/districts', label: t('nav.districts') },
    { to: '/know-your-city', label: t('nav.knowYourCity') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--civic-border)] bg-[var(--civic-surface)]/95 backdrop-blur-md">
      {/* Independent Civic Platform Banner */}
      <div className="bg-[#2D1B69] text-white text-[11px] sm:text-xs px-4 py-1.5 text-center font-medium">
        {t('disclaimer')}
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-1.5 sm:gap-3">
        <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0">
          <img
            src="/assets/nagar-setu-logo.png"
            alt="NAGAR SETU Logo"
            className="h-9 sm:h-14 w-auto object-contain drop-shadow-sm"
          />
          <div>
            <div className="font-extrabold text-base sm:text-xl leading-tight tracking-tight">
              <span className="text-[var(--civic-navy)]">NAGAR </span>
              <span className="text-[var(--civic-primary)]">SETU</span>
            </div>
            <div className="text-[10px] font-semibold opacity-75 hidden sm:block max-w-[260px] truncate">
              {t('tagline')}
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--civic-primary)]/15 text-[var(--civic-primary)]'
                    : 'text-[var(--civic-text)] opacity-90 hover:opacity-100 hover:bg-[var(--civic-surface-2)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border border-[var(--civic-border)] bg-[var(--civic-surface-2)] text-[11px] sm:text-xs font-bold whitespace-nowrap hover:border-[var(--civic-primary)] transition"
            title="Switch Language (English / हिन्दी)"
            data-testid="language-switcher"
          >
            <Globe className="w-3.5 h-3.5 text-[var(--civic-teal)]" />
            <span>{i18n.language === 'hi' ? 'EN / हिं' : 'हिन्दी / EN'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 sm:p-2 rounded-full border border-[var(--civic-border)] bg-[var(--civic-surface-2)] hover:border-[var(--civic-primary)] transition"
            aria-label="Toggle color theme"
            data-testid="theme-switcher"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[#2D1B69]" />
            )}
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-civic-primary text-xs shadow-sm"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t('nav.dashboard')}</span>
              </Link>
              <Link
                to={
                  user.primaryRole === 'AUTHORITY'
                    ? '/authority/dashboard?tab=notifications'
                    : user.primaryRole === 'CITIZEN'
                    ? '/citizen/dashboard?tab=notifications'
                    : '/admin/dashboard'
                }
                className="p-2 rounded-full border border-[var(--civic-border)] hover:bg-[var(--civic-surface-2)]"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-full border border-[var(--civic-border)] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full border border-[var(--civic-primary)] text-[var(--civic-primary)] text-xs font-bold hover:bg-[var(--civic-primary)]/10 transition"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full btn-civic-primary text-xs shadow-sm"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg border border-[var(--civic-border)] shrink-0"
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--civic-border)] bg-[var(--civic-surface)] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--civic-surface-2)]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/track"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--civic-surface-2)]"
          >
            {t('nav.track')}
          </Link>
          <div className="pt-2 flex gap-2 border-t border-[var(--civic-border)]">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-full btn-civic-primary text-sm"
                >
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-full border border-red-600 text-red-600 text-sm font-bold"
                >
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-full border border-[var(--civic-primary)] text-[var(--civic-primary)] text-sm font-bold"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-full btn-civic-primary text-sm"
                >
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
