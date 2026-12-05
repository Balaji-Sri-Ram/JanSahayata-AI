import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import StateLandmarkIcon from '../../components/StateLandmarkIcon';
import { INDIAN_STATES_SHOWCASE } from '../../data/indianStatesShowcase';

export default function StatesSolvedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | State | Union Territory
  const [sortBy, setSortBy] = useState('solved'); // solved | alpha
  const [selectedStateId, setSelectedStateId] = useState(
    () => searchParams.get('state') || ''
  );

  useEffect(() => {
    const paramState = searchParams.get('state') || '';
    if (paramState) {
      setSelectedStateId(paramState);
    }
  }, [searchParams]);

  const totalSolved = useMemo(
    () => INDIAN_STATES_SHOWCASE.reduce((sum, s) => sum + s.solvedNumeric, 0),
    []
  );

  const selectedState = useMemo(
    () => INDIAN_STATES_SHOWCASE.find((s) => s.id === selectedStateId) || null,
    [selectedStateId]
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

  const handleSelectState = (stateId) => {
    const nextId = selectedStateId === stateId ? '' : stateId;
    setSelectedStateId(nextId);
    if (nextId) {
      setSearchParams({ state: nextId }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0b2545] border border-blue-200 text-xs font-semibold">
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
            Explore grievances resolved across all 28 States and 8 Union Territories of India. Tap any state card to inspect top resolved departments or file a complaint.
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

      {/* Selected State Interactive Detail Card */}
      {selectedState && (
        <section
          aria-live="polite"
          className="bg-white rounded-2xl border-2 border-[#0b2545] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 animate-in fade-in duration-150"
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 text-[#0b2545] flex items-center justify-center shrink-0">
              <StateLandmarkIcon type={selectedState.landmarkType} className="w-9 h-9" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#0b2545]">
                  {selectedState.fullName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
                  {selectedState.type}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
                  {selectedState.solvedCount} Problems Solved
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-semibold text-[#0b2545]">
                  <Clock className="w-3 h-3" />
                  <span>Avg Resolution: {selectedState.avgResolutionHours}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Top Resolved Departments:</span>
                {selectedState.topDepartments.map((dept) => (
                  <span
                    key={dept}
                    className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-800"
                  >
                    {dept}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/report"
              className="gov-btn-saffron text-xs py-2.5 px-4 font-semibold"
            >
              <PlusCircle className="w-4 h-4" />
              <span>File Complaint</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => handleSelectState('')}
              aria-label="Close state details"
              className="gov-btn-secondary p-2.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* 6-Column All-India States & UTs Grid */}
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
          {filteredStates.map((state) => {
            const isSelected = selectedStateId === state.id;
            return (
              <button
                key={state.id}
                type="button"
                onClick={() => handleSelectState(state.id)}
                aria-pressed={isSelected}
                className={`group rounded-xl border p-4 flex flex-col items-center text-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
                  isSelected
                    ? 'bg-[#0b2545] border-[#0b2545] shadow-md -translate-y-0.5'
                    : 'bg-white border-slate-200 shadow-xs hover:bg-[#0b2545] hover:border-[#0b2545] hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-full border flex items-center justify-center mb-3 transition-colors ${
                    isSelected
                      ? 'bg-white/15 border-white/25 text-white'
                      : 'bg-slate-100 border-slate-200 text-[#0b2545] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white'
                  }`}
                >
                  <StateLandmarkIcon type={state.landmarkType} className="w-9 h-9" />
                </div>

                <h2
                  className={`text-xs sm:text-sm font-semibold min-h-[2.25rem] flex items-center justify-center leading-snug mb-2.5 transition-colors ${
                    isSelected ? 'text-white' : 'text-slate-900 group-hover:text-white'
                  }`}
                >
                  {state.name}
                </h2>

                <span
                  className={`px-3 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                    isSelected
                      ? 'bg-white/15 text-amber-200 border-white/25'
                      : 'bg-blue-50 text-[#0b2545] border-blue-200 group-hover:bg-white/15 group-hover:text-amber-200 group-hover:border-white/25'
                  }`}
                >
                  {state.solvedCount} Solved
                </span>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
