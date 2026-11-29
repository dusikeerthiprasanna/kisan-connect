import React, { useState } from 'react';
import { useStore } from '../services/store';
import { useTranslation } from 'react-i18next';
import { AP_REFERENCE_HUBS, detectCurrentLocationWithAddress } from '../utils/geo';
import {
  User,
  MapPin,
  ArrowUpDown,
  LogOut,
  CalendarDays,
  ShieldCheck,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Check,
  Navigation,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface ProfilePageProps {
  onNavigateToBookings: () => void;
  onNavigateToDashboard: () => void;
  onOpenAuth: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  onNavigateToBookings,
  onNavigateToDashboard,
  onOpenAuth,
}) => {
  const { t, i18n } = useTranslation();
  const {
    currentUser,
    userRole,
    setUserRole,
    userLocation,
    setUserLocation,
    logout,
    bookings,
    theme,
    toggleTheme,
    isOnline,
    pendingSyncCount,
    syncOfflineData,
    isSyncing,
  } = useStore();

  const [isEditingLoc, setIsEditingLoc] = useState(false);
  const [village, setVillage] = useState(userLocation.village);
  const [selectedHub, setSelectedHub] = useState(
    AP_REFERENCE_HUBS.find((h) => h.name === userLocation.village)?.name || AP_REFERENCE_HUBS[0].name
  );
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const currentLang = i18n.resolvedLanguage || i18n.language || 'en';

  if (!currentUser) {
    return (
      <div className="py-20 text-center space-y-4 max-w-sm mx-auto">
        <div className="w-16 h-16 rounded-xl bg-[#EEF2EE] dark:bg-[#1A2620] flex items-center justify-center mx-auto text-[#1E3A2F] dark:text-[#A8BEB1]">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-[#19261E] dark:text-[#E5ECE7]">
          {t('profile.signInTitle')}
        </h2>
        <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
          {t('profile.signInDesc')}
        </p>
        <button
          onClick={onOpenAuth}
          className="px-6 py-2.5 bg-[#1E3A2F] hover:bg-[#162E25] text-white text-xs font-semibold rounded-md shadow-matte-sm transition-colors"
        >
          {t('profile.signInBtn')}
        </button>
      </div>
    );
  }

  const handleSaveLocation = () => {
    const hub = AP_REFERENCE_HUBS.find((h) => h.name === selectedHub) || AP_REFERENCE_HUBS[0];
    setUserLocation({
      lat: hub.lat,
      lng: hub.lng,
      village: village.trim() || hub.name,
      district: hub.district,
    });
    setIsEditingLoc(false);
  };

  const handleDetectGps = async () => {
    setIsDetectingGps(true);
    setGpsError(null);
    try {
      const detected = await detectCurrentLocationWithAddress();
      setUserLocation(detected);
      setVillage(detected.village);
      setIsEditingLoc(false);
    } catch (err: any) {
      setGpsError(err?.message || 'Unable to detect GPS location.');
    } finally {
      setIsDetectingGps(false);
    }
  };

  const handleLangChange = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('kisan_lang', lang);
  };

  return (
    <div className="space-y-6 pb-20 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#19261E] dark:text-[#E5ECE7] tracking-tight">
          {t('profile.title')}
        </h1>
        <p className="text-xs sm:text-sm text-[#5C6E63] dark:text-[#95A69B]">
          {t('profile.subtitle')}
        </p>
      </div>

      {/* Main Profile Info Card */}
      <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-6 shadow-matte-sm space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-lg bg-[#1E3A2F] text-white flex items-center justify-center text-xl font-bold shadow-matte-sm shrink-0">
            {currentUser.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#19261E] dark:text-[#E5ECE7]">
                {currentUser.name}
              </h2>
              <ShieldCheck className="w-4 h-4 text-[#245835]" strokeWidth={2} />
            </div>
            <p className="text-xs text-[#5C6E63] dark:text-[#95A69B] font-mono mt-0.5">
              {currentUser.phone}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-[#5C6E63] dark:text-[#95A69B] mt-0.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {userLocation.village}, {userLocation.district}
              </span>
            </div>
          </div>
        </div>

        {/* Role Toggle Switch */}
        <div className="p-3.5 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold text-[#5C6E63] dark:text-[#95A69B] uppercase block">
              {t('profile.activePortalRole')}
            </span>
            <span className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7]">
              {userRole === 'farmer' ? t('profile.farmerPortal') : t('profile.ownerPortal')}
            </span>
          </div>

          <button
            onClick={() => setUserRole(userRole === 'farmer' ? 'owner' : 'farmer')}
            className="px-3 py-1.5 bg-white dark:bg-[#1A2620] text-[#19261E] dark:text-[#E5ECE7] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-xs font-semibold flex items-center gap-1.5 hover:bg-[#F0F2F0] transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{t('profile.switchRole')}</span>
          </button>
        </div>

        {/* Theme & Language Quick Preferences */}
        <div className="space-y-3 pt-3 border-t border-[#E2E6E2] dark:border-[#233027]">
          <h3 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
            {t('profile.displayConnectivity')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-3 rounded-lg bg-[#F7F9F7] dark:bg-[#151D18] border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between text-left"
            >
              <div>
                <span className="text-[10px] text-[#5C6E63] dark:text-[#95A69B] block">
                  {t('profile.colorTheme')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                  {theme === 'dark' ? t('profile.darkTheme') : t('profile.lightTheme')}
                </span>
              </div>
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[#D2924A]" />
              ) : (
                <Sun className="w-4 h-4 text-[#5C6E63]" />
              )}
            </button>

            {/* Offline Sync State Card */}
            <div className="p-3 rounded-lg bg-[#F7F9F7] dark:bg-[#151D18] border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] text-[#5C6E63] dark:text-[#95A69B] block">
                  {t('profile.networkState')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                  {isOnline ? t('profile.onlineSynced') : t('profile.offlineLocal')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {isOnline && pendingSyncCount > 0 && (
                  <button
                    onClick={syncOfflineData}
                    disabled={isSyncing}
                    className="px-2 py-1 bg-[#1E3A2F] text-white rounded text-[10px] font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{t('offline.syncNow')}</span>
                  </button>
                )}
                {isOnline ? (
                  <Wifi className="w-4 h-4 text-[#245835]" />
                ) : (
                  <WifiOff className="w-4 h-4 text-[#B8762E]" />
                )}
              </div>
            </div>
          </div>

          {/* Language Selector Chips */}
          <div className="pt-2">
            <span className="text-[11px] font-semibold text-[#5C6E63] dark:text-[#95A69B] block mb-1.5">
              {t('profile.appLanguage')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { code: 'en', label: 'English' },
                { code: 'te', label: 'తెలుగు (Telugu)' },
                { code: 'hi', label: 'हिंदी (Hindi)' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLangChange(lang.code)}
                  className={`py-2 px-2 text-center rounded-lg text-xs font-medium border transition-colors ${
                    currentLang.startsWith(lang.code)
                      ? 'bg-[#1E3A2F] text-white border-[#1E3A2F]'
                      : 'bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] border-[#DCE2DC] dark:border-[#27352D] hover:bg-[#F0F2F0]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Location Change */}
        <div className="space-y-2 pt-3 border-t border-[#E2E6E2] dark:border-[#233027]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
              {t('profile.baseLocation')}
            </h3>
            <button
              onClick={() => {
                setVillage(userLocation.village);
                setIsEditingLoc(!isEditingLoc);
                setGpsError(null);
              }}
              className="text-xs font-semibold text-[#1E3A2F] dark:text-[#A8BEB1] hover:underline"
            >
              {isEditingLoc ? t('profile.cancel') : t('profile.changeLocation')}
            </button>
          </div>

          {isEditingLoc ? (
            <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2] dark:border-[#233027] space-y-2.5 text-xs">
              <button
                type="button"
                onClick={handleDetectGps}
                disabled={isDetectingGps}
                className="w-full py-2 bg-[#EEF2EE] dark:bg-[#1E2A23] hover:bg-[#E2E8E2] text-[#1E3A2F] dark:text-[#A8BEB1] border border-[#DCE2DC] dark:border-[#2B3B31] rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                {isDetectingGps ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Navigation className="w-3.5 h-3.5" />
                )}
                <span>{isDetectingGps ? t('location.detecting') : t('profile.detectGps')}</span>
              </button>

              {gpsError && (
                <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-md px-2.5 py-1.5">
                  {gpsError}
                </p>
              )}

              <select
                value={selectedHub}
                onChange={(e) => setSelectedHub(e.target.value)}
                className="w-full p-2 bg-white dark:bg-[#1A2620] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-xs font-medium text-[#19261E] dark:text-[#E5ECE7]"
              >
                {AP_REFERENCE_HUBS.map((h) => (
                  <option key={h.name} value={h.name}>
                    {h.name} ({h.district})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder={t('profile.villagePlaceholder')}
                className="w-full p-2 bg-white dark:bg-[#1A2620] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-xs font-medium text-[#19261E] dark:text-[#E5ECE7]"
              />
              <button
                onClick={handleSaveLocation}
                className="w-full py-2 bg-[#1E3A2F] hover:bg-[#162E25] text-white rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t('profile.saveBaseLocation')}</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
              {t('profile.locationNote', {
                village: userLocation.village,
                district: userLocation.district,
              })}
            </p>
          )}
        </div>

        {/* Quick Nav Links */}
        <div className="space-y-2 pt-3 border-t border-[#E2E6E2] dark:border-[#233027]">
          <button
            onClick={onNavigateToBookings}
            className="w-full p-3 bg-[#F7F9F7] dark:bg-[#151D18] hover:bg-[#EEF2EE] rounded-lg border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] transition-colors"
          >
            <span className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#1E3A2F] dark:text-[#A8BEB1]" />
              <span>{t('profile.viewReservations')}</span>
            </span>
            <span className="font-mono text-[#5C6E63]">({bookings.length})</span>
          </button>

          {userRole === 'owner' && (
            <button
              onClick={onNavigateToDashboard}
              className="w-full p-3 bg-[#F7F9F7] dark:bg-[#151D18] hover:bg-[#EEF2EE] rounded-lg border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B8762E]" />
                <span>{t('profile.ownerDashboardLink')}</span>
              </span>
              <span className="text-[#1E3A2F] dark:text-[#A8BEB1]">{t('profile.openHub')}</span>
            </button>
          )}
        </div>

        {/* Sign Out Button */}
        <div className="pt-2">
          <button
            onClick={logout}
            className="w-full py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('profile.signOut')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
