import React, { useState } from 'react';
import { KeyRound, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import DemoAccountCard from './DemoAccountCard';

export default function DemoAccountsPanel({
  accounts,
  selectedAccountId,
  identifier,
  onSelectAccount,
}) {
  const { t } = useLanguage();
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const superAdminAccount = accounts[0];
  const officerAccounts = accounts.slice(1);
  const mobileCollapsedCount = 4;

  const isAccountSelected = (acc) =>
    selectedAccountId === acc.id ||
    identifier.trim().toLowerCase() === acc.email.toLowerCase();

  return (
    <section
      aria-label={t('slDemoTitle')}
      className="gov-card p-5 sm:p-6 border-slate-300 space-y-3.5 animate-in fade-in duration-200 motion-reduce:animate-none"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-[#0b2545] shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0b2545]">
              {t('slDemoTitle')}
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            {t('slDemoSubtitle')}
          </p>
        </div>

        <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold">
          {t('slDemoBadge')}
        </span>
      </div>

      {/* Featured Super Admin Card */}
      {superAdminAccount && (
        <DemoAccountCard
          account={superAdminAccount}
          number={1}
          featured
          isSelected={isAccountSelected(superAdminAccount)}
          onSelect={onSelectAccount}
        />
      )}

      {/* 8 Department Officer Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 min-[1400px]:grid-cols-3 gap-2">
        {officerAccounts.map((acc, idx) => {
          const hiddenOnMobile = !mobileExpanded && idx >= mobileCollapsedCount;
          return (
            <div
              key={acc.id}
              className={hiddenOnMobile ? 'hidden lg:block' : 'block'}
            >
              <DemoAccountCard
                account={acc}
                number={idx + 2}
                isSelected={isAccountSelected(acc)}
                onSelect={onSelectAccount}
              />
            </div>
          );
        })}
      </div>

      {/* Mobile-only simple collapse/expand toggle */}
      {officerAccounts.length > mobileCollapsedCount && (
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="w-full min-h-[48px] py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
          >
            {mobileExpanded ? (
              <>
                <span>{t('slDemoShowLess')}</span>
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>{t('slDemoShowMore')}</span>
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
