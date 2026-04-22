/**
 * Generic List Page Component - Reusable across all verticals
 * Handles: Search, Filter, Pagination, Status badges, Actions
 */
export interface Column<T> {
    key: keyof T;
    label: string;
    render?: (value: any, item: T) => React.ReactNode;
    sortable?: boolean;
    width?: string;
}
export interface ListPageConfig<T> {
    title: string;
    description: string;
    createButtonLabel: string;
    createButtonUrl: string;
    createButtonColor?: string;
    columns: Column<T>[];
    statusField?: keyof T;
    statusColors?: Record<string, string>;
    searchFields?: (keyof T)[];
    onFetch: () => Promise<T[]>;
    onStatusChange?: (id: string, newStatus: string) => Promise<void>;
    onDelete?: (id: string) => Promise<void>;
    itemsPerPage?: number;
}
export default function GenericListPage<T extends {
    id: string;
}>({ config, }: {
    config: ListPageConfig<T>;
}): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=GenericListPage.d.ts.map