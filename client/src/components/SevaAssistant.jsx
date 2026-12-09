import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessagesSquare,
  MessageSquarePlus,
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
  Info,
  CheckCircle2,
  Headset,
  Send,
  Loader2,
} from 'lucide-react';
import { SEVA_CATEGORIES, getIssuesByCategory } from '../data/sevaKnowledgeBase';
import { citizenApi } from '../services/api';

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
    text: 'Hello! I am Seva. Select a category below to get instant step-by-step help.',
  },
];

const BTN_SIZE = 56;
const EDGE_PAD = 16;
const SIDE_MARGIN = 24;
const POS_STORAGE_KEY = 'seva_assistant_pos_v1';

function clampPosition(x, y, vw, vh) {
  const maxX = Math.max(EDGE_PAD, vw - BTN_SIZE - EDGE_PAD);
  const maxY = Math.max(EDGE_PAD, vh - BTN_SIZE - EDGE_PAD);
  return {
    x: Math.min(Math.max(EDGE_PAD, x), maxX),
    y: Math.min(Math.max(EDGE_PAD, y), maxY),
  };
}

function snapToNearestEdge(x, y, vw, vh) {
  const clamped = clampPosition(x, y, vw, vh);
  const centerX = clamped.x + BTN_SIZE / 2;
  const snappedX =
    centerX < vw / 2
      ? Math.min(SIDE_MARGIN, Math.max(EDGE_PAD, vw - BTN_SIZE - EDGE_PAD))
      : Math.max(EDGE_PAD, vw - SIDE_MARGIN - BTN_SIZE);
  return { x: snappedX, y: clamped.y };
}

function loadSavedPosition() {
  try {
    const raw = window.localStorage.getItem(POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return snapToNearestEdge(parsed.x, parsed.y, window.innerWidth, window.innerHeight);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export default function SevaAssistant() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isTopBtnVisible, setIsTopBtnVisible] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [customPos, setCustomPos] = useState(() =>
    typeof window !== 'undefined' ? loadSavedPosition() : null
  );
  const [isDragging, setIsDragging] = useState(false);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollBodyRef = useRef(null);
  const customInputRef = useRef(null);
  const thinkingTimerRef = useRef(null);
  const dragStateRef = useRef(null);
  const suppressClickRef = useRef(false);

  // Track viewport resize to keep dragged button & smart panel inside screen
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ w, h });
      setCustomPos((prev) => (prev ? snapToNearestEdge(prev.x, prev.y, w, h) : null));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Sync with ScrollToTop.jsx (appears when scrollTop > 160) so both circles never overlap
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
  }, [history, isThinking, isOpen, isCustomMode]);

  useEffect(() => {
    if (isCustomMode && isOpen) {
      const id = window.setTimeout(() => customInputRef.current?.focus(), 180);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [isCustomMode, isOpen]);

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
    }, 150);
  };

  const handleSelectCategory = (category) => {
    if (isThinking) return;
    setIsCustomMode(false);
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
        text: `Select the issue you are facing under ${category.title}:`,
      }
    );
  };

  const handleSelectOther = () => {
    if (isThinking) return;
    setActiveCategoryId('other');
    setIsCustomMode(true);
    pushWithDelay(
      {
        id: `user-other-${Date.now()}`,
        sender: 'user',
        text: 'Other / Custom Query',
      },
      {
        id: `seva-other-prompt-${Date.now()}`,
        sender: 'seva',
        type: 'other_prompt',
        text: 'Please type your question or describe your issue below, and I will provide a clear solution.',
      }
    );
  };

  const handleSubmitCustomQuery = async (e) => {
    e?.preventDefault();
    const trimmed = customQuery.trim();
    if (!trimmed || isThinking) return;

    setCustomQuery('');
    setHistory((prev) => [
      ...prev,
      {
        id: `user-custom-${Date.now()}`,
        sender: 'user',
        text: trimmed,
      },
    ]);
    setIsThinking(true);

    try {
      const res = await citizenApi.sevaAssist(trimmed);
      const data = res?.data?.data;
      setHistory((prev) => [
        ...prev,
        {
          id: `seva-ai-${Date.now()}`,
          sender: 'seva',
          type: 'answer',
          isAiAnswer: true,
          issue: {
            summary: data?.summary || 'Here is how you can proceed:',
            steps: Array.isArray(data?.steps) ? data.steps : [],
            tip: data?.tip || null,
            action: data?.action || null,
          },
          category: null,
        },
      ]);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Unable to reach Seva AI right now. Please try again or pick a category.';
      setHistory((prev) => [
        ...prev,
        {
          id: `seva-ai-err-${Date.now()}`,
          sender: 'seva',
          type: 'other_prompt',
          text: msg,
        },
      ]);
    } finally {
      setIsThinking(false);
    }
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
    setIsCustomMode(false);
    setActiveCategoryId(null);
    setHistory((prev) => [
      ...prev,
      {
        id: `seva-cats-${Date.now()}`,
        sender: 'seva',
        type: 'categories',
        text: 'Choose a category for your next query:',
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
        text: `Other issues under ${category.title}:`,
      },
    ]);
  };

  const handleReset = () => {
    if (thinkingTimerRef.current) {
      window.clearTimeout(thinkingTimerRef.current);
    }
    setIsThinking(false);
    setIsCustomMode(false);
    setCustomQuery('');
    setActiveCategoryId(null);
    setHistory(INITIAL_HISTORY);
  };

  const handleNavigate = (to) => {
    setIsOpen(false);
    navigate(to);
  };

  const activeCategory = SEVA_CATEGORIES.find((c) => c.id === activeCategoryId) || null;

  // Compute effective button coordinates (default bottom-right, or user's dragged position)
  const rawBtnX = customPos ? customPos.x : viewport.w - 24 - BTN_SIZE;
  const rawBtnY = customPos
    ? customPos.y
    : viewport.h - (isTopBtnVisible ? 92 : 24) - BTN_SIZE;

  const clampedBtn = clampPosition(rawBtnX, rawBtnY, viewport.w, viewport.h);
  // Prevent overlapping the ScrollToTop button if positioned near bottom-right when scrolled
  const nearBottomRight = clampedBtn.x > viewport.w - 104 && clampedBtn.y > viewport.h - 104;
  const effectiveBtnX = clampedBtn.x;
  const effectiveBtnY =
    isTopBtnVisible && nearBottomRight
      ? Math.min(clampedBtn.y, viewport.h - 92 - BTN_SIZE)
      : clampedBtn.y;

  // Smart chat panel placement: open above or below depending on available screen space
  const panelWidth = Math.min(376, viewport.w - 24);
  const spaceAbove = effectiveBtnY - 12;
  const spaceBelow = viewport.h - (effectiveBtnY + BTN_SIZE) - 12;
  const openBelow = spaceAbove < 300 && spaceBelow > spaceAbove;
  const panelMaxHeight = Math.min(
    470,
    Math.max(220, (openBelow ? spaceBelow : spaceAbove) - 12)
  );
  const isOnLeftHalf = effectiveBtnX + BTN_SIZE / 2 < viewport.w / 2;
  const rawPanelLeft = isOnLeftHalf ? effectiveBtnX : effectiveBtnX + BTN_SIZE - panelWidth;
  const panelLeft = Math.max(12, Math.min(rawPanelLeft, viewport.w - panelWidth - 12));

  const panelPositionStyle = {
    left: `${panelLeft}px`,
    width: `${panelWidth}px`,
    ...(openBelow
      ? { top: `${effectiveBtnY + BTN_SIZE + 12}px` }
      : { bottom: `${viewport.h - effectiveBtnY + 12}px` }),
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: effectiveBtnX,
      origY: effectiveBtnY,
      moved: false,
      lastPos: { x: effectiveBtnX, y: effectiveBtnY },
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setIsDragging(true);
    }
    if (drag.moved) {
      const nextPos = clampPosition(drag.origX + dx, drag.origY + dy, viewport.w, viewport.h);
      drag.lastPos = nextPos;
      setCustomPos(nextPos);
    }
  };

  const handlePointerEnd = (e) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      suppressClickRef.current = true;
      const snappedPos = snapToNearestEdge(drag.lastPos.x, drag.lastPos.y, viewport.w, viewport.h);
      setIsDragging(false);
      setCustomPos(snappedPos);
      try {
        window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(snappedPos));
      } catch {
        // ignore storage errors
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    dragStateRef.current = null;
  };

  const handleToggleOpen = () => {
    if (suppressClickRef.current) return;
    setIsOpen((prev) => !prev);
  };

  return (
    <>
      {/* Guided Seva Chat Window — smartly opens above or below depending on circle position */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Seva Citizen Assistant"
          style={panelPositionStyle}
          className={`fixed z-[9998] print:hidden no-print ${
            isDragging ? '' : 'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          }`}
        >
          <div
            style={{ maxHeight: `${panelMaxHeight}px` }}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            {/* Clean Official Navy Header */}
            <div className="bg-[#0b2545] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Headset className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold tracking-tight text-white leading-tight">
                    Seva Assistant
                  </h2>
                  <p className="text-[11px] text-slate-300 truncate leading-tight mt-0.5">
                    {activeCategoryId === 'other'
                      ? 'Other • Custom Query'
                      : activeCategory
                      ? activeCategory.title
                      : 'JanSahayata Citizen Desk'}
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
                  <RotateCcw className="w-3.5 h-3.5" />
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

            {/* Conversation Body */}
            <div
              ref={scrollBodyRef}
              className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f8fafc]"
            >
              {history.map((item, idx) => {
                const isLatest = idx === history.length - 1;

                if (item.sender === 'user') {
                  return (
                    <div key={item.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-xl rounded-br-xs bg-[#0b2545] text-white px-3 py-2 text-xs font-medium shadow-xs">
                        {item.text}
                      </div>
                    </div>
                  );
                }

                if (item.type === 'categories') {
                  return (
                    <div key={item.id} className="space-y-2.5">
                      <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs px-3.5 py-2.5 text-xs text-slate-700 shadow-2xs leading-relaxed">
                        {item.text}
                      </div>

                      <div className="space-y-1.5">
                        {SEVA_CATEGORIES.map((cat) => {
                          const Icon = CATEGORY_ICONS[cat.iconName] || MessagesSquare;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleSelectCategory(cat)}
                              className="group w-full text-left bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#0b2545] rounded-lg px-3 py-2 transition-all flex items-center justify-between gap-2.5 cursor-pointer shadow-2xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-7 h-7 rounded-md bg-slate-100 group-hover:bg-[#0b2545] text-[#0b2545] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#0b2545] truncate">
                                    {cat.title}
                                  </div>
                                  <div className="text-[10.5px] text-slate-500 truncate">
                                    {cat.subtitle}
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0b2545] shrink-0 transition-transform group-hover:translate-x-0.5" />
                            </button>
                          );
                        })}

                        {/* Other / Custom Query Option */}
                        <button
                          type="button"
                          onClick={handleSelectOther}
                          className="group w-full text-left bg-white hover:bg-slate-50 border border-dashed border-slate-300 hover:border-[#0b2545] rounded-lg px-3 py-2 transition-all flex items-center justify-between gap-2.5 cursor-pointer shadow-2xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-md bg-slate-100 group-hover:bg-[#0b2545] text-[#0b2545] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                              <MessageSquarePlus className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#0b2545] truncate">
                                Other
                              </div>
                              <div className="text-[10.5px] text-slate-500 truncate">
                                Ask any custom question or describe your issue
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0b2545] shrink-0 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  );
                }

                if (item.type === 'other_prompt') {
                  return (
                    <div key={item.id} className="space-y-2">
                      <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs px-3.5 py-2.5 text-xs text-slate-700 shadow-2xs leading-relaxed">
                        {item.text}
                      </div>
                      {isLatest && (
                        <button
                          type="button"
                          onClick={handleShowCategories}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0b2545] cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>All Categories</span>
                        </button>
                      )}
                    </div>
                  );
                }

                if (item.type === 'issues') {
                  return (
                    <div key={item.id} className="space-y-2">
                      <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs px-3.5 py-2.5 text-xs text-slate-700 shadow-2xs leading-relaxed">
                        {item.text}
                      </div>

                      <div className="space-y-1.5">
                        {item.issues.map((issue) => (
                          <button
                            key={issue.id}
                            type="button"
                            onClick={() => handleSelectIssue(issue, item.category)}
                            className="w-full text-left bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#0b2545] rounded-lg px-3 py-2.5 transition-all flex items-center justify-between gap-2 cursor-pointer group shadow-2xs"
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
                      <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs p-3.5 shadow-2xs space-y-2.5">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#046a38] shrink-0 mt-0.5" />
                          <p className="text-xs font-semibold text-[#0b2545] leading-snug">
                            {issue.summary}
                          </p>
                        </div>

                        <ol className="space-y-1.5">
                          {issue.steps.map((step, sIdx) => (
                            <li
                              key={sIdx}
                              className="flex items-start gap-2 text-[11.5px] text-slate-700 leading-relaxed"
                            >
                              <span className="w-4 h-4 rounded-full bg-slate-100 text-[#0b2545] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                {sIdx + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>

                        {issue.tip && (
                          <div className="bg-slate-50 border-l-2 border-[#0b2545] rounded-r-md px-2.5 py-2 flex items-start gap-2">
                            <Info className="w-3.5 h-3.5 text-[#0b2545] shrink-0 mt-0.5" />
                            <p className="text-[11px] text-slate-600 leading-snug">{issue.tip}</p>
                          </div>
                        )}

                        {issue.action && (
                          <button
                            type="button"
                            onClick={() => handleNavigate(issue.action.to)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2545] hover:bg-[#13315c] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>{issue.action.label}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isLatest && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {category && (
                            <button
                              type="button"
                              onClick={() => handleMoreInCategory(category)}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-[#0b2545] text-[11px] font-semibold text-[#0b2545] transition-colors cursor-pointer"
                            >
                              More in {category.title}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleShowCategories}
                            className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-[#0b2545] text-[11px] font-semibold text-slate-600 hover:text-[#0b2545] transition-colors cursor-pointer"
                          >
                            All Categories
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                return null;
              })}

              {isThinking && (
                <div className="inline-flex bg-white border border-slate-200 rounded-xl rounded-tl-xs px-3 py-2 items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                </div>
              )}
            </div>

            {/* Custom Query Input Bar (shown when user selects "Other") */}
            {isCustomMode && (
              <form
                onSubmit={handleSubmitCustomQuery}
                className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  ref={customInputRef}
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  disabled={isThinking}
                  maxLength={800}
                  placeholder="Type your question or issue..."
                  className="flex-1 text-xs bg-slate-50 border border-slate-200 focus:border-[#0b2545] focus:bg-white rounded-lg px-3 py-2 outline-none text-slate-800 placeholder:text-slate-400 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isThinking || customQuery.trim().length < 3}
                  aria-label="Send query"
                  className="w-8 h-8 rounded-lg bg-[#0b2545] hover:bg-[#13315c] disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isThinking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Draggable Floating Seva Circle Button — move anywhere, lifts above "Top" on scroll */}
      <div
        style={{
          left: `${effectiveBtnX}px`,
          top: `${effectiveBtnY}px`,
        }}
        className={`fixed z-[9999] print:hidden no-print ${
          isDragging ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
        }`}
      >
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClick={handleToggleOpen}
          aria-label={isOpen ? 'Close Seva Assistant' : 'Open Seva Assistant (drag to move)'}
          aria-expanded={isOpen}
          title="Seva (Drag to move)"
          className={`group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#0b2545] hover:bg-[#13315c] text-white shadow-xl border border-white/15 focus:outline-none touch-none select-none ${
            isDragging
              ? 'cursor-grabbing scale-105'
              : 'cursor-grab hover:scale-105 active:scale-95 transition-transform duration-300'
          }`}
        >
          {isOpen ? (
            <X className="w-5 h-5 text-white pointer-events-none" />
          ) : (
            <MessagesSquare className="w-5 h-5 text-white transition-transform duration-200 group-hover:scale-105 pointer-events-none" />
          )}

          {/* Desktop Hover Tooltip (flips side automatically based on screen half) */}
          {!isOpen && !isDragging && (
            <span
              className={`absolute ${
                isOnLeftHalf ? 'left-full ml-3.5' : 'right-full mr-3.5'
              } px-2.5 py-1 bg-[#0b2545] text-white text-xs font-semibold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-xl border border-slate-800 hidden sm:flex items-center gap-1.5`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff671f]" />
              <span>Seva</span>
            </span>
          )}
        </button>
      </div>
    </>
  );
}
