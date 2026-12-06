import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

/**
 * Inbuilt Searchable Dropdown / Combobox Component
 * Solid opaque background, high-contrast crisp typography, real-time keyboard search
 */
export default function SearchableSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Search...',
  allOptionLabel,
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  const selectedItem = options.find((opt) => opt.id === value);
  const displayLabel =
    value === 'all'
      ? allOptionLabel || 'All'
      : selectedItem?.name || value || 'Select...';

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const q = searchTerm.toLowerCase().trim();
    return options.filter((opt) => {
      if (opt.name.toLowerCase().includes(q)) return true;
      if (opt.keywords && opt.keywords.some((kw) => kw.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [options, searchTerm]);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-md ${
          isOpen
            ? 'bg-slate-900 border-amber-400 text-white ring-2 ring-amber-400/30'
            : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-100 hover:text-white hover:border-slate-500'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        title={`Click to search or select ${label}`}
      >
        <span className="text-[11px] text-amber-300 font-bold">{label}:</span>
        <span className="max-w-[150px] truncate text-white">{displayLabel}</span>
        {selectedItem?.count > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10px] tracking-wide">
            {selectedItem.count}
          </span>
        )}
        <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Floating Solid Dropdown Popover (z-[2000], 100% solid background, zero transparency) */}
      {isOpen && (
        <div 
          className="absolute left-0 top-full mt-1.5 z-[2000] w-72 sm:w-80 rounded-xl shadow-2xl border-2 border-slate-600 overflow-hidden"
          style={{ backgroundColor: '#0f172a' }}
        >
          {/* Inbuilt Search Input Bar */}
          <div className="p-2.5 border-b border-slate-700 bg-slate-950 flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* List of Options */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800 py-1 text-xs" style={{ backgroundColor: '#0f172a' }}>
            {allOptionLabel && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                  value === 'all'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-amber-300 hover:bg-slate-800 font-bold'
                }`}
              >
                <span>{allOptionLabel}</span>
                {value === 'all' && <Check className="w-4 h-4 shrink-0 font-black" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-slate-300 text-xs font-medium">
                No matching {label.toLowerCase()} found for &ldquo;{searchTerm}&rdquo;
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.id === value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChange(opt.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 font-black'
                        : 'text-slate-100 hover:bg-slate-800 hover:text-white font-medium'
                    }`}
                  >
                    <span className="truncate pr-2">{opt.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {opt.count > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isSelected
                              ? 'bg-slate-950 text-white'
                              : 'bg-emerald-600 text-white shadow-sm'
                          }`}
                        >
                          {opt.count}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-slate-950 font-black" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
