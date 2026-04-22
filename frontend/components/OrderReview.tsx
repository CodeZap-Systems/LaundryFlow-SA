'use client';

import React, { useState } from 'react';

interface OrderReviewComponentProps {
  orderId: string;
  driverId?: string;
  onSubmit: (review: {
    rating: number;
    comment?: string;
    wouldRecommend: boolean;
  }) => Promise<void>;
  onCancel?: () => void;
}

export const OrderReviewComponent: React.FC<OrderReviewComponentProps> = ({
  orderId,
  driverId,
  onSubmit,
  onCancel,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [wouldRecommend, setWouldRecommend] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await onSubmit({
        rating,
        comment: comment || undefined,
        wouldRecommend,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Thank You!</h3>
          <p className="text-gray-600">Your review has been submitted successfully.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl w-full">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Rate Your Order</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Star Rating */}
        <div className="space-y-3">
          <label className="block text-gray-700 font-semibold">
            How would you rate your experience?
          </label>
          <div className="flex gap-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`text-4xl transition-transform hover:scale-110 ${
                  star <= rating ? 'text-yellow-400' : 'text-gray-300'
                }`}
                aria-label={`Rate ${star} stars`}
              >
                ⭐
              </button>
            ))}
          </div>
          <p className="text-sm text-gray-500">
            {rating === 1 && 'Poor - I did not enjoy this experience'}
            {rating === 2 && 'Fair - It was okay but had some issues'}
            {rating === 3 && 'Good - It was a decent experience'}
            {rating === 4 && 'Very Good - I enjoyed this'}
            {rating === 5 && 'Excellent - Outstanding service!'}
          </p>
        </div>

        {/* Comment */}
        <div className="space-y-2">
          <label htmlFor="comment" className="block text-gray-700 font-semibold">
            Additional Comments (Optional)
          </label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share details about your experience..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={4}
            maxLength={500}
          />
          <p className="text-xs text-gray-500">{comment.length}/500 characters</p>
        </div>

        {/* Would Recommend */}
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="recommend"
            checked={wouldRecommend}
            onChange={(e) => setWouldRecommend(e.target.checked)}
            className="w-4 h-4 text-blue-600 cursor-pointer"
          />
          <label htmlFor="recommend" className="text-gray-700">
            I would recommend LaundryFlow to others
          </label>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface ReviewDisplayProps {
  rating: number;
  comment?: string;
  wouldRecommend?: boolean;
  customerName?: string;
  createdAt?: Date;
}

export const ReviewDisplay: React.FC<ReviewDisplayProps> = ({
  rating,
  comment,
  wouldRecommend,
  customerName,
  createdAt,
}) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <span key={star} className={star <= rating ? 'text-yellow-400' : 'text-gray-300'}>
              ⭐
            </span>
          ))}
        </div>
        {createdAt && (
          <p className="text-xs text-gray-500">
            {new Date(createdAt).toLocaleDateString()}
          </p>
        )}
      </div>

      {customerName && (
        <p className="text-sm font-semibold text-gray-800 mb-2">{customerName}</p>
      )}

      {comment && <p className="text-gray-700 mb-3">{comment}</p>}

      {wouldRecommend && (
        <div className="flex gap-2 items-center text-sm text-green-600">
          <span>✓</span>
          <span>Recommends LaundryFlow</span>
        </div>
      )}
    </div>
  );
};

export default OrderReviewComponent;
