import React from 'react';
interface SelectProps {
    value?: string | number;
    onValueChange?: (value: string) => void;
    children: React.ReactNode;
    disabled?: boolean;
}
export declare function Select({ value, onValueChange, children, disabled, }: SelectProps): import("react/jsx-runtime").JSX.Element;
interface SelectTriggerProps {
    children: React.ReactNode;
    className?: string;
}
export declare function SelectTrigger({ children, className }: SelectTriggerProps): import("react/jsx-runtime").JSX.Element;
interface SelectValueProps {
    placeholder?: string;
}
export declare function SelectValue({ placeholder }: SelectValueProps): import("react/jsx-runtime").JSX.Element;
interface SelectContentProps {
    children: React.ReactNode;
    className?: string;
}
export declare function SelectContent({ children, className }: SelectContentProps): import("react/jsx-runtime").JSX.Element | null;
interface SelectItemProps {
    value: string | number;
    children: React.ReactNode;
}
export declare function SelectItem({ value, children }: SelectItemProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=select.d.ts.map