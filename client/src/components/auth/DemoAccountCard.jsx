import React from 'react';
import { Check } from 'lucide-react';

export default function DemoAccountCard({
  account,
  number,
  isSelected,
  onSelect,
  featured = false,
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(account)}
      aria-pressed={isSelected}
      className={`group relative w-full min-h-[48px] rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] focus-visible:ring-offset-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        featured ? 'p-3' : 'p-2.5'
      } ${account.cardClass} ${isSelected ? account.ringClass : ''}`}
    >
      <div className="flex items-center justify-between gap-1.5 mb-0.5">
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tracking-wide ${account.badgeClass}`}
        >
          {number}. {account.badge}
        </span>
        {isSelected && (
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/80 shadow-2xs shrink-0">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="min-w-0">
        <strong className="block text-xs font-bold leading-snug break-words">
          {account.title}
        </strong>
        <span className={`block text-[11px] leading-snug break-words ${account.subClass}`}>
          {account.subtitle}
        </span>
      </div>
    </button>
  );
}
