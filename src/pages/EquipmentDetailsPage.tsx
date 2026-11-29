import React, { useState } from 'react';
import { useStore } from '../services/store';
import { useTranslation } from 'react-i18next';
import { calculateDistanceKm } from '../utils/geo';
import { formatDateIndian } from '../utils/date';
import { BookingModal } from '../components/booking/BookingModal';
import { BookingCalendar } from '../components/booking/BookingCalendar';
import {
  ArrowLeft,
  Star,
  MapPin,
  ShieldCheck,
  Phone,
  MessageCircle,
  Share2,
  Heart,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  GitCompare,
  MessageSquarePlus,
} from 'lucide-react';

interface EquipmentDetailsPageProps {
  equipmentId: string;
  onBack: () => void;
  onBookingComplete: (bookingId: string) => void;
  onSelectEquipment?: (id: string) => void;
  onOpenCompare?: () => void;
}

export const EquipmentDetailsPage: React.FC<EquipmentDetailsPageProps> = ({
  equipmentId,
  onBack,
  onBookingComplete,
  onSelectEquipment,
  onOpenCompare,
}) => {
  const { t } = useTranslation();
  const {
    equipment,
    reviews,
    userLocation,
    savedEquipmentIds,
    toggleBookmark,
    compareList,
    toggleCompare,
    setCompareItems,
    addReview,
    currentUser,
  } = useStore();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  const [selectedStart, setSelectedStart] = useState('');
  const [selectedEnd, setSelectedEnd] = useState('');

  // Inline review composer state
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [showAllReviews, setShowAllReviews] = useState(false);

  const item = equipment.find((eq) => eq.id === equipmentId);

  if (!item) {
    return (
      <div className="py-20 text-center space-y-4 max-w-7xl mx-auto px-4">
        <h2 className="text-xl font-bold text-[#19261E] dark:text-[#E5ECE7]">
          {t('details.notFound')}
        </h2>
        <button
          onClick={onBack}
          className="px-5 py-2.5 bg-[#1E3A2F] text-white rounded-md text-xs font-semibold"
        >
          {t('details.backToCatalog')}
        </button>
      </div>
    );
  }

  const distance = calculateDistanceKm(
    userLocation.lat,
    userLocation.lng,
    item.location.lat,
    item.location.lng
  );

  const itemReviews = reviews.filter((r) => r.equipmentId === item.id);
  const visibleReviews = showAllReviews ? itemReviews : itemReviews.slice(0, 3);
  const isBookmarked = savedEquipmentIds.includes(item.id);
  const isCompared = compareList.includes(item.id);

  // Nearby same-category peers for price comparison
  const similarPeers = equipment
    .filter((eq) => eq.id !== item.id && eq.category === item.category)
    .map((eq) => ({
      eq,
      dist: calculateDistanceKm(
        userLocation.lat,
        userLocation.lng,
        eq.location.lat,
        eq.location.lng
      ),
    }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);

  // Star breakdown combining actual reviews and historical rating distribution
  const totalRatings = Math.max(item.ratingCount, itemReviews.length, 1);
  const baseDistribution = {
    5: itemReviews.filter((r) => r.rating === 5).length,
    4: itemReviews.filter((r) => r.rating === 4).length,
    3: itemReviews.filter((r) => r.rating === 3).length,
    2: itemReviews.filter((r) => r.rating === 2).length,
    1: itemReviews.filter((r) => r.rating === 1).length,
  };
  const remainingHistorical = Math.max(0, totalRatings - itemReviews.length);
  const ratingCounts = {
    5: baseDistribution[5] + Math.round(remainingHistorical * (item.ratingAvg >= 4.7 ? 0.78 : 0.6)),
    4: baseDistribution[4] + Math.round(remainingHistorical * (item.ratingAvg >= 4.7 ? 0.18 : 0.3)),
    3: baseDistribution[3] + Math.max(0, remainingHistorical - Math.round(remainingHistorical * (item.ratingAvg >= 4.7 ? 0.78 : 0.6)) - Math.round(remainingHistorical * (item.ratingAvg >= 4.7 ? 0.18 : 0.3))),
    2: baseDistribution[2],
    1: baseDistribution[1],
  };

  const handleCompareWithPeers = () => {
    const idsToCompare = [item.id, ...similarPeers.slice(0, 2).map((p) => p.eq.id)];
    setCompareItems(idsToCompare);
    onOpenCompare?.();
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;

    addReview({
      bookingId: `direct-${Date.now()}`,
      equipmentId: item.id,
      farmerId: currentUser?.id || 'farmer-001',
      farmerName: currentUser?.name || 'Kisan Member',
      rating: reviewRating,
      comment: reviewComment.trim(),
    });

    setReviewComment('');
    setReviewRating(5);
    setIsWritingReview(false);
  };

  return (
    <div className="space-y-6 pb-28 max-w-7xl mx-auto">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2 -ml-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7] rounded-md transition-colors flex items-center gap-1.5 font-medium text-xs sm:text-sm"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
          <span>{t('details.backToCatalog')}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleCompare(item.id)}
            className={`px-3 py-2 rounded-md text-xs font-medium border shadow-matte-sm transition-colors flex items-center gap-1.5 ${
              isCompared
                ? 'bg-[#1E3A2F] text-white border-[#1E3A2F]'
                : 'bg-white dark:bg-[#171F1A] text-[#5C6E63] hover:text-[#19261E] border-[#E2E6E2] dark:border-[#233027]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>{isCompared ? t('equipmentCard.compared') : t('equipmentCard.compare')}</span>
          </button>

          <button
            onClick={() => toggleBookmark(item.id)}
            className="p-2 bg-white dark:bg-[#171F1A] border border-[#E2E6E2] dark:border-[#233027] rounded-md text-[#5C6E63] hover:text-rose-500 shadow-matte-sm transition-colors"
            aria-label="Save machinery"
          >
            <Heart
              className={`w-4 h-4 ${isBookmarked ? 'fill-rose-500 text-rose-500' : 'stroke-[1.8]'}`}
            />
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator
                  .share({
                    title: item.name,
                    text: `Rent ${item.name} on KISAN CONNECT for Rs ${item.pricePerHour}/hr`,
                    url: window.location.href,
                  })
                  .catch(() => {});
              }
            }}
            className="p-2 bg-white dark:bg-[#171F1A] border border-[#E2E6E2] dark:border-[#233027] rounded-md text-[#5C6E63] hover:text-[#19261E] shadow-matte-sm transition-colors"
            aria-label="Share"
          >
            <Share2 className="w-4 h-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Responsive 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Photo Gallery */}
          <div className="relative aspect-[16/10] sm:aspect-[16/9] rounded-xl overflow-hidden bg-[#F2F5F2] dark:bg-[#1C2620] border border-[#E2E6E2] dark:border-[#233027] shadow-matte-sm">
            <img
              src={item.images[activePhotoIdx] || item.images[0]}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />

            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="bg-white/90 dark:bg-[#171F1A]/90 backdrop-blur-xs px-3 py-1 rounded-md text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] border border-[#E2E6E2]/80 dark:border-[#233027] shadow-matte-sm">
                {t(`categories.${item.category}`)}
              </span>

              <span className="bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-1 rounded-md flex items-center gap-1">
                <MapPin className="w-3 h-3 text-white" />
                <span>{t('equipmentCard.kmAway', { km: distance })}</span>
              </span>
            </div>

            {item.images.length > 1 && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-xs p-1 rounded-md text-white text-xs">
                <button
                  onClick={() => setActivePhotoIdx((p) => (p > 0 ? p - 1 : item.images.length - 1))}
                  className="p-1 hover:bg-white/20 rounded"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1 font-mono text-[11px]">
                  {activePhotoIdx + 1}/{item.images.length}
                </span>
                <button
                  onClick={() => setActivePhotoIdx((p) => (p < item.images.length - 1 ? p + 1 : 0))}
                  className="p-1 hover:bg-white/20 rounded"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Machine Info & Owner Card */}
          <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-5 sm:p-6 shadow-matte-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#19261E] dark:text-[#E5ECE7] tracking-tight leading-snug">
                  {item.name}
                </h1>
                <div className="flex items-center gap-1.5 text-xs text-[#5C6E63] dark:text-[#95A69B] mt-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    {item.location.village}, {item.location.district} ·{' '}
                    {t('details.fromYourFarm', { km: distance })}
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="flex items-baseline sm:justify-end">
                  <span className="text-2xl font-bold text-[#1E3A2F] dark:text-[#A8BEB1] tracking-tight">
                    Rs {item.pricePerHour}
                  </span>
                  <span className="text-xs text-[#5C6E63] dark:text-[#95A69B] ml-1">
                    {t('equipmentCard.perHr')}
                  </span>
                </div>
                <span className="text-xs text-[#5C6E63] dark:text-[#95A69B] block">
                  Rs {item.pricePerDay} {t('details.dayShift')}
                </span>
              </div>
            </div>

            {/* Verified Owner Row */}
            <div className="pt-4 border-t border-[#E2E6E2] dark:border-[#233027] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#1E3A2F] text-white flex items-center justify-center font-semibold text-sm shadow-matte-sm">
                  {item.ownerName.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                    <span>{item.ownerName}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#245835] dark:text-[#88C49E]" strokeWidth={2} />
                    <span className="text-[10px] text-[#245835] dark:text-[#88C49E] font-medium bg-[#EEF5F0] dark:bg-[#1A2E22] px-1.5 py-0.5 rounded">
                      {t('details.verifiedOwner')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#5C6E63] dark:text-[#95A69B] mt-0.5">
                    <Star className="w-3 h-3 fill-[#B8762E] text-[#B8762E]" />
                    <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                      {item.ownerRating}
                    </span>
                    <span>{t('details.completedJobs', { count: item.ownerReviewCount })}</span>
                  </div>
                </div>
              </div>

              {/* Owner Quick Connect */}
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${item.ownerPhone}`}
                  className="px-3.5 py-2 bg-[#F4F6F4] dark:bg-[#1C2520] hover:bg-[#EAEAEA] text-[#19261E] dark:text-[#E5ECE7] rounded-md text-xs font-medium border border-[#DCE2DC] dark:border-[#27352D] transition-colors flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#5C6E63]" strokeWidth={1.8} />
                  <span>{t('details.callOwner')}</span>
                </a>
                <a
                  href={`https://wa.me/${item.ownerPhone.replace(/\D/g, '')}?text=Hi%20${item.ownerName},%20interested%20in%20renting%20${encodeURIComponent(item.name)}%20via%20KISAN%20CONNECT`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-[#F4F6F4] dark:bg-[#1C2520] hover:bg-[#EAEAEA] text-[#19261E] dark:text-[#E5ECE7] rounded-md text-xs font-medium border border-[#DCE2DC] dark:border-[#27352D] transition-colors flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#5C6E63]" strokeWidth={1.8} />
                  <span>{t('details.whatsapp')}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Key Specifications Grid */}
          <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-5 sm:p-6 shadow-matte-sm space-y-4">
            <h3 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
              {t('details.techSpecs')}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027]">
                <span className="text-[#5C6E63] dark:text-[#95A69B] block text-[10px]">
                  {t('details.powerRating')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] mt-0.5 block">
                  {item.specs.hp
                    ? t('details.hpEngine', { hp: item.specs.hp })
                    : t('details.standardTorque')}
                </span>
              </div>

              <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027]">
                <span className="text-[#5C6E63] dark:text-[#95A69B] block text-[10px]">
                  {t('details.fuelTerms')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] mt-0.5 block">
                  {item.fuelIncluded ? t('details.dieselIncluded') : t('details.fuelExtra')}
                </span>
              </div>

              <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027]">
                <span className="text-[#5C6E63] dark:text-[#95A69B] block text-[10px]">
                  {t('details.operatorLabel')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] mt-0.5 block">
                  {item.operatorIncluded ? t('details.expertOperator') : t('details.selfDrive')}
                </span>
              </div>

              <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027]">
                <span className="text-[#5C6E63] dark:text-[#95A69B] block text-[10px]">
                  {t('details.modelYear')}
                </span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] mt-0.5 block">
                  {item.brand} ({item.specs.modelYear || 2024})
                </span>
              </div>
            </div>

            <div className="pt-2">
              <h4 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] mb-1">
                {t('details.descScope')}
              </h4>
              <p className="text-xs text-[#5C6E63] dark:text-[#95A69B] leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>

          {/* Price Comparison with Nearby Same-Category Equipment */}
          {similarPeers.length > 0 && (
            <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-5 sm:p-6 shadow-matte-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
                    {t('details.priceComparisonTitle', {
                      category: t(`categories.${item.category}`),
                    })}
                  </h3>
                  <p className="text-xs text-[#5C6E63] dark:text-[#95A69B] mt-0.5">
                    {t('details.priceComparisonSubtitle')}
                  </p>
                </div>

                {onOpenCompare && (
                  <button
                    onClick={handleCompareWithPeers}
                    className="px-3 py-1.5 bg-[#1E3A2F] hover:bg-[#162E25] text-white text-xs font-semibold rounded-md shadow-matte-sm flex items-center gap-1.5 self-start sm:self-auto transition-colors"
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>{t('details.compareSideBySide')}</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#E2E6E2]/80 dark:divide-[#233027] text-xs">
                {/* Current Machine Row */}
                <div className="py-2.5 px-3 bg-[#EEF3EE]/70 dark:bg-[#1F2C24]/60 rounded-lg flex items-center justify-between gap-3 mb-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] truncate">
                        {item.name}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#1E3A2F] text-white rounded">
                        {t('details.currentMachine')}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                      {item.ownerName} · {item.location.village} · {distance} km · ★ {item.ratingAvg}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold font-mono text-[#1E3A2F] dark:text-[#A8BEB1] block">
                      Rs {item.pricePerHour}{t('equipmentCard.perHr')}
                    </span>
                    <span className="text-[10px] font-mono text-[#5C6E63] dark:text-[#95A69B]">
                      Rs {item.pricePerDay}{t('equipmentCard.perDay')}
                    </span>
                  </div>
                </div>

                {/* Nearby Peers */}
                {similarPeers.map(({ eq: peer, dist: peerDist }) => {
                  const diff = peer.pricePerHour - item.pricePerHour;
                  return (
                    <div
                      key={peer.id}
                      onClick={() => onSelectEquipment?.(peer.id)}
                      className="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-[#F7F9F7] dark:hover:bg-[#1E2922] rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] truncate">
                            {peer.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                              diff < 0
                                ? 'bg-[#EEF5F0] text-[#245835] dark:bg-[#1A2E22] dark:text-[#97D2AC]'
                                : diff > 0
                                ? 'bg-[#FAF4EB] text-[#785623] dark:bg-[#282114] dark:text-[#E2B67C]'
                                : 'bg-[#F2F4F2] text-[#5C6E63] dark:bg-[#1C2520] dark:text-[#95A69B]'
                            }`}
                          >
                            {diff < 0
                              ? t('details.cheaperBy', { amount: Math.abs(diff) })
                              : diff > 0
                              ? t('details.higherBy', { amount: diff })
                              : t('details.sameRate')}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                          {peer.ownerName} · {peer.location.village} · {peerDist} km · ★ {peer.ratingAvg}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-bold font-mono text-[#19261E] dark:text-[#E5ECE7] block">
                          Rs {peer.pricePerHour}{t('equipmentCard.perHr')}
                        </span>
                        <span className="text-[10px] font-mono text-[#5C6E63] dark:text-[#95A69B]">
                          Rs {peer.pricePerDay}{t('equipmentCard.perDay')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reviews & Ratings Section */}
          <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-5 sm:p-6 shadow-matte-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
                  {t('details.farmerReviews', { count: item.ratingCount })}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 font-semibold text-xs text-[#19261E] dark:text-[#E5ECE7]">
                  <Star className="w-3.5 h-3.5 fill-[#B8762E] text-[#B8762E]" />
                  <span>{item.ratingAvg} / 5.0</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWritingReview(!isWritingReview)}
                  className="px-2.5 py-1 bg-[#F7F9F7] dark:bg-[#151D18] hover:bg-[#EEF2EE] text-[#1E3A2F] dark:text-[#A8BEB1] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>{t('details.writeReview')}</span>
                </button>
              </div>
            </div>

            {/* Rating Distribution Bars */}
            <div className="space-y-1.5 text-xs text-[#5C6E63] dark:text-[#95A69B] max-w-sm">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = (ratingCounts as any)[stars] || 0;
                const pct = Math.min(100, Math.round((count / totalRatings) * 100));
                return (
                  <div key={stars} className="flex items-center gap-2">
                    <span className="w-6 font-mono text-[11px]">{stars} ★</span>
                    <div className="flex-1 h-1.5 bg-[#EEF2EE] dark:bg-[#202E26] rounded-full overflow-hidden">
                      <div className="h-full bg-[#B8762E] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 font-mono text-[10px] text-right">{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Inline Write Review Form */}
            {isWritingReview && (
              <form
                onSubmit={handleReviewSubmit}
                className="p-4 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#DCE2DC] dark:border-[#27352D] space-y-3 animate-in fade-in duration-150"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                    {t('details.yourRating')}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5"
                        aria-label={`${star} Stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            reviewRating >= star
                              ? 'fill-[#B8762E] text-[#B8762E]'
                              : 'text-[#DCE2DC] dark:text-[#27352D]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={t('details.reviewPlaceholder')}
                  className="w-full p-2.5 text-xs bg-white dark:bg-[#1A241F] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-[#19261E] dark:text-[#E5ECE7] placeholder:text-[#87998E] focus:outline-none"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsWritingReview(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#5C6E63] hover:text-[#19261E]"
                  >
                    {t('profile.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#B8762E] hover:bg-[#9E6424] text-white text-xs font-semibold rounded-md shadow-matte-sm"
                  >
                    {t('details.submitReview')}
                  </button>
                </div>
              </form>
            )}

            {/* Written Farmer Reviews List */}
            {itemReviews.length === 0 ? (
              <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
                {t('details.noReviewsYet')}
              </p>
            ) : (
              <div className="space-y-2.5">
                {visibleReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3.5 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                          {rev.farmerName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#B8762E]">
                          <Star className="w-3 h-3 fill-[#B8762E] text-[#B8762E]" />
                          <span>{rev.rating}.0</span>
                        </span>
                      </div>
                      <span className="text-[10px] text-[#5C6E63] dark:text-[#95A69B] font-normal">
                        {formatDateIndian(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-[#5C6E63] dark:text-[#95A69B] italic">"{rev.comment}"</p>
                  </div>
                ))}

                {itemReviews.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews(!showAllReviews)}
                    className="text-xs font-semibold text-[#1E3A2F] dark:text-[#A8BEB1] hover:underline"
                  >
                    {showAllReviews
                      ? t('details.showLessReviews')
                      : t('details.showAllReviews', { count: itemReviews.length })}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-5 shadow-matte-sm space-y-4 lg:sticky lg:top-24">
            <div>
              <h3 className="text-base font-bold text-[#19261E] dark:text-[#E5ECE7] tracking-tight">
                {t('details.reserveEquipment')}
              </h3>
              <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">{t('details.tokenNotice')}</p>
            </div>

            <div className="p-3 bg-[#F7F9F7] dark:bg-[#151D18] rounded-lg border border-[#E2E6E2]/80 dark:border-[#233027] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#5C6E63] dark:text-[#95A69B]">{t('details.hourlyRate')}</span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                  Rs {item.pricePerHour} {t('equipmentCard.perHr')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6E63] dark:text-[#95A69B]">{t('details.fullDay')}</span>
                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7]">
                  Rs {item.pricePerDay} {t('equipmentCard.perDay')}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[#E2E6E2] dark:border-[#233027]">
                <span className="text-[#5C6E63] dark:text-[#95A69B]">{t('details.operatorLabel')}</span>
                <span className="font-medium text-[#19261E] dark:text-[#E5ECE7]">
                  {item.operatorIncluded ? t('details.includedFree') : t('details.selfDrive')}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] block">
                {t('details.selectDatesOverlaps')}
              </label>
              <BookingCalendar
                blockedDates={item.blockedDates}
                startDate={selectedStart}
                endDate={selectedEnd}
                onSelectRange={(s, e) => {
                  setSelectedStart(s);
                  setSelectedEnd(e);
                }}
              />
            </div>

            <button
              onClick={() => setIsBookingModalOpen(true)}
              className="w-full py-3 bg-[#1E3A2F] hover:bg-[#162E25] text-white text-xs font-semibold rounded-lg shadow-matte-sm transition-colors flex items-center justify-center gap-2"
            >
              <span>{t('details.continueReservation')}</span>
            </button>

            <div className="space-y-1 text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-[#245835]" />
                <span>{t('details.zeroCharge')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-[#245835]" />
                <span>{t('details.directCoord')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#171F1A]/95 backdrop-blur-md border-t border-[#E2E6E2] dark:border-[#233027] p-3.5 shadow-matte-lg">
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] text-[#5C6E63] dark:text-[#95A69B] uppercase font-semibold block">
              {t('details.estimatedRate')}
            </span>
            <div className="flex items-baseline">
              <span className="text-lg font-bold text-[#1E3A2F] dark:text-[#A8BEB1]">
                Rs {item.pricePerHour}
              </span>
              <span className="text-xs text-[#5C6E63] dark:text-[#95A69B] ml-1">
                {t('equipmentCard.perHr')}
              </span>
              <span className="text-xs text-[#5C6E63] dark:text-[#95A69B] mx-1.5">·</span>
              <span className="text-xs font-medium text-[#19261E] dark:text-[#E5ECE7]">
                Rs {item.pricePerDay}
                {t('equipmentCard.perDay')}
              </span>
            </div>
          </div>

          <button
            onClick={() => setIsBookingModalOpen(true)}
            className="px-5 py-2.5 bg-[#1E3A2F] hover:bg-[#162E25] text-white text-xs font-semibold rounded-md shadow-matte-sm transition-colors"
          >
            {t('details.requestBooking')}
          </button>
        </div>
      </div>

      {/* Booking Checkout Modal */}
      <BookingModal
        equipment={item}
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onBookingComplete={onBookingComplete}
      />
    </div>
  );
};
