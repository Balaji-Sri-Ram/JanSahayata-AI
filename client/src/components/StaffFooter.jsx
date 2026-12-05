import React from 'react';
import { Link } from 'react-router-dom';
import { getFormattedCurrentDate } from './Footer';

export default function StaffFooter() {
  const currentDate = getFormattedCurrentDate();

  return (
    <footer className="bg-[#040c17] text-slate-300 text-xs border-t-4 border-[#e86100] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 min-h-[48px] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <span className="font-semibold text-white whitespace-nowrap">
          Government of India <span className="text-amber-400">•</span> JanSahayata{' '}
          <span className="text-slate-400 font-normal">(CPGRAMS)</span>
        </span>

        <nav
          aria-label="Official portal policy links"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-400"
        >
          <Link to="/help?tab=website-policies" className="hover:text-white transition-colors">
            Website Policies
          </Link>
          <span aria-hidden="true">|</span>
          <Link to="/help?tab=terms" className="hover:text-white transition-colors">
            Terms &amp; Conditions
          </Link>
          <span aria-hidden="true">|</span>
          <Link to="/help?tab=privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <span aria-hidden="true">|</span>
          <Link to="/help?tab=help" className="hover:text-white transition-colors">
            Help
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
          <span>
            Helpline:{' '}
            <strong className="text-amber-400 font-mono">1800-11-4000</strong>
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            •
          </span>
          <span className="text-[10px] text-slate-500">
            Last Reviewed &amp; Updated on:{' '}
            <strong className="text-slate-400 font-mono">{currentDate}</strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
