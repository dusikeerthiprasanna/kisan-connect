import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../services/store';
import {
  AP_REFERENCE_HUBS,
  detectCurrentLocationWithAddress,
  searchLocations,
} from '../../utils/geo';
import { LocationData } from '../../types';
import {
  X,
  MapPin,
  Navigation,
  Search,
  Loader2,
  Check,
  AlertCircle,
} from 'lucide-react';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const { userLocation, setUserLocation } = useStore();

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUseCurrentLocation = async () => {
    setErrorMsg(null);
    setIsDetecting(true);
    try {
      const detected = await detectCurrentLocationWithAddress();
      setUserLocation(detected);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to detect GPS location.');
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setErrorMsg(null);
    setIsSearching(true);
    try {
      const results = await searchLocations(query);
      setSearchResults(results);
      if (results.length === 0) {
        setErrorMsg('No matching village or pincode found. Try a nearby town or hub.');
      }
    } catch {
      setErrorMsg('Unable to search location right now.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = (loc: LocationData) => {
    setUserLocation(loc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-white dark:bg-[#171F1A] rounded-xl shadow-matte-lg overflow-hidden border border-[#E2E6E2] dark:border-[#233027]"
        role="dialog"
        aria-label={t('location.modalTitle')}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between bg-[#F7F9F7] dark:bg-[#151D18]">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#19261E] dark:text-[#E5ECE7]">
              {t('location.modalTitle')}
            </h2>
            <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
              {t('location.modalSubtitle')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] hover:bg-[#EEF2EE] dark:hover:bg-[#1E2922] rounded-md transition-colors"
            aria-label={t('location.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Active Location Pill */}
          <div className="p-3 rounded-lg bg-[#F7F9F7] dark:bg-[#151D18] border border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-[#1E3A2F] dark:text-[#88C49E] shrink-0" />
              <div className="truncate">
                <span className="text-[10px] uppercase font-semibold text-[#5C6E63] dark:text-[#95A69B] block">
                  {t('location.currentLocation')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                  {userLocation.village}, {userLocation.district}
                  {userLocation.pincode ? ` (${userLocation.pincode})` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Current GPS Location Button */}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isDetecting}
            className="w-full py-2.5 px-4 bg-[#1E3A2F] hover:bg-[#162E25] disabled:opacity-60 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-matte-sm transition-colors flex items-center justify-center gap-2"
          >
            {isDetecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('location.detecting')}</span>
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4" />
                <span>{t('location.useCurrentLocation')}</span>
              </>
            )}
          </button>

          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Manual Village / Pincode Search */}
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6E63]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('location.searchVillagePlaceholder')}
                className="w-full pl-9 pr-3 py-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-xs text-[#19261E] dark:text-[#E5ECE7] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="px-3.5 py-2 bg-[#B8762E] hover:bg-[#9E6424] disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors shrink-0"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : t('location.searchBtn')}
            </button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="space-y-1.5">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.lat}-${res.lng}-${idx}`}
                  type="button"
                  onClick={() => handleSelectLocation(res)}
                  className="w-full p-2.5 rounded-lg bg-[#F7F9F7] dark:bg-[#151D18] hover:bg-[#EEF5F0] dark:hover:bg-[#1F2C24] border border-[#E2E6E2] dark:border-[#233027] text-left flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] block truncate">
                      {res.village}
                    </span>
                    <span className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                      {res.district}
                      {res.pincode ? ` · ${res.pincode}` : ''}
                    </span>
                  </div>
                  <Check className="w-3.5 h-3.5 text-[#1E3A2F] dark:text-[#88C49E] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* Quick Regional Hubs */}
          <div className="pt-2 border-t border-[#E2E6E2] dark:border-[#233027]">
            <span className="block text-[11px] font-semibold text-[#5C6E63] dark:text-[#95A69B] uppercase tracking-wider mb-2">
              {t('location.popularHubs')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {AP_REFERENCE_HUBS.map((hub) => {
                const isSelected = userLocation.village === hub.name;
                return (
                  <button
                    key={hub.name}
                    type="button"
                    onClick={() =>
                      handleSelectLocation({
                        lat: hub.lat,
                        lng: hub.lng,
                        village: hub.name,
                        district: hub.district,
                      })
                    }
                    className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-[#EEF5F0] dark:bg-[#1A2E22] border-[#1E3A2F] text-[#1E3A2F] dark:text-[#A8BEB1] font-semibold'
                        : 'bg-[#F7F9F7] dark:bg-[#151D18] border-[#E2E6E2] dark:border-[#233027] text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F0F2F0]'
                    }`}
                  >
                    <div className="font-semibold truncate">{hub.name}</div>
                    <div className="text-[10px] text-[#5C6E63] dark:text-[#95A69B]">
                      {hub.district}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
