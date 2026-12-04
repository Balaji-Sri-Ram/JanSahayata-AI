import React from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';

const DATE_RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
  { value: '90', label: 'Last 90 Days' },
];

export default function FilterBar({
  departments = [],
  categories = [],
  urgencies = ['All', 'Critical', 'High', 'Medium', 'Low'],
  statuses = [],
  selectedDepartment,
  onDepartmentChange,
  selectedCategory,
  onCategoryChange,
  selectedUrgency,
  onUrgencyChange,
  selectedStatus,
  onStatusChange,
  selectedDateRange,
  onDateRangeChange,
  activeFilterCount = 0,
  onClearFilters,
}) {
  const selectClass =
    'w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer transition-colors hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400';

  const activeChips = [
    selectedDepartment !== 'All' && {
      key: 'department',
      label: `Dept: ${selectedDepartment}`,
      onRemove: () => onDepartmentChange('All'),
    },
    selectedCategory !== 'All' && {
      key: 'category',
      label: `Category: ${selectedCategory}`,
      onRemove: () => onCategoryChange('All'),
    },
    selectedUrgency !== 'All' && {
      key: 'urgency',
      label: `Urgency: ${selectedUrgency}`,
      onRemove: () => onUrgencyChange('All'),
    },
    selectedStatus !== 'All' && {
      key: 'status',
      label: `Status: ${selectedStatus}`,
      onRemove: () => onStatusChange('All'),
    },
    selectedDateRange !== 'all' && {
      key: 'date',
      label: `Date: ${DATE_RANGE_OPTIONS.find((o) => o.value === selectedDateRange)?.label || selectedDateRange}`,
      onRemove: () => onDateRangeChange('all'),
    },
  ].filter(Boolean);

  return (
    <section
      aria-label="Complaint hotspot filters"
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#0b2545] text-amber-400 flex items-center justify-center shrink-0">
            <Filter className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900">Filter Hotspots</span>
              {activeFilterCount > 0 && (
                <span
                  aria-label={`${activeFilterCount} active filters`}
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950"
                >
                  {activeFilterCount} active
                </span>
              )}
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label} filter`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <span>{chip.label}</span>
                  <X className="w-2.5 h-2.5 text-slate-500" aria-hidden="true" />
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500">
              Updates map data, stats, and state list together
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 flex-1">
          <div>
            <label htmlFor="hotspot-filter-department" className="sr-only">
              Department
            </label>
            <select
              id="hotspot-filter-department"
              aria-label="Filter by department"
              value={selectedDepartment}
              onChange={(e) => onDepartmentChange(e.target.value)}
              className={selectClass}
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === 'All' ? 'All Departments' : dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hotspot-filter-category" className="sr-only">
              Category
            </label>
            <select
              id="hotspot-filter-category"
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className={selectClass}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hotspot-filter-urgency" className="sr-only">
              Urgency
            </label>
            <select
              id="hotspot-filter-urgency"
              aria-label="Filter by urgency"
              value={selectedUrgency}
              onChange={(e) => onUrgencyChange(e.target.value)}
              className={selectClass}
            >
              {urgencies.map((urg) => (
                <option key={urg} value={urg}>
                  {urg === 'All' ? 'All Urgencies' : urg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hotspot-filter-status" className="sr-only">
              Status
            </label>
            <select
              id="hotspot-filter-status"
              aria-label="Filter by status"
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className={selectClass}
            >
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All Statuses' : st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hotspot-filter-date" className="sr-only">
              Date Range
            </label>
            <select
              id="hotspot-filter-date"
              aria-label="Filter by date range"
              value={selectedDateRange}
              onChange={(e) => onDateRangeChange(e.target.value)}
              className={selectClass}
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearFilters}
          disabled={activeFilterCount === 0}
          aria-label="Clear all active filters"
          className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
            activeFilterCount > 0
              ? 'bg-[#0b2545] text-white border-[#0b2545] hover:bg-[#163b6b] cursor-pointer'
              : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear filters</span>
        </button>
      </div>
    </section>
  );
}
