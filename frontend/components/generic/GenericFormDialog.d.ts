/**
 * Generic Form Dialog Component - Reusable CRUD operations
 * Handles: Form submission, validation, error handling, loading state
 */
export interface FormField {
    name: string;
    label: string;
    type: "text" | "email" | "phone" | "number" | "date" | "time" | "select" | "textarea";
    placeholder?: string;
    required?: boolean;
    options?: {
        label: string;
        value: string;
    }[];
    defaultValue?: string | number;
    hint?: string;
}
export interface GenericFormConfig {
    title: string;
    submitLabel?: string;
    fields: FormField[];
    onSubmit: (data: Record<string, any>) => Promise<void>;
    initialData?: Record<string, any>;
}
export default function GenericFormDialog({ config, isOpen, onClose, onSuccess, }: {
    config: GenericFormConfig;
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=GenericFormDialog.d.ts.map