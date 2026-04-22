'use client';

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

export default function KPICard({
  title,
  label,
  value,
  unit = '',
  icon,
  trend,
  color = 'blue',
  themeColor,
  format = 'number',
  description,
  onClick,
}: KPICardProps) {
  const displayLabel = label || title || '';
  
  const formatValue = (val: string | number | null) => {
    if (val === null || val === undefined) return '-';
    
    switch (format) {
      case 'currency':
        return `R${parseFloat(val.toString()).toFixed(2)}`;
      case 'percentage':
        return `${parseFloat(val.toString()).toFixed(1)}%`;
      case 'number':
      default:
        return parseFloat(val.toString()).toLocaleString();
    }
  };

  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200',
    green: 'bg-green-50 border-green-200',
    red: 'bg-red-50 border-red-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    purple: 'bg-purple-50 border-purple-200',
  };

  const textColorClasses: Record<string, string> = {
    blue: 'text-blue-600',
    green: 'text-green-600',
    red: 'text-red-600',
    yellow: 'text-yellow-600',
    purple: 'text-purple-600',
  };

  const getColorFromTheme = (theme?: string) => {
    if (!theme) return color;
    const themeMap: Record<string, 'blue' | 'green' | 'red' | 'yellow' | 'purple'> = {
      primary: 'blue',
      success: 'green',
      danger: 'red',
      warning: 'yellow',
      info: 'purple',
    };
    return themeMap[theme] || color;
  };

  const finalColor = getColorFromTheme(themeColor);

  return (
    <div
      className={`border rounded-lg p-6 cursor-pointer transition-all hover:shadow-lg ${colorClasses[finalColor]}`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-700">{displayLabel}</h3>
          {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
        </div>
        {icon && (
          <div className="text-xl opacity-50">
            {typeof icon === 'string' ? <span>{icon}</span> : icon}
          </div>
        )}
      </div>

      <div className="mb-2">
        <div className="flex items-baseline">
          <span className={`text-3xl font-bold ${textColorClasses[finalColor]}`}>
            {formatValue(value)}
          </span>
          {unit && <span className="text-gray-500 ml-2">{unit}</span>}
        </div>
      </div>

      {trend && (
        <div className="flex items-center text-sm">
          <span className={trend.direction === 'up' ? 'text-green-600' : 'text-red-600'}>
            {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
          <span className="text-gray-500 ml-2">vs last period</span>
        </div>
      )}
    </div>
  );
}

