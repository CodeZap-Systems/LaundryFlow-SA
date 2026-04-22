import React from 'react';
interface Milestone {
    id: string;
    label: string;
    description?: string;
    status: 'completed' | 'current' | 'pending';
    date?: string;
    icon?: React.ReactNode;
}
interface JourneyMilestonesProps {
    milestones?: Milestone[];
    title?: string;
    vertical?: string;
}
export default function JourneyMilestones({ milestones, title, vertical, }: JourneyMilestonesProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=JourneyMilestones.d.ts.map