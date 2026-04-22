import React from 'react';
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
export declare const OrderReviewComponent: React.FC<OrderReviewComponentProps>;
interface ReviewDisplayProps {
    rating: number;
    comment?: string;
    wouldRecommend?: boolean;
    customerName?: string;
    createdAt?: Date;
}
export declare const ReviewDisplay: React.FC<ReviewDisplayProps>;
export default OrderReviewComponent;
//# sourceMappingURL=OrderReview.d.ts.map