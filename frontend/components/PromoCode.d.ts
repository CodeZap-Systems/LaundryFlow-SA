import React from 'react';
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
export declare const PromoCodeInput: React.FC<PromoCodeInputProps>;
interface PromoCodeListProps {
    onSelectCode: (code: string) => void;
    loading?: boolean;
}
export declare const PromoCodeList: React.FC<PromoCodeListProps>;
export default PromoCodeInput;
//# sourceMappingURL=PromoCode.d.ts.map