'use client';

import React, { createContext, useContext, useState } from 'react';

interface SelectContextType {
  value: string | number | undefined;
  onValueChange: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const SelectContext = createContext<SelectContextType | undefined>(undefined);

interface SelectProps {
  value?: string | number;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
}

export function Select({
  value = '',
  onValueChange = () => {},
  children,
  disabled = false,
}: SelectProps) {
  const [open, setOpen] = useState(false);

  return (
    <SelectContext.Provider
      value={{ value, onValueChange, open, setOpen }}
    >
      <div className="relative w-full">
        {children}
      </div>
    </SelectContext.Provider>
  );
}

function useSelectContext() {
  const context = useContext(SelectContext);
  if (!context) {
    throw new Error('Select components must be used within a Select component');
  }
  return context;
}

interface SelectTriggerProps {
  children: React.ReactNode;
  className?: string;
}

export function SelectTrigger({ children, className = '' }: SelectTriggerProps) {
  const { open, setOpen } = useSelectContext();
  return (
    <button
      className={`w-full px-4 py-2 border border-gray-300 rounded-lg text-left bg-white flex justify-between items-center ${className}`}
      onClick={() => setOpen(!open)}
    >
      {children}
      <span className="text-gray-500">▼</span>
    </button>
  );
}

interface SelectValueProps {
  placeholder?: string;
}

export function SelectValue({ placeholder }: SelectValueProps) {
  const { value } = useSelectContext();
  return <span>{value || placeholder || 'Select...'}</span>;
}

interface SelectContentProps {
  children: React.ReactNode;
  className?: string;
}

export function SelectContent({ children, className = '' }: SelectContentProps) {
  const { open } = useSelectContext();

  if (!open) return null;

  return (
    <div
      className={`absolute top-full left-0 right-0 mt-1 border border-gray-300 rounded-lg bg-white shadow-lg z-10 max-h-64 overflow-y-auto ${className}`}
    >
      {children}
    </div>
  );
}

interface SelectItemProps {
  value: string | number;
  children: React.ReactNode;
}

export function SelectItem({ value, children }: SelectItemProps) {
  const { value: selectedValue, onValueChange, setOpen } = useSelectContext();
  const isSelected = selectedValue === value;

  return (
    <button
      className={`w-full px-4 py-2 text-left hover:bg-gray-100 ${
        isSelected ? 'bg-blue-100 text-blue-900 font-semibold' : ''
      }`}
      onClick={() => {
        onValueChange(String(value));
        setOpen(false);
      }}
    >
      {children}
    </button>
  );
}

