import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../services/store';
import {
  Bell,
  Languages,
  User,
  ArrowUpDown,
  GitCompare,
  MapPin,
  ChevronDown,
  Sun,
  Moon,
} from 'lucide-react';
import { NotificationCenter } from '../common/NotificationCenter';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAuth: () => void;
  onOpenCompare: () => void;
  onOpenLocation: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenCompare,
  onOpenLocation,
}) => {
  const { t, i18n } = useTranslation();
  const {
    currentUser,
    userRole,
    setUserRole,
    notifications,
    compareList,
    userLocation,
    theme,
    toggleTheme,
  } = useStore();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);

  const unreadNotifs = notifications.filter(
    (n) => (!currentUser || n.userId === currentUser.id) && !n.read
  ).length;

  const activeLang = i18n.resolvedLanguage || i18n.language || 'en';

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('kisan_lang', lang);
    setIsLangOpen(false);
  };

  const getLanguageLabel = () => {
    if (activeLang.startsWith('te')) return 'తెలుగు';
    if (activeLang.startsWith('hi')) return 'हिंदी';
    return 'EN';
  };

  const toggleRole = () => {
    const nextRole = userRole === 'farmer' ? 'owner' : 'farmer';
    setUserRole(nextRole);
    if (nextRole === 'owner') {
      onSelectTab('owner-dashboard');
    } else {
      onSelectTab('home');
    }
  };

  const navLinks = [
    { id: 'home', label: t('nav.home') },
    { id: 'explore', label: t('nav.findMachinery') },
    { id: 'map', label: t('nav.fieldMap') },
    { id: 'bookings', label: t('nav.myBookings') },
    { id: 'owner-dashboard', label: t('nav.ownerHub') },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white dark:bg-[#151D18] border-b border-[#E2E6E2] dark:border-[#233027] transition-colors shadow-matte-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[4.5rem] py-2 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4">
          {/* Left: Brand Logo & Desktop Navigation */}
          <div className="flex items-center gap-3 xl:gap-5 min-w-0">
            <button
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-2.5 sm:gap-3 text-left shrink-0 group"
              aria-label="KISAN CONNECT"
            >
              <div className="w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-xl bg-white dark:bg-[#EDF2EE] p-0.5 flex items-center justify-center border border-[#DCE2DC] shadow-matte-sm shrink-0">
                <img
                  src="/images/kisan_connect_emblem_trans.png"
                  alt="KISAN CONNECT"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <span className="text-base sm:text-[17px] font-bold tracking-tight text-[#19261E] dark:text-[#E5ECE7] block leading-tight">
                  {t('appName')}
                </span>
                <span className="text-[11px] font-semibold text-[#5C6E63] dark:text-[#95A69B] uppercase tracking-wider block mt-0.5">
                  {t('tagline')}
                </span>
              </div>
            </button>

            {/* Wide Desktop Navigation Links (xl+) */}
            <nav
              className="hidden xl:flex items-center gap-0.5 min-w-0 overflow-x-auto no-scrollbar"
              aria-label="Desktop Navigation"
            >
              {navLinks.map((item) => {
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectTab(item.id)}
                    className={`px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#EEF3EE] dark:bg-[#202E26] text-[#1E3A2F] dark:text-[#E5ECE7] font-semibold'
                        : 'text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Center-Right: Interactive Location Selector */}
          <button
            type="button"
            onClick={onOpenLocation}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg bg-[#F4F6F4] hover:bg-[#EAEFEA] dark:bg-[#1A241F] dark:hover:bg-[#223029] border border-[#E2E6E2] dark:border-[#26352C] text-[13px] text-[#5C6E63] dark:text-[#95A69B] transition-colors min-w-0 flex-1 sm:flex-initial max-w-[175px] sm:max-w-[200px] shrink sm:shrink-0"
            title={t('location.changeLocation')}
          >
            <MapPin className="w-4 h-4 text-[#1E3A2F] dark:text-[#88C49E] shrink-0" strokeWidth={1.8} />
            <span className="font-medium text-[#19261E] dark:text-[#E5ECE7] truncate">
              {userLocation.village || 'Vijayawada'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
          </button>

          {/* Right: Actions (Compare, Role, Theme, Language, Notifications, Profile) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Compare Counter */}
            {compareList.length > 0 && (
              <button
                onClick={onOpenCompare}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium text-white bg-[#1E3A2F] hover:bg-[#162E25] rounded-lg shadow-matte-sm transition-all whitespace-nowrap"
                title={t('nav.compare')}
              >
                <GitCompare className="w-4 h-4" strokeWidth={1.8} />
                <span className="hidden sm:inline">{t('nav.compare')}</span>
                <span>({compareList.length})</span>
              </button>
            )}

            {/* Role switch toggle */}
            <button
              onClick={toggleRole}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium rounded-lg border border-[#DCE2DC] dark:border-[#2A392F] text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] transition-colors whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#5C6E63] dark:text-[#95A69B]" strokeWidth={1.8} />
              <span>{userRole === 'farmer' ? t('nav.farmerView') : t('nav.ownerHub')}</span>
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7] rounded-lg hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#D2924A]" strokeWidth={1.8} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.8} />
              )}
            </button>

            {/* Language Switcher */}
            <div className="relative">
              <button
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] rounded-lg transition-colors min-h-[38px] whitespace-nowrap"
                aria-label={t('auth.languageLabel')}
              >
                <Languages className="w-4 h-4 text-[#5C6E63] dark:text-[#95A69B]" strokeWidth={1.8} />
                <span>{getLanguageLabel()}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5C6E63]" strokeWidth={1.8} />
              </button>

              {isLangOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-[#171F1A] rounded-lg shadow-matte-lg border border-[#E2E6E2] dark:border-[#233027] py-1 z-50">
                  {[
                    { code: 'en', label: 'English' },
                    { code: 'te', label: 'తెలుగు' },
                    { code: 'hi', label: 'हिंदी' },
                  ].map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`w-full text-left px-3 py-2 text-[13px] ${
                        activeLang.startsWith(lang.code)
                          ? 'font-semibold text-[#1E3A2F] dark:text-[#A8BEB1] bg-[#EEF3EE] dark:bg-[#1F2C24]'
                          : 'text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => setIsNotifOpen(true)}
              className="relative p-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7] rounded-lg hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
              aria-label={t('notifications.title')}
            >
              <Bell className="w-4 h-4" strokeWidth={1.8} />
              {unreadNotifs > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#B8762E]" />
              )}
            </button>

            {/* User Profile Avatar */}
            <button
              onClick={() => onSelectTab('profile')}
              className="w-9 h-9 rounded-lg bg-[#1E3A2F] dark:bg-[#28483B] text-white flex items-center justify-center text-sm font-semibold shadow-matte-sm shrink-0"
              title={t('nav.profile')}
            >
              {currentUser?.name ? (
                currentUser.name.charAt(0).toUpperCase()
              ) : (
                <User className="w-4 h-4 text-white" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {/* Tablet & Compact Desktop Navigation Bar (md to lg) so nav never collides with buttons */}
        <div className="hidden md:flex xl:hidden border-t border-[#E2E6E2]/80 dark:border-[#233027] bg-[#FAFBF9] dark:bg-[#131A16]">
          <nav
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            aria-label="Tablet Navigation"
          >
            {navLinks.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EEF3EE] dark:bg-[#202E26] text-[#1E3A2F] dark:text-[#E5ECE7] font-semibold'
                      : 'text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Notification Center Slide-over */}
      <NotificationCenter
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        onNavigateToBooking={() => {
          onSelectTab(userRole === 'owner' ? 'owner-dashboard' : 'bookings');
        }}
      />
    </>
  );
};
