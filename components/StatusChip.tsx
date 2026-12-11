import React from 'react';

export type ChipTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'indigo';

interface StatusChipProps {
  label: string;
  tone?: ChipTone;
  className?: string;
}

const toneStyles: Record<ChipTone, { bg: string; text: string; dot: string; border: string }> = {
  neutral:  { bg: 'bg-slate-50',   text: 'text-slate-600',   dot: 'bg-slate-400',   border: 'border-slate-200' },
  info:     { bg: 'bg-sky-50',     text: 'text-sky-700',     dot: 'bg-sky-500',     border: 'border-sky-100' },
  success:  { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-100' },
  warning:  { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-500',   border: 'border-amber-100' },
  danger:   { bg: 'bg-red-50',     text: 'text-red-700',     dot: 'bg-red-500',     border: 'border-red-100' },
  indigo:   { bg: 'bg-indigo-50',  text: 'text-indigo-700',  dot: 'bg-indigo-500',  border: 'border-indigo-100' },
};

const StatusChip: React.FC<StatusChipProps> = ({ label, tone = 'neutral', className = '' }) => {
  const t = toneStyles[tone];
  return (
    <span className={`ui-chip ${t.bg} ${t.text} ${t.border} ${className}`}>
      <span className={`ui-chip-dot ${t.dot}`} />
      {label}
    </span>
  );
};

export default StatusChip;