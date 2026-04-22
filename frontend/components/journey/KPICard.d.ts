import React from 'react';
interface KPICardProps {
    title?: string;
    label?: string;
    value: string | number | null;
    unit?: string;
    icon?: React.ReactNode | string;
    trend?: {
        value: number;
        direction: 'up' | 'down';
    };
    color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple';
    themeColor?: string;
    format?: 'number' | 'currency' | 'percentage';
    description?: string;
    onClick?: () => void;
}
export default function KPICard({ title, label, value, unit, icon, trend, color, themeColor, format, description, onClick, }: KPICardProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=KPICard.d.ts.map