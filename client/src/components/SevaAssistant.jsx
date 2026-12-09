import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquareText,
  X,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  FilePlus2,
  SearchCheck,
  Building2,
  ShieldCheck,
  UserCog,
  PhoneCall,
  Lightbulb,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { SEVA_CATEGORIES, getIssuesByCategory } from '../data/sevaKnowledgeBase';

const CATEGORY_ICONS = {
  FilePlus2,
  SearchCheck,
  Building2,
  ShieldCheck,
  UserCog,
  PhoneCall,
};

const INITIAL_HISTORY = [
  {
    id: 'welcome',
    sender: 'seva',
    type: 'categories',
    text: 'Namaste! I am Seva, your guided citizen assistant. Where is your query related to?',
  },
];

export default function SevaAssistant() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isTopBtnVisible, setIsTopBtnVisible] = useState(false);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const scrollBodyRef = useRef(null);
  const thinkingTimerRef = useRef(null);

  // Sync exactly with ScrollToTop.jsx (appears when scrollTop > 160)
  // so Seva smoothly moves up above the "Top" button and never overlaps it.
  useEffect(() => {
    let ticking = false;
    const updateScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      setIsTopBtnVisible(scrollTop > 160);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScroll);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollBodyRef.current;
    if (el) {
      window.requestAnimationFrame(() => {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      });
    }
  }, [history, isThinking, isOpen]);

  useEffect(() => {
    return () => {
      if (thinkingTimerRef.current) {
        window.clearTimeout(thinkingTimerRef.current);
      }
    };
  }, []);

  const pushWithDelay = (userEntry, sevaEntry) => {
    if (thinkingTimerRef.current) {
      window.clearTimeout(thinkingTimerRef.current);
    }
    setHistory((prev) => [...prev, userEntry]);
    setIsThinking(true);
    thinkingTimerRef.current = window.setTimeout(() => {
      setHistory((prev) => [...prev, sevaEntry]);
      setIsThinking(false);
    }, 170);
  };

  const handleSelectCategory = (category) => {
    if (isThinking) return;
    setActiveCategoryId(category.id);
    const issues = getIssuesByCategory(category.id);
    pushWithDelay(
      {
        id: `user-cat-${category.id}-${Date.now()}`,
        sender: 'user',
        text: category.title,
      },
      {
        id: `seva-issues-${category.id}-${Date.now()}`,
        sender: 'seva',
        type: 'issues',
        category,
        issues,
        text: `Here are the common queries under ${category.title}. Select the exact issue you are facing:`,
      }
    );
  };

  const handleSelectIssue = (issue, category) => {
    if (isThinking) return;
    pushWithDelay(
      {
        id: `user-issue-${issue.id}-${Date.now()}`,
        sender: 'user',
        text: issue.question,
      },
      {
        id: `seva-ans-${issue.id}-${Date.now()}`,
        sender: 'seva',
        type: 'answer',
        issue,
        category,
      }
    );
  };

  const handleShowCategories = () => {
    if (isThinking) return;
    setActiveCategoryId(null);
    setHistory((prev) => [
      ...prev,
      {
        id: `seva-cats-${Date.now()}`,
        sender: 'seva',
        type: 'categories',
        text: 'Sure — choose a category below for your next query:',
      },
    ]);
  };

  const handleMoreInCategory = (category) => {
    if (isThinking || !category) return;
    const issues = getIssuesByCategory(category.id);
    setHistory((prev) => [
      ...prev,
      {
        id: `seva-more-${category.id}-${Date.now()}`,
        sender: 'seva',
        type: 'issues',
        category,
        issues,
        text: `More queries under ${category.title}:`,
      },
    ]);
  };

  const handleReset = () => {
    if (thinkingTimerRef.current) {
      window.clearTimeout(thinkingTimerRef.current);
    }
    setIsThinking(false);
    setActiveCategoryId(null);
    setHistory(INITIAL_HISTORY);
  };

  const handleNavigate = (to) => {
    setIsOpen(false);
    navigate(to);
  };

  const activeCategory = SEVA_CATEGORIES.find((c) => c.id === activeCategoryId) || null;

  return (
    <>
      {/* Guided Seva Chat Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Seva Citizen Assistant"
          className={`fixed right-3 left-3 sm:left-auto sm:right-6 sm:w-[392px] z-[9998] print:hidden no-print transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isTopBtnVisible ? 'bottom-[158px]' : 'bottom-[90px]'
          }`}
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[min(530px,calc(100vh-175px))]">
            {/* Official Tricolor Top Accent */}
            <div className="h-1 w-full flex shrink-0">
              <div className="flex-1 bg-[#ff671f]" />
              <div className="flex-1 bg-white" />
              <div className="flex-1 bg-[#046a38]" />
            </div>

            {/* Navy Header */}
            <div className="bg-[#0b2545] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0 relative">
                  <MessageSquareText className="w-4 h-4 text-amber-300" />
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0b2545]"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-bold tracking-tight text-white">Seva</h2>
                    <span className="px-1.5 py-0.5 rounded bg-white/15 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
                      Guided Help
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate">
                    {activeCategory ? activeCategory.title : 'JanSahayata Citizen Desk'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Start over"
                  aria-label="Start over"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close Seva"
                  aria-label="Close Seva"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Stream */}
            <div
              ref={scrollBodyRef}
              className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-slate-50"
            >
              {history.map((item, idx) => {
                const isLatest = idx === history.length - 1;

                if (item.sender === 'user') {
                  return (
                    <div key={item.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#0b2545] text-white px-3.5 py-2 text-xs font-medium shadow-sm">
                        {item.text}
                      </div>
                    </div>
                  );
                }

                if (item.type === 'categories') {
                  return (
                    <div key={item.id} className="space-y-2.5">
                      <div className="flex items-start gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#0b2545] text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                          S
                        </span>
                        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs text-slate-700 shadow-xs leading-relaxed">
                          {item.text}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                        {SEVA_CATEGORIES.map((cat) => {
                          const Icon = CATEGORY_ICONS[cat.iconName] || Sparkles;
                          const issueCount = getIssuesByCategory(cat.id).length;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleSelectCategory(cat)}
                              className="group text-left bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#0b2545]/50 rounded-xl p-2.5 transition-all shadow-2xs hover:shadow-sm cursor-pointer flex flex-col justify-between gap-1.5"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className={`w-7 h-7 rounded-lg ${cat.accentBg} ${cat.accentText} border ${cat.accentBorder} flex items-center justify-center shrink-0`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                                <span className="text-[10px] font-semibold text-slate-400 group-hover:text-[#0b2545] flex items-center gap-0.5">
                                  {issueCount}
                                  <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                                </span>
                              </div>
                              <div>
                                <div className="text-xs font-bold text-[#0b2545] leading-snug">
                                  {cat.title}
                                </div>
                                <div className="text-[10px] text-slate-500 leading-tight mt-0.5 line-clamp-2">
                                  {cat.subtitle}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                if (item.type === 'issues') {
                  return (
                    <div key={item.id} className="space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#0b2545] text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                          S
                        </span>
                        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs text-slate-700 shadow-xs leading-relaxed">
                          {item.text}
                        </div>
                      </div>

                      <div className="space-y-1.5 pl-8">
                        {item.issues.map((issue) => (
                          <button
                            key={issue.id}
                            type="button"
                            onClick={() => handleSelectIssue(issue, item.category)}
                            className="w-full text-left bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-[#0b2545]/50 rounded-xl px-3 py-2.5 transition-all flex items-center justify-between gap-2 cursor-pointer group"
                          >
                            <span className="text-xs font-medium text-slate-800 group-hover:text-[#0b2545] leading-snug">
                              {issue.question}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0b2545] shrink-0 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        ))}

                        {isLatest && (
                          <button
                            type="button"
                            onClick={handleShowCategories}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0b2545] pt-1 cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            <span>All Categories</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                if (item.type === 'answer') {
                  const { issue, category } = item;
                  return (
                    <div key={item.id} className="space-y-2.5">
                      <div className="flex items-start gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#0b2545] text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                          S
                        </span>
                        <div className="flex-1 bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-3.5 shadow-xs space-y-2.5">
                          <div className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-[#046a38] shrink-0 mt-0.5" />
                            <p className="text-xs font-semibold text-[#0b2545] leading-snug">
                              {issue.summary}
                            </p>
                          </div>

                          <ol className="space-y-1.5 pl-1">
                            {issue.steps.map((step, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-2 text-[11.5px] text-slate-700 leading-relaxed">
                                <span className="w-4 h-4 rounded-full bg-slate-100 text-[#0b2545] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                  {sIdx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>

                          {issue.tip && (
                            <div className="bg-amber-50/80 border border-amber-200/80 rounded-lg px-2.5 py-2 flex items-start gap-2">
                              <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                              <p className="text-[11px] text-amber-900 leading-snug">{issue.tip}</p>
                            </div>
                          )}

                          {issue.action && (
                            <button
                              type="button"
                              onClick={() => handleNavigate(issue.action.to)}
                              className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2545] hover:bg-[#13315c] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <span>{issue.action.label}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isLatest && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-8">
                          {category && (
                            <button
                              type="button"
                              onClick={() => handleMoreInCategory(category)}
                              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#0b2545] text-[11px] font-semibold text-[#0b2545] transition-colors cursor-pointer"
                            >
                              More in {category.title}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleShowCategories}
                            className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#0b2545] text-[11px] font-semibold text-slate-600 hover:text-[#0b2545] transition-colors cursor-pointer"
                          >
                            Change Category
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                return null;
              })}

              {isThinking && (
                <div className="flex items-start gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#0b2545] text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                    S
                  </span>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                  </div>
                </div>
              )}
            </div>

            {/* Subtle Footer */}
            <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
              <span>Seva • Guided Citizen Support</span>
              <button
                type="button"
                onClick={() => handleNavigate('/help')}
                className="font-semibold text-[#0b2545] hover:underline cursor-pointer"
              >
                Citizen Guide →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Seva Trigger Circle — moves up smoothly when "Top" button appears */}
      <div
        className={`fixed right-6 z-[9999] print:hidden no-print transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isTopBtnVisible ? 'bottom-[92px]' : 'bottom-6'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Close Seva Assistant' : 'Open Seva Assistant'}
          aria-expanded={isOpen}
          title="Seva • Guided Help"
          className="group relative flex items-center justify-center w-14 h-14 rounded-full focus:outline-none hover:scale-105 active:scale-95 transition-transform duration-300 cursor-pointer"
        >
          {/* Crisp Official Tricolor Outer Ring */}
          <span
            className="absolute inset-0 rounded-full p-[2.5px] pointer-events-none shadow-lg"
            style={{
              background: 'conic-gradient(from -60deg, #ff671f 0% 33%, #e2e8f0 33% 66%, #046a38 66% 100%)',
            }}
            aria-hidden="true"
          />

          {/* Inner Navy Core */}
          <span className="relative z-10 w-[48px] h-[48px] rounded-full bg-[#0b2545] text-white flex flex-col items-center justify-center shadow-xl border border-white/15 group-hover:bg-[#13315c] transition-colors duration-200">
            {isOpen ? (
              <X className="w-5 h-5 text-white" />
            ) : (
              <>
                <MessageSquareText className="w-4 h-4 text-amber-300 group-hover:text-white transition-colors" />
                <span className="text-[8.5px] font-extrabold tracking-wider uppercase text-white/95 leading-none mt-0.5">
                  Seva
                </span>
              </>
            )}
          </span>

          {/* Desktop Hover Tooltip (matching ScrollToTop style) */}
          {!isOpen && (
            <span className="absolute right-full mr-3.5 px-2.5 py-1 bg-[#0b2545] text-white text-xs font-semibold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-xl border border-white/10 hidden sm:flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff671f]" />
              <span>Ask Seva</span>
            </span>
          )}
        </button>
      </div>
    </>
  );
}
