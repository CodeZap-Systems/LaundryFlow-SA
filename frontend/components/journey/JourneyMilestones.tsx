'use client';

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

export default function JourneyMilestones({
  milestones = [],
  title = 'Customer Journey',
  vertical,
}: JourneyMilestonesProps) {
  // Default milestones if none provided
  const defaultMilestones: Milestone[] = [
    {
      id: '1',
      label: 'Order Placed',
      status: 'completed',
      description: 'Customer creates and submits order',
    },
    {
      id: '2',
      label: 'Pickup Scheduled',
      status: 'completed',
      description: 'Laundry pickup time confirmed',
    },
    {
      id: '3',
      label: 'Processing',
      status: 'current',
      description: 'Items being washed and processed',
    },
    {
      id: '4',
      label: 'Ready for Delivery',
      status: 'pending',
      description: 'Items ready to be picked up',
    },
    {
      id: '5',
      label: 'Delivered',
      status: 'pending',
      description: 'Order delivered to customer',
    },
  ];

  const displayMilestones = milestones.length > 0 ? milestones : defaultMilestones;
  const getStatusColor = (status: 'completed' | 'current' | 'pending') => {
    const colors: Record<string, string> = {
      completed: 'bg-green-500',
      current: 'bg-blue-500',
      pending: 'bg-gray-300',
    };
    return colors[status];
  };

  const getStatusBgColor = (status: 'completed' | 'current' | 'pending') => {
    const colors: Record<string, string> = {
      completed: 'bg-green-100',
      current: 'bg-blue-100',
      pending: 'bg-gray-100',
    };
    return colors[status];
  };

  const getTextColor = (status: 'completed' | 'current' | 'pending') => {
    const colors: Record<string, string> = {
      completed: 'text-green-700',
      current: 'text-blue-700',
      pending: 'text-gray-700',
    };
    return colors[status];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-6">{title}</h3>

      <div className="space-y-6">
        {displayMilestones.map((milestone, index) => (
          <div key={milestone.id} className="flex gap-4">
            {/* Timeline dots and lines */}
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full ${getStatusBgColor(milestone.status)} flex items-center justify-center border-2 ${getStatusColor(milestone.status)} border-opacity-30`}
              >
                {milestone.icon ? (
                  <div className="text-lg">{milestone.icon}</div>
                ) : milestone.status === 'completed' ? (
                  <span className="text-white text-lg">✓</span>
                ) : milestone.status === 'current' ? (
                  <span className="text-white text-lg">●</span>
                ) : (
                  <span className="text-gray-400 text-lg">○</span>
                )}
              </div>
              {index < displayMilestones.length - 1 && (
                <div
                  className={`w-1 h-12 ${
                    milestone.status === 'completed' ? 'bg-green-300' : 'bg-gray-300'
                  }`}
                ></div>
              )}
            </div>

            {/* Milestone content */}
            <div className="flex-1 pb-4">
              <div className={`font-semibold ${getTextColor(milestone.status)}`}>
                {milestone.label}
              </div>
              {milestone.description && (
                <p className="text-sm text-gray-600 mt-1">{milestone.description}</p>
              )}
              {milestone.date && (
                <p className="text-xs text-gray-500 mt-2">{milestone.date}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

