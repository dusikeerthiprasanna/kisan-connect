import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../services/store';
import { EquipmentFilter } from '../components/equipment/EquipmentFilter';
import { EquipmentCard } from '../components/equipment/EquipmentCard';
import { EquipmentMap } from '../components/map/EquipmentMap';
import { FilterOptions, EquipmentCategory } from '../types';
import { calculateDistanceKm, detectCurrentLocationWithAddress } from '../utils/geo';
import {
  LayoutGrid,
  MapPin,
  GitCompare,
  RotateCcw,
  ShieldCheck,
  Star,
  Navigation,
  Loader2,
  X,
} from 'lucide-react';

interface SearchPageProps {
  initialCategory?: EquipmentCategory | 'All';
  initialViewMode?: 'list' | 'map';
  initialSearchQuery?: string;
  onSelectEquipment: (id: string) => void;
  onOpenCompare: () => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialCategory = 'All',
  initialViewMode = 'list',
  initialSearchQuery = '',
  onSelectEquipment,
  onOpenCompare,
}) => {
  const { t } = useTranslation();
  const { equipment, userLocation, setUserLocation, compareList } = useStore();
  const [viewMode, setViewMode] = useState<'list' | 'map'>(initialViewMode);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  const [filters, setFilters] = useState<FilterOptions>({
    searchQuery: initialSearchQuery,
    category: initialCategory,
    maxDistanceKm: 50,
    minPrice: 0,
    maxPrice: 3000,
    minRating: 0,
    sortBy: 'distance',
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      category: initialCategory,
      searchQuery: initialSearchQuery,
    }));
  }, [initialCategory, initialSearchQuery]);

  const handleResetFilters = () => {
    setSelectedOwnerId(null);
    setFilters({
      searchQuery: '',
      category: 'All',
      maxDistanceKm: 50,
      minPrice: 0,
      maxPrice: 3000,
      minRating: 0,
      operatorIncluded: undefined,
      fuelIncluded: undefined,
      selectedDate: undefined,
      sortBy: 'distance',
    });
  };

  const handleUseGps = async () => {
    setIsDetectingGps(true);
    try {
      const detected = await detectCurrentLocationWithAddress();
      setUserLocation(detected);
    } catch {
      // Keep existing userLocation if permission denied
    } finally {
      setIsDetectingGps(false);
    }
  };

  // Nearby verified owners grouped & sorted by distance from userLocation
  const nearbyOwners = useMemo(() => {
    const ownerMap = new Map<
      string,
      {
        ownerId: string;
        ownerName: string;
        ownerRating: number;
        ownerReviewCount: number;
        village: string;
        district: string;
        minDistanceKm: number;
        machineCount: number;
      }
    >();

    equipment.forEach((item) => {
      const dist = calculateDistanceKm(
        userLocation.lat,
        userLocation.lng,
        item.location.lat,
        item.location.lng
      );

      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matchesOwnerOrPlace =
          item.ownerName.toLowerCase().includes(q) ||
          item.location.village.toLowerCase().includes(q) ||
          item.location.district.toLowerCase().includes(q) ||
          (item.location.pincode || '').includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!matchesOwnerOrPlace) return;
      }

      const existing = ownerMap.get(item.ownerId);
      if (!existing) {
        ownerMap.set(item.ownerId, {
          ownerId: item.ownerId,
          ownerName: item.ownerName,
          ownerRating: item.ownerRating,
          ownerReviewCount: item.ownerReviewCount,
          village: item.location.village,
          district: item.location.district,
          minDistanceKm: dist,
          machineCount: 1,
        });
      } else {
        existing.machineCount += 1;
        if (dist < existing.minDistanceKm) {
          existing.minDistanceKm = dist;
          existing.village = item.location.village;
          existing.district = item.location.district;
        }
      }
    });

    return Array.from(ownerMap.values())
      .filter((o) => o.minDistanceKm <= filters.maxDistanceKm)
      .sort((a, b) => a.minDistanceKm - b.minDistanceKm);
  }, [equipment, userLocation, filters.maxDistanceKm, filters.searchQuery]);

  const filteredEquipment = useMemo(() => {
    return equipment
      .filter((item) => {
        if (selectedOwnerId && item.ownerId !== selectedOwnerId) {
          return false;
        }

        if (filters.category !== 'All' && item.category !== filters.category) {
          return false;
        }

        if (filters.searchQuery.trim()) {
          const q = filters.searchQuery.toLowerCase();
          const matchName = item.name.toLowerCase().includes(q);
          const matchCat = item.category.toLowerCase().includes(q);
          const matchBrand = item.brand.toLowerCase().includes(q);
          const matchOwner = item.ownerName.toLowerCase().includes(q);
          const matchVillage = item.location.village.toLowerCase().includes(q);
          const matchDistrict = item.location.district.toLowerCase().includes(q);
          const matchPincode = (item.location.pincode || '').toLowerCase().includes(q);
          if (
            !matchName &&
            !matchCat &&
            !matchBrand &&
            !matchOwner &&
            !matchVillage &&
            !matchDistrict &&
            !matchPincode
          ) {
            return false;
          }
        }

        const dist = calculateDistanceKm(
          userLocation.lat,
          userLocation.lng,
          item.location.lat,
          item.location.lng
        );
        if (dist > filters.maxDistanceKm) {
          return false;
        }

        if (item.pricePerHour > filters.maxPrice) {
          return false;
        }

        if (filters.minRating > 0 && item.ratingAvg < filters.minRating) {
          return false;
        }

        if (filters.operatorIncluded && !item.operatorIncluded) {
          return false;
        }

        if (filters.fuelIncluded && !item.fuelIncluded) {
          return false;
        }

        if (filters.selectedDate && item.blockedDates.includes(filters.selectedDate)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const distA = calculateDistanceKm(userLocation.lat, userLocation.lng, a.location.lat, a.location.lng);
        const distB = calculateDistanceKm(userLocation.lat, userLocation.lng, b.location.lat, b.location.lng);
        if (filters.sortBy === 'distance') return distA - distB;
        if (filters.sortBy === 'price_asc') return a.pricePerHour - b.pricePerHour;
        if (filters.sortBy === 'price_desc') return b.pricePerHour - a.pricePerHour;
        if (filters.sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
        return 0;
      });
  }, [equipment, filters, userLocation, selectedOwnerId]);

  const activeOwner = selectedOwnerId
    ? nearbyOwners.find((o) => o.ownerId === selectedOwnerId) ||
      equipment.find((e) => e.ownerId === selectedOwnerId)
    : null;

  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto">
      {/* Title & View Mode Toggle Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#19261E] dark:text-[#E5ECE7] tracking-tight">
            {t('searchPage.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6E63] dark:text-[#95A69B]">
            {t('searchPage.verifiedAround', {
              count: filteredEquipment.length,
              village: userLocation.village || 'Vijayawada',
            })}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isDetectingGps}
            className="px-3 py-1.5 bg-[#EEF2EE] dark:bg-[#1E2A23] hover:bg-[#E2E8E2] text-[#1E3A2F] dark:text-[#A8BEB1] border border-[#DCE4DC] dark:border-[#27372D] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {isDetectingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span>{isDetectingGps ? t('location.detecting') : t('searchPage.useGpsNearMe')}</span>
          </button>

          {/* List / Map Segmented Control */}
          <div className="flex items-center p-1 bg-[#EEF2EE] dark:bg-[#1A2620] rounded-lg text-xs font-medium self-start sm:self-auto border border-[#DCE4DC] dark:border-[#27372D]">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#25362C] text-[#1E3A2F] dark:text-[#E5ECE7] shadow-matte-sm font-semibold'
                  : 'text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t('searchPage.listView')}</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors ${
                viewMode === 'map'
                  ? 'bg-white dark:bg-[#25362C] text-[#1E3A2F] dark:text-[#E5ECE7] shadow-matte-sm font-semibold'
                  : 'text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t('searchPage.fieldMap')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <EquipmentFilter
        filters={filters}
        onFilterChange={setFilters}
        onResetFilters={handleResetFilters}
        totalResults={filteredEquipment.length}
      />

      {/* Nearby Verified Equipment Owners Strip */}
      {nearbyOwners.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
                {t('searchPage.nearbyOwnersTitle')}
              </h2>
              <p className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                {t('searchPage.nearbyOwnersSubtitle', {
                  village: userLocation.village || 'Vijayawada',
                })}
              </p>
            </div>

            {selectedOwnerId && activeOwner && (
              <button
                type="button"
                onClick={() => setSelectedOwnerId(null)}
                className="px-2.5 py-1 bg-[#1E3A2F] text-white text-xs font-medium rounded-md flex items-center gap-1.5 shadow-matte-sm"
              >
                <span>
                  {t('searchPage.showingOwner', { owner: activeOwner.ownerName })}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
            {nearbyOwners.map((owner) => {
              const isSelected = selectedOwnerId === owner.ownerId;
              return (
                <button
                  key={owner.ownerId}
                  type="button"
                  onClick={() =>
                    setSelectedOwnerId(isSelected ? null : owner.ownerId)
                  }
                  className={`min-w-[220px] max-w-[240px] shrink-0 text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 shadow-matte-sm ${
                    isSelected
                      ? 'bg-[#1E3A2F] text-white border-[#1E3A2F]'
                      : 'bg-white dark:bg-[#171F1A] text-[#19261E] dark:text-[#E5ECE7] border-[#E2E6E2] dark:border-[#233027] hover:border-[#1E3A2F]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-white/15 text-white'
                            : 'bg-[#EEF3EE] dark:bg-[#1E2E24] text-[#1E3A2F] dark:text-[#A8BEB1]'
                        }`}
                      >
                        {owner.ownerName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-semibold truncate">
                            {owner.ownerName}
                          </span>
                          <ShieldCheck
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSelected ? 'text-[#A8BEB1]' : 'text-[#245835]'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[11px] block truncate ${
                            isSelected ? 'text-[#C2D4C7]' : 'text-[#5C6E63] dark:text-[#95A69B]'
                          }`}
                        >
                          {owner.village}, {owner.district}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-current/10">
                    <span className="flex items-center gap-1 font-medium">
                      <MapPin className="w-3 h-3" />
                      <span>{owner.minDistanceKm} km</span>
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      <Star className="w-3 h-3 fill-[#B8762E] text-[#B8762E]" />
                      <span>{owner.ownerRating}</span>
                    </span>
                    <span
                      className={`font-semibold ${
                        isSelected ? 'text-[#D2924A]' : 'text-[#1E3A2F] dark:text-[#A8BEB1]'
                      }`}
                    >
                      {t('searchPage.machinesCount', { count: owner.machineCount })}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Content */}
      {viewMode === 'map' ? (
        <EquipmentMap
          equipmentList={filteredEquipment}
          onSelectEquipment={onSelectEquipment}
          onOpenCompare={onOpenCompare}
        />
      ) : (
        <>
          {filteredEquipment.length === 0 ? (
            <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-12 text-center space-y-3 shadow-matte-sm">
              <div className="w-12 h-12 rounded-lg bg-[#F4F6F4] dark:bg-[#1C2520] flex items-center justify-center mx-auto text-[#5C6E63]">
                <LayoutGrid className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                {t('searchPage.noMatchTitle')}
              </h3>
              <p className="text-xs text-[#5C6E63] dark:text-[#95A69B] max-w-sm mx-auto">
                {t('searchPage.noMatchDesc')}
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-[#1E3A2F] hover:bg-[#162E25] text-white text-xs font-medium rounded-md shadow-matte-sm inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('filters.resetFilters')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredEquipment.map((item) => (
                <EquipmentCard
                  key={item.id}
                  equipment={item}
                  onViewDetails={onSelectEquipment}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Compare Floating Trigger */}
      {compareList.length > 0 && (
        <div className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-30 bg-[#1E3A2F] text-white px-4 py-2.5 rounded-lg shadow-matte-lg flex items-center gap-3 border border-[#2D5443]">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-[#D2924A]" />
            <span className="text-xs font-medium">
              {t('searchPage.selectedCount', { count: compareList.length })}
            </span>
          </div>
          <button
            onClick={onOpenCompare}
            className="px-3 py-1 bg-[#B8762E] hover:bg-[#9E6424] text-white text-xs font-semibold rounded-md shadow-matte-sm transition-colors"
          >
            {t('searchPage.compareNow')}
          </button>
        </div>
      )}
    </div>
  );
};
