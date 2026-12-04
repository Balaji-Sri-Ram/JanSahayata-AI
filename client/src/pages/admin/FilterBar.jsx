import React from 'react';
import { Filter, X } from 'lucide-react';

export default function FilterBar({
  departments,
  categories,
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
  activeFilterCount,
  onClearFilters
}) {
  return (
    <div
      className="bg-white rounded-xl border border-slate-200 shadow-sm px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
      role="region"
      aria-label="Hotspot map filters"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#0b2545] mr-1">
          <Filter className="w-3.5 h-3.5 text-amber-500" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black leading-none"
              aria-label={`${activeFilterCount} active filters`}
            >
              {activeFilterCount}
            </span>
          )}
        </span>

        {/* Department */}
        <select
          aria-label="Filter by department"
          value={selectedDepartment}
          onChange={(e) => onDepartmentChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept === 'All' ? 'All Departments' : dept}
            </option>
          ))}
        </select>

        {/* Category */}
        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>

        {/* Urgency */}
        <select
          aria-label="Filter by urgency"
          value={selectedUrgency}
          onChange={(e) => onUrgencyChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          <option value="All">All Urgencies</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        {/* Status */}
        <select
          aria-label="Filter by status"
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Escalated">Escalated</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>

        {/* Date Range */}
        <select
          aria-label="Filter by date range"
          value={selectedDateRange}
          onChange={(e) => onDateRangeChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          <option value="all">All Time</option>
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="90">Last 90 Days</option>
        </select>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={onClearFilters}
          aria-label="Clear all active filters"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Clear filters</span>
        </button>
      )}
    </div>
  );
}
