import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Search,
} from 'lucide-react';
import StateLandmarkIcon from '../../components/StateLandmarkIcon';
import { INDIAN_STATES_SHOWCASE } from '../../data/indianStatesShowcase';

export default function StatesSolvedPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | State | Union Territory
  const [sortBy, setSortBy] = useState('solved'); // solved | alpha

  const totalSolved = useMemo(
    () => INDIAN_STATES_SHOWCASE.reduce((sum, s) => sum + s.solvedNumeric, 0),
    []
  );

  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIAN_STATES_SHOWCASE.filter((state) => {
      if (typeFilter !== 'all' && state.type !== typeFilter) return false;
      if (!q) return true;
      return (
        state.name.toLowerCase().includes(q) ||
        state.fullName.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      if (sortBy === 'alpha') return a.name.localeCompare(b.name);
      return b.solvedNumeric - a.solvedNumeric || a.name.localeCompare(b.name);
    });
  }, [searchQuery, sortBy, typeFilter]);

  return (
    <div className="space-y-6 pb-16 max-w-full">
      {/* Header & Controls Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b2545] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#004c91] border border-blue-200 text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              <span>{INDIAN_STATES_SHOWCASE.length} States & UTs</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#138808]" />
              <span>{totalSolved.toLocaleString('en-IN')}+ Problems Solved</span>
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b2545] tracking-tight">
            Problems Solved Across India by States & UTs
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
            Grievances resolved across all 28 States and 8 Union Territories of India through JanSahayata.
          </p>
        </div>

        {/* Search, Filter Tabs & Sort */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search state or union territory..."
              aria-label="Search state or union territory"
              className="gov-input pl-10 text-xs py-2.5"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 gap-1"
              role="group"
              aria-label="Filter by region type"
            >
              {[
                { key: 'all', label: 'All (36)' },
                { key: 'State', label: 'States (28)' },
                { key: 'Union Territory', label: 'UTs (8)' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    typeFilter === tab.key
                      ? 'bg-[#0b2545] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort states"
              className="gov-select text-xs py-2 w-auto min-w-[140px]"
            >
              <option value="solved">Most Solved</option>
              <option value="alpha">Name (A – Z)</option>
            </select>
          </div>
        </div>
      </section>

      {/* 6-Column All-India States & UTs Non-Clickable Square Grid */}
      {filteredStates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            No matching State or Union Territory found for "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setTypeFilter('all');
            }}
            className="gov-btn-secondary text-xs py-2 px-4 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section
          aria-label="Indian States and Union Territories Solved Grievances Grid"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
        >
          {filteredStates.map((state) => (
            <div
              key={state.id}
              className="group aspect-square rounded-2xl bg-white border border-slate-200 shadow-xs p-4 flex flex-col items-center justify-center text-center cursor-default select-none transition-all duration-200 hover:bg-[#003a70] hover:border-[#003a70] hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="w-16 h-16 rounded-full bg-slate-200/70 border border-slate-200/80 text-[#004c91] flex items-center justify-center mb-2.5 transition-colors group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white shrink-0">
                <StateLandmarkIcon type={state.landmarkType} className="w-10 h-10" />
              </div>

              <h2 className="text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-white leading-snug mb-2 transition-colors line-clamp-2">
                {state.name}
              </h2>

              <span className="px-3 py-0.5 rounded-full bg-blue-50 text-[#004c91] border border-blue-200/80 text-[11px] font-semibold transition-colors group-hover:bg-white/15 group-hover:text-amber-200 group-hover:border-white/25">
                {state.solvedCount} Solved
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
