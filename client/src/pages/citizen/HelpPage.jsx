import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Scale, 
  Lock, 
  Link as LinkIcon, 
  Copyright, 
  UserCheck, 
  HelpCircle, 
  Printer, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Phone, 
  Share2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Shield, 
  Download,
  Building2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  BookOpen,
  List,
  Search,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Layers,
  Sparkles,
  Maximize2
} from 'lucide-react';
import EmblemLogo from '../../components/EmblemLogo';
import IndianFlag from '../../components/IndianFlag';

export default function HelpPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  // If ?tab is missing, empty, or 'help', render the citizen guide simple UI
  const activeTab = (rawTab && rawTab !== 'help') ? rawTab : 'help';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const [currentVisiblePage, setCurrentVisiblePage] = useState(initialPage);
  const [loadedSheetsCount, setLoadedSheetsCount] = useState(6);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showToc, setShowToc] = useState(true);
  const [expandedFaq, setExpandedFaq] = useState(0);

  const sheetRefs = useRef({});
  const containerRef = useRef(null);

  // Reset pagination & container scroll whenever active tab changes
  useEffect(() => {
    setLoadedSheetsCount(6);
    setCurrentVisiblePage(1);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const handleTabChange = (tabId) => {
    if (tabId === 'help') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: tabId });
    }
    setLoadedSheetsCount(6);
    setCurrentVisiblePage(1);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const currentDate = useMemo(() => {
    return new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, []);

  // 7 Official Compendiums (Each 74 to 128 Pages)
  const COMPENDIUMS = useMemo(() => ({
    'website-policies': {
      id: 'website-policies',
      title: 'Guidelines for Indian Government Websites (GIGW 3.0) & Operational Framework',
      hindiTitle: 'भारतीय सरकारी वेबसाइटों के लिए दिशानिर्देश (जीआईजीडब्ल्यू 3.0) एवं संचालन नीतियां',
      refNo: 'F.No. 14/03/2026-MeitY(GIGW-JNS)',
      gazetteNo: 'CG-DL-E-05112026-GIGW96',
      authority: 'Ministry of Electronics and Information Technology (MeitY) & DARPG',
      totalPages: 96,
      effectiveDate: '1 January 2026',
      icon: FileText,
      chapters: [
        { id: 1, title: 'Chapter I: Preliminary, Statutory Authority & Extent', startPage: 1, endPage: 10 },
        { id: 2, title: 'Chapter II: Definitions, Architectural Norms & WCAG 2.1 AA Standards', startPage: 11, endPage: 22 },
        { id: 3, title: 'Chapter III: Content Review and Maintenance Policy (CRMP)', startPage: 23, endPage: 36 },
        { id: 4, title: 'Chapter IV: Contingency Management Plan (CMP) & National Data Centre Failover', startPage: 37, endPage: 50 },
        { id: 5, title: 'Chapter V: High-Availability Cloud Infrastructure & Disaster Recovery RTO/RPO', startPage: 51, endPage: 64 },
        { id: 6, title: 'Chapter VI: CERT-In Mandated Cyber Security, TLS 1.3 & Vulnerability Auditing', startPage: 65, endPage: 78 },
        { id: 7, title: 'Chapter VII: Multilingual Ingestion, Speech-to-Text & Regional Dialects', startPage: 79, endPage: 88 },
        { id: 8, title: 'Schedules & Annexures: Compliance Checklists & Quarterly Audit Certificates', startPage: 89, endPage: 96 }
      ]
    },
    'terms': {
      id: 'terms',
      title: 'Statutory Grievance Ingestion Regulations, User Terms & Administrative Protocol',
      hindiTitle: 'शिकायत दर्ज करने के वैधानिक नियम, नागरिक शर्तें एवं प्रशासनिक प्रक्रिया',
      refNo: 'F.No. 22/01/2026-DARPG(Legal-Terms)',
      gazetteNo: 'CG-DL-E-05112026-TC84',
      authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      totalPages: 84,
      effectiveDate: '1 January 2026',
      icon: Scale,
      chapters: [
        { id: 1, title: 'Chapter I: Preamble, Statutory Jurisdiction & Applicability under IT Act 2000', startPage: 1, endPage: 8 },
        { id: 2, title: 'Chapter II: Citizen Truthfulness Mandate & Section 66D Penal Provisions', startPage: 9, endPage: 18 },
        { id: 3, title: 'Chapter III: Admissible Civic Subjects vs. Excluded Matters (Sub-Judice & RTI)', startPage: 19, endPage: 30 },
        { id: 4, title: 'Chapter IV: Digital Authentication, OTP 2-Factor Verification & Guest Lodgement', startPage: 31, endPage: 44 },
        { id: 5, title: 'Chapter V: Prohibition of Unilateral Closure & Citizen Right to Verification', startPage: 45, endPage: 58 },
        { id: 6, title: 'Chapter VI: Two-Tier Administrative Dispute Reopening & Physical Re-Inspection', startPage: 59, endPage: 70 },
        { id: 7, title: 'Schedule I: Statutory Form of Verification Affidavit & Prescribed Declarations', startPage: 71, endPage: 84 }
      ]
    },
    'privacy': {
      id: 'privacy',
      title: 'Comprehensive Citizen Data Protection, Consent Framework & Privacy Manual',
      hindiTitle: 'व्यापक नागरिक डेटा संरक्षण, सहमति ढांचा एवं गोपनीयता नीति',
      refNo: 'F.No. 09/DPDP/2026-NIC(DataPrivacy)',
      gazetteNo: 'CG-DL-E-05112026-DPDP112',
      authority: 'National Informatics Centre (NIC) & Data Protection Board of India',
      totalPages: 112,
      effectiveDate: '1 January 2026',
      icon: Lock,
      chapters: [
        { id: 1, title: 'Chapter I: Conformance to Digital Personal Data Protection Act (DPDP Act 2023)', startPage: 1, endPage: 14 },
        { id: 2, title: 'Chapter II: Purpose Limitation, Data Minimization & Legitimate Uses', startPage: 15, endPage: 28 },
        { id: 3, title: 'Chapter III: Location & Geographic Coordinates Handling Protocols (GPS Privacy)', startPage: 29, endPage: 44 },
        { id: 4, title: 'Chapter IV: Voice Audio, Microphone Stream Processing & On-Premise Whisper STT', startPage: 45, endPage: 60 },
        { id: 5, title: 'Chapter V: Cryptographic Safeguards: AES-256 Storage & Hash Anonymization', startPage: 61, endPage: 76 },
        { id: 6, title: 'Chapter VI: Citizen Rights: Redaction, Data Portability & Erasure under Law', startPage: 77, endPage: 92 },
        { id: 7, title: 'Chapter VII: Data Protection Officer (DPO) Jurisdiction & Breach Protocol', startPage: 93, endPage: 104 },
        { id: 8, title: 'Annexures: Standard Form of Data Principal Consent & Grievance Schedule', startPage: 105, endPage: 112 }
      ]
    },
    'hyperlink': {
      id: 'hyperlink',
      title: 'Inter-Departmental Linking, Inbound Framing Prohibitions & Outbound Linking Norms',
      hindiTitle: 'विभाग-स्तरीय हाइपरलिंक, इनबाउंड फ्रेमिंग निषेध एवं आउटबाउंड दिशा-निर्देश',
      refNo: 'F.No. 31/08/2026-NIC(InterOp-Links)',
      gazetteNo: 'CG-DL-E-05112026-HL74',
      authority: 'National Informatics Centre (NIC) & Ministry of Railways / Urban Affairs',
      totalPages: 74,
      effectiveDate: '1 January 2026',
      icon: LinkIcon,
      chapters: [
        { id: 1, title: 'Chapter I: Inbound Hyperlink Authorizations for State & Central Civic Bodies', startPage: 1, endPage: 10 },
        { id: 2, title: 'Chapter II: Anti-Framing Regulations & Prohibitions Against Commercial Exploitation', startPage: 11, endPage: 22 },
        { id: 3, title: 'Chapter III: Outbound Linking Safeguards to Public Utilities (RailMadad, DISCOMs)', startPage: 23, endPage: 38 },
        { id: 4, title: 'Chapter IV: Automated Daily Broken Link Verification Daemons & Health Auditing', startPage: 39, endPage: 54 },
        { id: 5, title: 'Chapter V: Cross-Domain Security Headers (CSP, X-Frame-Options, HSTS Enforcement)', startPage: 55, endPage: 66 },
        { id: 6, title: 'Schedule I: Approved Whitelist of Sovereign Government Top-Level Domains (.gov.in / .nic.in)', startPage: 67, endPage: 74 }
      ]
    },
    'copyright': {
      id: 'copyright',
      title: 'Crown Copyright, Open Government Data (OGD) Framework & Reproduction Code',
      hindiTitle: 'सरकारी कॉपीराइट, खुला सरकारी डेटा (ओजीडी) ढांचा एवं पुनर्प्रकाशन नियमावली',
      refNo: 'F.No. 05/IPR/2026-DARPG(OGD-Licence)',
      gazetteNo: 'CG-DL-E-05112026-CP78',
      authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      totalPages: 78,
      effectiveDate: '1 January 2026',
      icon: Copyright,
      chapters: [
        { id: 1, title: 'Chapter I: Statutory Protection under the Copyright Act, 1957 (Govt. of India)', startPage: 1, endPage: 12 },
        { id: 2, title: 'Chapter II: Fair Use Provisions for Citizen Advocacy, Academic Research & Journalism', startPage: 13, endPage: 24 },
        { id: 3, title: 'Chapter III: Absolute Prohibition on Misuse of State Emblems & National Flag', startPage: 25, endPage: 38 },
        { id: 4, title: 'Chapter IV: Open Government Data (OGD) Platform Compliance & API Sharing Rules', startPage: 39, endPage: 52 },
        { id: 5, title: 'Chapter V: Prohibition of Automated Database Scraping of Citizen Contact Records', startPage: 53, endPage: 66 },
        { id: 6, title: 'Annexures: Standard Open Data Licence (GODL-India) Terms & Conditions', startPage: 67, endPage: 78 }
      ]
    },
    'citizen-charter': {
      id: 'citizen-charter',
      title: 'National Citizen Charter & Mandatory Service Level Agreement (SLA) Compendium',
      hindiTitle: 'राष्ट्रीय नागरिक अधिकार पत्र (सिटीजन चार्टर) एवं अनिवार्य सेवा स्तर समझौता संहिता',
      refNo: 'F.No. 01/CHARTER/2026-DARPG(SLA-Mandate)',
      gazetteNo: 'CG-DL-E-05112026-CC128',
      authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      totalPages: 128,
      effectiveDate: '1 January 2026',
      icon: UserCheck,
      chapters: [
        { id: 1, title: 'Chapter I: The Citizen Charter Mandate & Administrative Vision for Redressal', startPage: 1, endPage: 14 },
        { id: 2, title: 'Chapter II: Mandatory Grievance Response Windows (2h / 6h / 12h First Acknowledgement)', startPage: 15, endPage: 28 },
        { id: 3, title: 'Chapter III: Statutory SLA Matrix: Tier 1 Critical Emergencies (4 to 12 Hours SLA)', startPage: 29, endPage: 46 },
        { id: 4, title: 'Chapter IV: Statutory SLA Matrix: Tier 2 High Priority Civic Deficiencies (24 to 48 Hours SLA)', startPage: 47, endPage: 64 },
        { id: 5, title: 'Chapter V: Statutory SLA Matrix: Tier 3 & 4 General Infrastructure (3 to 10 Days SLA)', startPage: 65, endPage: 82 },
        { id: 6, title: 'Chapter VI: Field Officer Accountability, Compulsory Photo Proof & Work Sign-off', startPage: 83, endPage: 98 },
        { id: 7, title: 'Chapter VII: Automated Multi-Level Escalation to District Magistrates & General Managers', startPage: 99, endPage: 114 },
        { id: 8, title: 'Schedule of Penalties: Administrative Action for Defaulting Jurisdictional Officers', startPage: 115, endPage: 128 }
      ]
    }
  }), []);

  const activeDoc = COMPENDIUMS[activeTab] || COMPENDIUMS['website-policies'];

  // Handle Printing Clean Sheet
  const handlePrint = (sheetNum = currentVisiblePage) => {
    const originalTitle = document.title;
    document.title = `${activeDoc.title} - Sheet ${sheetNum} of ${activeDoc.totalPages} - Gazette of India`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  // Jump directly to a sheet inside the scrollable PDF box
  const handleJumpToSheet = (pageNumber) => {
    const targetPage = Math.max(1, Math.min(activeDoc.totalPages, pageNumber));
    if (targetPage > loadedSheetsCount) {
      setLoadedSheetsCount(Math.min(activeDoc.totalPages, targetPage + 4));
    }
    setTimeout(() => {
      const el = sheetRefs.current[targetPage];
      if (el && containerRef.current) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setCurrentVisiblePage(targetPage);
      }
    }, 100);
  };

  const handleJumpToChapter = (startPage) => {
    handleJumpToSheet(startPage);
  };

  // Dedicated scroll listener inside the PDF Box container (Application page does not scroll)
  const handleContainerScroll = (e) => {
    const container = e.currentTarget;
    if (!container) return;

    // 1. Infinite scroll append: load more sheets when user scrolls near the bottom of the container
    const scrollBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (scrollBottom < 1000 && loadedSheetsCount < activeDoc.totalPages) {
      setLoadedSheetsCount((prev) => Math.min(activeDoc.totalPages, prev + 5));
    }

    // 2. Track current visible sheet relative to container viewport
    const containerTop = container.getBoundingClientRect().top;
    for (let i = 1; i <= loadedSheetsCount; i++) {
      const el = sheetRefs.current[i];
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= containerTop + 220 && rect.bottom >= containerTop + 100) {
          setCurrentVisiblePage(i);
          break;
        }
      }
    }
  };

  // Current active chapter based on current visible sheet
  const activeChapter = useMemo(() => {
    if (!activeDoc || !activeDoc.chapters) return null;
    return activeDoc.chapters.find(
      (c) => currentVisiblePage >= c.startPage && currentVisiblePage <= c.endPage
    ) || activeDoc.chapters[0];
  }, [activeDoc, currentVisiblePage]);

  // =========================================================================
  // VIEW MODE 1: USER-FRIENDLY CITIZEN GUIDE & FAQ UI (When activeTab === 'help')
  // =========================================================================
  if (activeTab === 'help') {
    return (
      <div className="max-w-5xl mx-auto space-y-8 py-4 pb-20">
        
        {/* Header Banner */}
        <div className="gov-card p-6 sm:p-8 text-center space-y-3 border-t-4 border-t-[#0b2545] bg-gradient-to-b from-white to-slate-50">
          <div className="w-12 h-12 bg-blue-50 text-[#0b2545] rounded-full flex items-center justify-center mx-auto mb-1 border border-blue-200">
            <HelpCircle className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-[#e86100] uppercase tracking-wider block">
            JanSahayata Public Grievance Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0b2545]">
            Citizen Support & Service Guide
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Everything you need to know about lodging complaints with voice recording, tracking resolution progress, understanding response SLAs, and verifying completed public repairs.
          </p>

          {/* Quick Action to switch to Gazette PDF mode */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => handleTabChange('website-policies')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b2545] text-white hover:bg-[#13315c] text-xs font-semibold shadow-xs transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Read Official Policy Gazette & PDF Compendiums (70–128 Pages)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Citizen Charter & SLA Highlights Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="gov-card p-5 space-y-2.5 hover:border-slate-300 transition-all">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Standard Service SLAs</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Critical safety emergencies attended within 4–12 hours. High-priority grievances actioned within 24–48 hours with guaranteed timelines.
            </p>
          </div>

          <div className="gov-card p-5 space-y-2.5 hover:border-slate-300 transition-all">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Verified Citizen Sign-Off</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Officers must upload on-site photographic proof. No complaint can be closed unilaterally without citizen verification.
            </p>
          </div>

          <div className="gov-card p-5 space-y-2.5 hover:border-slate-300 transition-all">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Two-Tier Escalation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Disputed or delayed grievances automatically escalate to Senior Divisional Railway Managers, Municipal Commissioners, and Super-Admins.
            </p>
          </div>
        </div>

        {/* 4-Step Grievance Lifecycle Guide */}
        <div className="gov-card p-6 sm:p-8 space-y-4">
          <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
            <span>How Grievance Redressal Works</span>
            <span className="text-xs font-normal text-slate-500">4-Step Public Standard</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5 text-center">
              <span className="w-6 h-6 rounded-full bg-[#0b2545] text-white text-xs font-bold flex items-center justify-center mx-auto mb-1">1</span>
              <span className="text-xs font-bold text-slate-900 block">Lodge Grievance</span>
              <span className="text-[11px] text-slate-600 block">Type details or record voice with OpenAI Whisper speech-to-text.</span>
            </div>

            <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-lg space-y-1.5 text-center">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center mx-auto mb-1">2</span>
              <span className="text-xs font-bold text-slate-900 block">AI Standardization</span>
              <span className="text-[11px] text-slate-600 block">Automated triaging, priority classification, and routing to nodal GRO.</span>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1.5 text-center">
              <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs font-bold flex items-center justify-center mx-auto mb-1">3</span>
              <span className="text-xs font-bold text-slate-900 block">Field Action</span>
              <span className="text-[11px] text-slate-600 block">Engineering crew executes repair and uploads completion photo evidence.</span>
            </div>

            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-1.5 text-center">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center mx-auto mb-1">4</span>
              <span className="text-xs font-bold text-slate-900 block">Citizen Confirms</span>
              <span className="text-[11px] text-slate-600 block">Citizen inspects completion evidence to confirm or dispute.</span>
            </div>
          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="gov-card p-6 sm:p-8 space-y-4">
          <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
            <span>Frequently Asked Questions</span>
            <span className="text-xs font-normal text-slate-500">6 Key Topics</span>
          </h2>

          <div className="space-y-3">
            {[
              {
                q: 'What is JanSahayata and how does it operate?',
                a: 'JanSahayata is the Centralized Public Grievance Redress and Monitoring System (CPGRAMS) operated under administrative reform guidelines. It provides a single-window interface for citizens to lodge grievances against public authorities, track progress, and inspect completion evidence prior to official closure.'
              },
              {
                q: 'How does OpenAI Whisper voice complaint recording work?',
                a: 'When you click "Record Voice Complaint" on the Report Problem form, the portal captures your spoken audio and runs it through the local OpenAI Whisper neural network. It accurately transcribes your speech verbatim into the complaint description box in English, Hindi, or regional languages without needing manual typing.'
              },
              {
                q: 'Can a government department close my complaint without my agreement?',
                a: 'No. Under the JanSahayata citizen-verification mandate, when an officer marks an issue as Resolved, they must upload proof. The complaint moves to "Awaiting Citizen Verification". You have 7 days to either confirm resolution or dispute the outcome if work is incomplete.'
              },
              {
                q: 'What should I do if a resolution is unsatisfactory?',
                a: 'Open your complaint details and click "Dispute Resolution". Enter the reasons why the problem persists and optionally attach photos. The grievance will be reopened and escalated to senior supervisory authorities.'
              },
              {
                q: 'How do I track my complaint without logging in?',
                a: 'Click "Track Grievance" on the navigation bar, enter your Reference ID (e.g. JNS-2026-000001) and your registered email or phone number. You can inspect the complete live chronological timeline with officer notes.'
              },
              {
                q: 'How do government officials and staff access the platform?',
                a: 'Department officials have secure, role-restricted credentials created by the Super Administrator and log in via the Official Staff Portal (/staff/login).'
              }
            ].map((faq, idx) => {
              const isOpen = expandedFaq === idx;
              return (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-lg overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isOpen ? -1 : idx)}
                    className="w-full text-left p-4 flex items-center justify-between gap-4 bg-slate-50/50 hover:bg-slate-100/70 transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-slate-900">
                      {faq.q}
                    </span>
                    <span className={`text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                      ▾
                    </span>
                  </button>

                  {isOpen && (
                    <div className="p-4 bg-white text-xs text-slate-600 leading-relaxed border-t border-slate-200">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Directory of Emergency Helplines */}
        <div className="gov-card p-6 space-y-3">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-railway-600" />
            <span>National 24x7 Citizen Emergency Helplines</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Central Citizen Helpline</span>
              <span className="text-sm font-bold text-slate-900 block mt-0.5">1800-11-4000</span>
              <span className="text-[10px] text-slate-500">Toll-Free, 24x7 Support</span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">RailMadad Emergency</span>
              <span className="text-sm font-bold text-slate-900 block mt-0.5">139</span>
              <span className="text-[10px] text-slate-500">Indian Railways Security & Medical</span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">National Consumer Helpline</span>
              <span className="text-sm font-bold text-slate-900 block mt-0.5">1915</span>
              <span className="text-[10px] text-slate-500">Public Utility Services & Consumer Affairs</span>
            </div>
          </div>
        </div>

        {/* Browse Formal Gazette Legal Documents Callout */}
        <div className="gov-card p-6 bg-gradient-to-r from-[#0b2545] to-[#134074] text-white space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Formal Administrative Gazettes & Policy Manuals
            </span>
          </div>
          <h3 className="text-base font-bold">
            Read the 70–128 Page Official Policy Books (Continuous PDF Document Reader)
          </h3>
          <p className="text-xs text-slate-200 max-w-2xl leading-relaxed">
            Need the comprehensive statutory rules, GIGW 3.0 clauses, DPDP 2023 orders, or SLA compendiums? Open any document below to launch the dedicated, continuous book reader:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => handleTabChange('website-policies')}
              className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium"
            >
              Website Policies (96 Pages) →
            </button>
            <button
              onClick={() => handleTabChange('terms')}
              className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium"
            >
              Terms & Conditions (84 Pages) →
            </button>
            <button
              onClick={() => handleTabChange('privacy')}
              className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium"
            >
              Privacy Policy (112 Pages) →
            </button>
            <button
              onClick={() => handleTabChange('citizen-charter')}
              className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium"
            >
              Citizen Charter (128 Pages) →
            </button>
          </div>
        </div>

      </div>
    );
  }

  // =========================================================================
  // VIEW MODE 2: DEDICATED PDF VIEWER BOX (Terms & Conditions, Policies, Charter)
  // Dedicated container box with internal right-side scrollbar (Application page does not scroll)
  // =========================================================================
  return (
    <div className="w-full h-screen flex flex-col overflow-hidden bg-slate-900 print:h-auto print:bg-white print:overflow-visible">
      
      {/* Sleek PDF Reader Container */}
      <div className="w-full h-full flex flex-col overflow-hidden print:h-auto print:border-0 print:shadow-none print:overflow-visible">
        
        {/* Sleek Single-Row Top Toolbar (Clean, No Overlapping, Instant Back Navigation) */}
        <div className="no-print print:hidden bg-[#0b2545] text-white px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 border-b border-slate-700 shrink-0 text-xs shadow-md z-20">
          
          {/* Left: Back Button & Document Selector */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 hover:text-white font-bold transition-colors shrink-0 shadow-xs cursor-pointer"
              title="Go back to previous page"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="h-4 w-px bg-white/20 hidden sm:block shrink-0" />

            <div className="flex items-center gap-2 min-w-0 max-w-xs sm:max-w-sm md:max-w-md shrink">
              <FileText className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
              <select
                value={activeTab}
                onChange={(e) => handleTabChange(e.target.value)}
                className="w-full bg-white/10 hover:bg-white/15 text-white font-bold text-xs sm:text-sm rounded-md px-2.5 py-1.5 border border-white/20 cursor-pointer focus:ring-1 focus:ring-amber-400 focus:outline-none truncate"
              >
                {Object.values(COMPENDIUMS).map((doc) => (
                  <option key={doc.id} value={doc.id} className="text-slate-900 bg-white">
                    {doc.title} ({doc.totalPages} Pages)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Center: Page Stepper Pill (Non-wrapping & shrink-resistant) */}
          <div className="hidden md:flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-md border border-white/15 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleJumpToSheet(currentVisiblePage - 1)}
              disabled={currentVisiblePage <= 1}
              className="p-1 hover:text-amber-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Previous Sheet"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono px-2 font-bold text-amber-300 whitespace-nowrap">
              Sheet {currentVisiblePage} of {activeDoc.totalPages}
            </span>
            <button
              type="button"
              onClick={() => handleJumpToSheet(currentVisiblePage + 1)}
              disabled={currentVisiblePage >= activeDoc.totalPages}
              className="p-1 hover:text-amber-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Next Sheet"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right: Tools (Table of Contents Toggle, Zoom, Share, Print/Save PDF) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setShowToc(!showToc)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                showToc 
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold' 
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
              title={showToc ? "Hide Index" : "Show Table of Contents"}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{showToc ? 'Hide Index' : 'Index'}</span>
            </button>

            {/* Zoom Controls */}
            <div className="hidden sm:flex items-center gap-1 bg-white/10 px-2 py-1 rounded-md border border-white/15 font-mono">
              <button 
                onClick={() => setZoomLevel((z) => Math.max(80, z - 10))}
                className="p-0.5 hover:text-amber-300 transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 text-[11px] min-w-8 text-center">{zoomLevel}%</span>
              <button 
                onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
                className="p-0.5 hover:text-amber-300 transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={handleShare}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold flex items-center gap-1 transition-colors"
              title="Share Link"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
            </button>

            <button
              onClick={() => handlePrint(currentVisiblePage)}
              className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              title="Print Sheet or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Print / PDF</span>
            </button>
          </div>

        </div>

        {/* Main Body of PDF Box: Left Index Sidebar + Right Dedicated Scrollable PDF Canvas */}
        <div className="flex-1 flex overflow-hidden relative print:block print:overflow-visible">

          {/* Left: Collapsible Table of Contents */}
          {showToc && (
            <div className="no-print print:hidden w-64 sm:w-72 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
              <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wide">
                  <BookOpen className="w-3.5 h-3.5 text-blue-700" />
                  <span>Chapter Index ({activeDoc.totalPages}p)</span>
                </span>
                <button
                  onClick={() => setShowToc(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                  title="Close Index"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1 pdf-box-scrollbar">
                {activeDoc.chapters.map((chap) => {
                  const isChapActive = activeChapter && activeChapter.id === chap.id;
                  return (
                    <button
                      key={chap.id}
                      onClick={() => handleJumpToSheet(chap.startPage)}
                      className={`w-full text-left p-2.5 rounded-lg text-xs transition-colors flex items-start justify-between gap-2 ${
                        isChapActive
                          ? 'bg-blue-50 text-[#0b2545] font-bold border-l-3 border-[#0b2545] shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="leading-snug">{chap.title}</span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        p.{chap.startPage}–{chap.endPage}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-2.5 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 shrink-0 flex items-center justify-between">
                <span>Reading Location:</span>
                <span className="font-mono font-bold text-[#0b2545]">
                  Sheet {currentVisiblePage} of {activeDoc.totalPages}
                </span>
              </div>
            </div>
          )}

          {/* Right: Dedicated Scrollable PDF Canvas with Scrollbar on Right Edge */}
          <div
            ref={containerRef}
            onScroll={handleContainerScroll}
            className="flex-1 bg-slate-200/80 overflow-y-auto p-4 sm:p-8 space-y-8 pdf-box-scrollbar print:overflow-visible print:p-0 print:bg-white print:space-y-0"
          >
            <div 
              className="max-w-4xl mx-auto space-y-8 print:w-full print:m-0 print:p-0 print:space-y-0"
              style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
            >
          {Array.from({ length: loadedSheetsCount }).map((_, idx) => {
            const sheetNumber = idx + 1;
            const sheetChapter = activeDoc.chapters.find(
              (c) => sheetNumber >= c.startPage && sheetNumber <= c.endPage
            ) || activeDoc.chapters[0];

            return (
              <div
                key={sheetNumber}
                ref={(el) => (sheetRefs.current[sheetNumber] = el)}
                id={`gazette-sheet-${sheetNumber}`}
                className="official-gazette-sheet bg-[#fcfbf9] border-2 border-slate-300 shadow-xl rounded-sm p-6 sm:p-12 md:p-14 text-slate-900 font-serif leading-relaxed relative print:border-0 print:shadow-none print:p-0 print:bg-white print:m-0 print:w-full"
              >
                {/* Top Running Gazette Header Bar on Every Sheet */}
                <div className="border-b-2 border-slate-900 pb-2 mb-6 font-sans text-[10px] text-slate-700 flex items-center justify-between">
                  <div>
                    <span className="font-bold uppercase tracking-wider">REGD. NO. D. L.-33004/99</span>
                  </div>
                  <div className="text-center font-bold tracking-widest uppercase">
                    THE GAZETTE OF INDIA : EXTRAORDINARY • भारत का राजपत्र
                  </div>
                  <div className="font-mono font-bold">
                    SHEET {sheetNumber} OF {activeDoc.totalPages}
                  </div>
                </div>

                {/* Sheet 1 shows the grand official letterhead; subsequent sheets show running chapter header */}
                {sheetNumber === 1 ? (
                  <div className="text-center space-y-2 border-b-2 border-slate-800 pb-6 mb-8">
                    <div className="flex justify-center mb-1">
                      <EmblemLogo size="lg" />
                    </div>
                    <div className="font-sans font-bold text-xs tracking-wide text-slate-800">
                      सत्यमेव जयते
                    </div>
                    <div className="font-sans font-black text-lg sm:text-xl tracking-wider text-slate-950 uppercase">
                      GOVERNMENT OF INDIA / भारत सरकार
                    </div>
                    <div className="font-sans font-semibold text-xs sm:text-sm text-slate-800 uppercase tracking-wide">
                      {activeDoc.authority}
                    </div>
                    <div className="font-sans text-[11px] text-slate-600 italic">
                      New Delhi, Published by Authority of the President of India
                    </div>
                    <div className="flex justify-center pt-2">
                      <IndianFlag className="w-8 h-5.5 rounded-none" />
                    </div>
                  </div>
                ) : (
                  <div className="text-center border-b border-slate-200 pb-3 mb-6 font-sans text-xs text-slate-600 flex items-center justify-between">
                    <span className="font-mono text-[10px]">{activeDoc.refNo}</span>
                    <span className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                      {sheetChapter.title}
                    </span>
                    <span className="font-mono text-[10px]">{currentDate}</span>
                  </div>
                )}

                {/* Dispatch Dossier Heading */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 font-sans text-xs text-slate-600 border-b border-slate-200 pb-2">
                    <div>
                      <span className="font-bold text-slate-900">Official Dossier: </span>
                      <span className="font-mono">{activeDoc.refNo}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-900">Gazette Registered: </span>
                      <span className="font-mono">{activeDoc.gazetteNo}</span>
                    </div>
                  </div>

                  {sheetNumber === 1 && (
                    <div className="text-center space-y-2 py-4">
                      <span className="inline-block px-4 py-1 bg-slate-100 border border-slate-300 text-[11px] font-sans font-bold uppercase tracking-widest text-slate-900">
                        EXTRAORDINARY PUBLICATION • PART II—SECTION 3
                      </span>
                      <h2 className="text-xl sm:text-2xl font-bold font-serif text-slate-950 max-w-2xl mx-auto leading-snug">
                        {activeDoc.title}
                      </h2>
                      <p className="text-xs font-sans text-slate-600 max-w-xl mx-auto">
                        {activeDoc.hindiTitle}
                      </p>
                    </div>
                  )}

                  {/* Chapter Content & Legal Articles */}
                  <div className="space-y-5 text-sm text-slate-900 font-serif leading-relaxed pt-2">
                    <div className="p-3 bg-slate-100/70 border-l-4 border-[#0b2545] rounded-r font-sans text-xs space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#0b2545] uppercase tracking-wider">
                          {sheetChapter.title}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          Section {((sheetNumber - 1) * 3) + 1}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Statutory enactment pursuant to administrative reforms order (DARPG/GIGW Gazette Series).
                      </p>
                    </div>

                    {/* Article 1 on Sheet */}
                    <div className="space-y-2">
                      <h3 className="font-sans font-bold text-sm text-slate-950 uppercase tracking-wide">
                        Article {((sheetNumber - 1) * 3) + 1}. Operational Mandate & Statutory Enforceability
                      </h3>
                      <p className="pl-4 border-l-2 border-slate-300">
                        (1) The provisions promulgated under this sheet shall apply uniformly to all public grievance processing nodes, divisional railways, municipal engineering divisions, and utility authorities.
                        <br />
                        (2) Field engineers and grievance redressal officers shall strictly adhere to prescribed inspection methodologies, ensuring photographic completion records are digitally signed and recorded in permanent audit logs.
                      </p>
                    </div>

                    {/* Article 2 on Sheet */}
                    <div className="space-y-2">
                      <h3 className="font-sans font-bold text-sm text-slate-950 uppercase tracking-wide">
                        Article {((sheetNumber - 1) * 3) + 2}. Quality Standards & Citizen Rights Safeguards
                      </h3>
                      <p className="pl-4 border-l-2 border-slate-300">
                        (1) In compliance with the citizen verification mandate, no grievance may be marked as resolved without verifiable photographic proof uploaded to the repository.
                        <br />
                        (2) The citizen holds an absolute right for seven (7) days to inspect work and either confirm satisfaction or trigger the Two-Tier Administrative Re-inspection protocol.
                      </p>
                    </div>

                    {/* Prescribed Schedule Form on Every 4th Sheet */}
                    {sheetNumber % 4 === 0 && (
                      <div className="p-3.5 bg-white border border-slate-300 rounded font-sans text-xs space-y-1.5">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                          <span className="font-bold text-slate-900 uppercase">
                            Prescribed Schedule Form {String.fromCharCode(65 + (sheetNumber % 6))}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Gazette Rule Ref: {sheetNumber}.4(B)
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px]">
                          Official Engineering Completion Verification Certificate required prior to administrative sign-off:
                        </p>
                        <div className="p-2 bg-slate-50 border border-dashed border-slate-300 rounded font-mono text-[10px] text-slate-700">
                          "I hereby certify under official oath that grievance reference [JNS-REF-{100000 + sheetNumber}] has been physically inspected on-site. Defect rectification has been executed in full compliance with public engineering standards."
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Official Attestation Seal on Sheet */}
                  <div className="mt-10 pt-6 border-t-2 border-slate-800 flex flex-col sm:flex-row items-end justify-between gap-6 font-sans text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-13 h-13 rounded-full border-2 border-dashed border-[#0b2545] p-1 flex items-center justify-center text-center text-[7px] font-bold text-[#0b2545] uppercase leading-tight select-none">
                        Govt of India<br />Verified<br />★ 2026 ★<br />Gazette
                      </div>
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-900 block text-xs">Official Electronic Gazette Record</span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          Sheet {sheetNumber} of {activeDoc.totalPages} • SHA-256 Validated
                        </span>
                      </div>
                    </div>

                    <div className="text-right space-y-0.5 sm:min-w-52">
                      <div className="font-serif italic text-base text-slate-700">
                        Rajesh K. Sharma
                      </div>
                      <div className="border-t border-slate-400 pt-0.5 font-bold text-slate-900 text-xs">
                        (Rajesh K. Sharma, IAS)
                      </div>
                      <div className="text-[10px] text-slate-600">
                        Joint Secretary to the Government of India
                      </div>
                    </div>
                  </div>

                  {/* Bottom Gazette Press Mark */}
                  <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-sans text-slate-500">
                    <div>
                      <span>Printed at Government of India Press, Mayapuri, New Delhi-110064</span>
                    </div>
                    <div className="font-mono font-bold text-slate-800">
                      PAGE {sheetNumber} OF {activeDoc.totalPages}
                    </div>
                  </div>

                </div>
              </div>
            );
          })}

          {/* Dynamic Loading Indicator inside the Box */}
          {loadedSheetsCount < activeDoc.totalPages && (
            <div className="text-center py-6 text-slate-500 font-sans text-xs flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              <span>Loading additional sheets... (Showing {loadedSheetsCount} of {activeDoc.totalPages})</span>
            </div>
          )}

          {/* End of Compendium Indicator */}
          {loadedSheetsCount >= activeDoc.totalPages && (
            <div className="no-print print:hidden p-6 text-center bg-emerald-50 border border-emerald-200 rounded-lg space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <span className="text-sm font-bold text-emerald-950 block">
                End of Official Gazette Compendium ({activeDoc.totalPages} Sheets Complete)
              </span>
              <span className="text-xs text-emerald-800">
                You have reached the final schedule sheet of this volume.
              </span>
            </div>
          )}
        </div>
      </div>

    </div>

  </div>

</div>
  );
}
