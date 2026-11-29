import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Booking } from '../../types';
import { useStore } from '../../services/store';
import { Star, X, CheckCircle2 } from 'lucide-react';

interface ReviewModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  booking,
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const { addReview, currentUser } = useStore();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    addReview({
      bookingId: booking.id,
      equipmentId: booking.equipmentId,
      farmerId: currentUser?.id || booking.farmerId,
      farmerName: currentUser?.name || booking.farmerName,
      rating,
      comment: comment.trim(),
    });

    setSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-sm bg-white dark:bg-[#171F1A] rounded-xl shadow-matte-lg overflow-hidden border border-[#E2E6E2] dark:border-[#233027]"
        role="dialog"
        aria-label={t('review.title')}
      >
        <div className="px-5 py-4 border-b border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between bg-[#F7F9F7] dark:bg-[#151D18]">
          <h3 className="text-sm font-semibold text-[#19261E] dark:text-[#E5ECE7]">
            {t('review.title')}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7] rounded-md transition-colors"
            aria-label={t('location.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#245835] mx-auto" />
            <h4 className="text-base font-bold text-[#19261E] dark:text-[#E5ECE7]">
              {t('review.thankYou')}
            </h4>
            <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
              {t('review.thankYouDesc')}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="bg-[#F7F9F7] dark:bg-[#151D18] p-3 rounded-lg border border-[#E2E6E2] dark:border-[#233027]">
              <span className="text-[10px] font-semibold text-[#1E3A2F] dark:text-[#A8BEB1] uppercase tracking-wider block mb-0.5">
                {t('review.equipment')}
              </span>
              <h4 className="text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] line-clamp-1">
                {booking.equipmentName}
              </h4>
              <p className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                {t('review.owner')}: {booking.ownerName}
              </p>
            </div>

            {/* Interactive 5-Star Rating */}
            <div>
              <label className="block text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] mb-2">
                {t('review.overallRating')}
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`${star} Stars`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        (hoverRating || rating) >= star
                          ? 'fill-[#B8762E] text-[#B8762E]'
                          : 'text-[#DCE2DC] dark:text-[#27352D]'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-[#1E3A2F] dark:text-[#A8BEB1] ml-2 font-mono">
                  {rating} / 5
                </span>
              </div>
            </div>

            {/* Comment Area */}
            <div>
              <label className="block text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] mb-1">
                {t('review.experienceNotes')}
              </label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('review.placeholder')}
                className="w-full p-3 text-xs bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-[#19261E] dark:text-[#E5ECE7] placeholder:text-[#87998E] focus:outline-none focus:border-[#1E3A2F]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#B8762E] hover:bg-[#9E6222] text-white rounded-lg text-xs font-semibold shadow-matte-sm transition-colors"
            >
              {t('review.submitBtn')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
