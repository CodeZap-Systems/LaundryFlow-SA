import React from "react";
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    helperText?: string;
}
export declare function Textarea({ label, error, helperText, className, id, ...props }: TextareaProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=textarea.d.ts.map