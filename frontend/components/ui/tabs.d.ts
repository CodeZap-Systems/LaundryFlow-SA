import React from 'react';
interface TabsProps {
    children: React.ReactNode;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    className?: string;
}
export declare function Tabs({ children, defaultValue, onValueChange, className }: TabsProps): import("react/jsx-runtime").JSX.Element;
interface TabsListProps {
    children: React.ReactNode;
    className?: string;
}
export declare function TabsList({ children, className }: TabsListProps): import("react/jsx-runtime").JSX.Element;
interface TabsTriggerProps {
    value: string;
    children: React.ReactNode;
    className?: string;
}
export declare function TabsTrigger({ value, children, className }: TabsTriggerProps): import("react/jsx-runtime").JSX.Element;
interface TabsContentProps {
    value: string;
    children: React.ReactNode;
    className?: string;
}
export declare function TabsContent({ value, children, className }: TabsContentProps): import("react/jsx-runtime").JSX.Element | null;
export {};
//# sourceMappingURL=tabs.d.ts.map