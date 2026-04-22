'use client';

import React, { useState } from 'react';

export interface PromoCodeResult {
  promoCode: string;
  discountType: string;
  discountValue: number;
  discountAmount: number;
  newTotal: number;
  description?: string;
}

interface PromoCodeInputProps {
  orderAmount: number;
  onApply: (result: PromoCodeResult) => void;
  onRemove?: () => void;
  appliedCode?: PromoCodeResult | null;
  disabled?: boolean;
}

export const PromoCodeInput: React.FC<PromoCodeInputProps> = ({
  orderAmount,
  onApply,
  onRemove,
  appliedCode,
  disabled = false,
}) => {
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [validating, setValidating] = useState(false);

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Please enter a promo code');
      return;
    }

    setError('');
    setValidating(true);
    setLoading(true);

    try {
      const response = await fetch('/api/promo-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.toUpperCase(),
          orderAmount,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Invalid promo code');
      }

      const data = await response.json();
      onApply(data.discount);
      setCode('');
    } catch (err: any) {
      setError(err.message || 'Failed to validate promo code');
    } finally {
      setLoading(false);
      setValidating(false);
    }
  };

  if (appliedCode) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <p className="font-bold text-green-700 flex items-center gap-2">
              <span>✅</span> Promo Code Applied
            </p>
            <p className="text-sm text-green-600 mt-1">
              Code: <span className="font-mono font-bold">{appliedCode.promoCode}</span>
            </p>
            {appliedCode.description && (
              <p className="text-xs text-green-600 mt-1 italic">{appliedCode.description}</p>
            )}
          </div>

          {onRemove && (
            <button
              onClick={onRemove}
              className="text-green-600 hover:text-green-700 font-bold text-lg"
              title="Remove promo code"
            >
              ✕
            </button>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-green-200">
          <div className="flex justify-between text-sm">
            <span className="text-green-700">
              {appliedCode.discountType === 'PERCENTAGE'
                ? `${appliedCode.discountValue}% Discount`
                : `Fixed Discount`}
            </span>
            <span className="font-bold text-green-700">-R{appliedCode.discountAmount}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleValidate} className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter promo code"
          disabled={disabled || loading}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono text-sm"
          maxLength={20}
        />
        <button
          type="submit"
          disabled={disabled || loading || !code.trim()}
          className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
            disabled || loading || !code.trim()
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {loading ? 'Checking...' : 'Apply'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}
    </form>
  );
};

interface PromoCodeListProps {
  onSelectCode: (code: string) => void;
  loading?: boolean;
}

export const PromoCodeList: React.FC<PromoCodeListProps> = ({
  onSelectCode,
  loading = false,
}) => {
  const [codes, setCodes] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(loading);
  const [error, setError] = React.useState<string>('');

  React.useEffect(() => {
    const fetchCodes = async () => {
      try {
        const response = await fetch('/api/promo-codes');
        if (!response.ok) throw new Error('Failed to fetch promo codes');

        const data = await response.json();
        setCodes(data.promoCodes || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCodes();
  }, []);

  if (isLoading) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500">Loading available promo codes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-4">
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  if (codes.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500 text-sm">No promo codes available at the moment</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-gray-600 uppercase">Available Offers</p>
      <div className="grid gap-2">
        {codes.map((promoCode) => (
          <button
            key={promoCode.id}
            onClick={() => onSelectCode(promoCode.code)}
            className="text-left bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 p-3 rounded-lg hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-purple-700">{promoCode.code}</p>
                <p className="text-xs text-gray-600">{promoCode.description}</p>
              </div>
              <span className="bg-purple-600 text-white px-2 py-1 rounded text-xs font-bold">
                {promoCode.discountType === 'PERCENTAGE'
                  ? `${promoCode.discountValue}%`
                  : `R${promoCode.discountValue}`}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PromoCodeInput;
