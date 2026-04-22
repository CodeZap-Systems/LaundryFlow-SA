import React from "react";
interface DialogProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children: React.ReactNode;
}
export declare function Dialog({ open, onOpenChange, children }: DialogProps): import("react/jsx-runtime").JSX.Element;
interface DialogTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
}
export declare function DialogTrigger({ children, ...props }: DialogTriggerProps): import("react/jsx-runtime").JSX.Element;
interface DialogContentProps {
    children: React.ReactNode;
    className?: string;
}
export declare function DialogContent({ children, className, }: DialogContentProps): import("react/jsx-runtime").JSX.Element | null;
interface DialogHeaderProps {
    children: React.ReactNode;
    className?: string;
}
export declare function DialogHeader({ children, className }: DialogHeaderProps): import("react/jsx-runtime").JSX.Element;
interface DialogFooterProps {
    children: React.ReactNode;
    className?: string;
}
export declare function DialogFooter({ children, className }: DialogFooterProps): import("react/jsx-runtime").JSX.Element;
interface DialogTitleProps {
    children: React.ReactNode;
    className?: string;
}
export declare function DialogTitle({ children, className }: DialogTitleProps): import("react/jsx-runtime").JSX.Element;
interface DialogDescriptionProps {
    children: React.ReactNode;
    className?: string;
}
export declare function DialogDescription({ children, className, }: DialogDescriptionProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=dialog.d.ts.map