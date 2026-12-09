/**
 * Seva Guided Citizen Assistant — Predefined Categories & Multi-Category Knowledge Base
 *
 * Each issue specifies `categories: string[]` so cross-cutting problems automatically
 * appear in every relevant category.
 */

export const SEVA_CATEGORIES = [
  {
    id: 'filing',
    title: 'Filing a Grievance',
    subtitle: 'Submit issues, AI auto-fill, evidence & urgent cases',
    iconName: 'FilePlus2',
    accentBg: 'bg-blue-50',
    accentText: 'text-[#0b2545]',
    accentBorder: 'border-blue-200',
  },
  {
    id: 'tracking',
    title: 'Tracking & Status',
    subtitle: 'Tracking ID, live updates, delays & notifications',
    iconName: 'SearchCheck',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
  },
  {
    id: 'departments',
    title: 'Departments & Priority',
    subtitle: 'Department routing, urgency levels & SLA timelines',
    iconName: 'Building2',
    accentBg: 'bg-emerald-50',
    accentText: 'text-[#046a38]',
    accentBorder: 'border-emerald-200',
  },
  {
    id: 'verification',
    title: 'Resolution & Verification',
    subtitle: 'Inspect proof, approve closure or reopen an issue',
    iconName: 'ShieldCheck',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    accentBorder: 'border-indigo-200',
  },
  {
    id: 'account',
    title: 'Account & Profile',
    subtitle: 'Login, OTP updates, password & account settings',
    iconName: 'UserCog',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
    accentBorder: 'border-slate-300',
  },
  {
    id: 'helpline',
    title: 'Voice Helpline & Languages',
    subtitle: '24/7 AI voice support & regional language switching',
    iconName: 'PhoneCall',
    accentBg: 'bg-orange-50',
    accentText: 'text-[#c2410c]',
    accentBorder: 'border-orange-200',
  },
];

export const SEVA_ISSUES = [
  {
    id: 'how-to-file-complaint',
    categories: ['filing'],
    question: 'How do I file a new complaint on JanSahayata?',
    summary: 'Follow the 3-step guided grievance form — it takes less than a minute.',
    steps: [
      'Click "File a Complaint" in the top navigation bar or on your dashboard.',
      'Step 1 (Describe Grievance): Write your problem in plain words (or record a voice note) and optionally attach photos or documents.',
      'Step 2 (Location & Department): When you proceed, JanSahayata AI automatically structures your statement and pre-fills the Department, Category, and Priority — verify your state/location and adjust anything if needed.',
      'Step 3 (Review & Submit): Review the standardized statement and submit to receive your unique Tracking ID (e.g., JNS-2026-000123).',
    ],
    tip: 'You can edit the AI-restructured problem statement in Step 3 before final submission.',
    action: { label: 'File a Complaint', to: '/report' },
  },
  {
    id: 'file-without-login',
    categories: ['filing', 'account'],
    question: 'Can I file or track a complaint without logging in?',
    summary: 'Yes! Both emergency grievance filing and status tracking work without an account.',
    steps: [
      'Open "File a Complaint" (/report) directly from the header — no login is required for urgent civic reporting.',
      'Save the generated Tracking ID (JNS-YYYY-XXXXXX) shown immediately after submission.',
      'To check updates anytime, visit "Track Status" (/track) and enter your Tracking ID.',
      'If you want all your complaints saved in one dashboard with real-time bell notifications and verification controls, sign in as a Citizen.',
    ],
    tip: 'Creating a Citizen account lets you receive instant in-app notifications whenever an officer updates or resolves your case.',
    action: { label: 'Track Status', to: '/track' },
  },
  {
    id: 'how-to-track-status',
    categories: ['tracking'],
    question: 'How do I track the live status of my complaint?',
    summary: 'Use your Tracking ID (JNS-...) on the Track Status page or open it from My Complaints.',
    steps: [
      'Go to "Track Status" in the navigation bar.',
      'Enter your Grievance Tracking ID (for example: JNS-2026-000018) and click Track.',
      'You will see the complete timeline: Submitted → Assigned / In Progress → Resolution Proof Uploaded → Closed.',
      'If you are logged in, you can also click any complaint card on your Dashboard or "My Complaints" to open its full timeline directly.',
    ],
    tip: 'Click any alert in the top-right Notification Bell to jump straight to that complaint.',
    action: { label: 'Open Track Status', to: '/track' },
  },
  {
    id: 'lost-tracking-id',
    categories: ['filing', 'tracking', 'account'],
    question: 'I lost or didn’t note my Tracking ID (JNS-...). How can I find it?',
    summary: 'Recover your Tracking ID from your Citizen account or notification alerts.',
    steps: [
      'If you were signed in while filing, log in to your Citizen account and open "My Complaints" — every submitted grievance and its JNS-... ID is listed there.',
      'Check your Notification Bell in the top header; recent submissions and status updates display the exact JNS-... ID.',
      'If you filed without logging in, check your browser history for the /complaint/... confirmation URL you were redirected to after submission.',
    ],
    tip: 'Always screenshot or copy your JNS-YYYY-XXXXXX ID on the confirmation screen when filing without an account.',
    action: { label: 'View My Complaints', to: '/my-complaints' },
  },
  {
    id: 'ai-priority-and-department',
    categories: ['filing', 'departments'],
    question: 'How are Department, Category, and Priority (Low/Medium/High/Critical) decided?',
    summary: 'JanSahayata AI analyzes your description to auto-detect urgency and route to the right department.',
    steps: [
      'After you describe your issue in Step 1, our AI detects the most relevant Department (e.g., Railways, Water Supply, Electricity, Municipal, Public Works, Healthcare, Police) and Category.',
      'It also predicts Priority — Low, Medium, High, or Critical — based on safety risk, public impact, and urgency.',
      'On Step 2, all auto-detected fields are pre-filled for you, and you can manually change any dropdown if you prefer.',
    ],
    tip: 'Mention exact hazards (e.g., live wire, open manhole, train safety, flood) in Step 1 so Critical/High priority is accurately assigned.',
    action: { label: 'File a Complaint', to: '/report' },
  },
  {
    id: 'wrong-department-or-edit',
    categories: ['filing', 'tracking', 'departments'],
    question: 'What if my complaint was routed to the wrong department or lacks details?',
    summary: 'You can verify/adjust before submitting, or check officer remarks and escalation after submission.',
    steps: [
      'Before submitting: On Step 2 & Step 3 of the complaint form, you have full control to change the Department, Category, Priority, or edit the problem statement.',
      'After submitting: Open your complaint details page to inspect which department/officer is assigned and view timeline remarks.',
      'If the issue remains unaddressed beyond the expected timeframe or needs departmental reassignment, contact the Citizen Helpline or raise a follow-up reference with your JNS-... ID.',
    ],
    tip: 'Including your exact landmark, ward/station, and state in Step 2 prevents misrouting.',
    action: { label: 'Track Complaint', to: '/track' },
  },
  {
    id: 'sla-and-delay',
    categories: ['tracking', 'departments', 'verification'],
    question: 'How long does resolution take, and what if my complaint is delayed?',
    summary: 'Response times depend on priority level; Critical issues are flagged for immediate action.',
    steps: [
      'Critical & High priority grievances are highlighted at the top of the departmental officer queue for rapid dispatch.',
      'Medium and Low priority civic issues follow standard departmental inspection and field-work schedules.',
      'Track every stage in real time on the complaint timeline — when a field officer starts work, the status moves from "Submitted" to "In Progress".',
    ],
    tip: 'Turn on/check your in-app Notification Bell — you are alerted automatically as soon as an officer updates the status.',
    action: { label: 'Check My Complaints', to: '/my-complaints' },
  },
  {
    id: 'verify-and-close-resolution',
    categories: ['tracking', 'verification'],
    question: 'My complaint shows "Pending Verification" / "Resolved" — how do I verify or reopen it?',
    summary: 'Citizens inspect the officer’s completion proof before a grievance is permanently closed.',
    steps: [
      'Open the complaint from "My Complaints" or your Dashboard ("Awaiting Verification" card).',
      'Inspect the completion photo/notes uploaded by the department officer.',
      'If the work is done satisfactorily, click "Accept & Close" and leave brief feedback.',
      'If the issue is NOT actually fixed, reject/reopen it with your remarks so it returns to the active department queue.',
    ],
    tip: 'Your sign-off ensures accountability — complaints are not marked Closed until you verify or the verification window completes.',
    action: { label: 'Go to Dashboard', to: '/citizen/dashboard' },
  },
  {
    id: 'evidence-attachment-issue',
    categories: ['filing', 'verification'],
    question: 'What photo, audio, or document formats can I attach as evidence?',
    summary: 'Clear photos and short voice notes help officers locate and fix issues faster.',
    steps: [
      'In Step 1 of "File a Complaint", you can attach image evidence (JPG, PNG, WebP) showing the problem.',
      'You can also record a Voice Note directly in the form if typing is inconvenient.',
      'When an officer resolves the case, they likewise upload photographic completion proof for you to compare during verification.',
    ],
    tip: 'Capture a wide shot showing a nearby landmark or signboard along with the close-up of the issue.',
    action: { label: 'File with Evidence', to: '/report' },
  },
  {
    id: 'voice-helpline-how-it-works',
    categories: ['helpline', 'filing'],
    question: 'How do I file a complaint using the 24/7 AI Voice Helpline?',
    summary: 'Speak naturally in your preferred language and let Seva’s voice helpline register it for you.',
    steps: [
      'Open "AI Voice Helpline" from the main navigation bar.',
      'Select your preferred spoken language and tap the Call / Start button.',
      'Speak clearly about the problem, location, and department — the helpline transcribes, confirms details, and files an official grievance with a Tracking ID.',
    ],
    tip: 'Ideal for urgent situations or citizens who prefer speaking over typing.',
    action: { label: 'Open AI Voice Helpline', to: '/voice-helpline' },
  },
  {
    id: 'change-portal-language',
    categories: ['helpline', 'account'],
    question: 'How do I switch JanSahayata to Hindi, Telugu, Tamil, or another regional language?',
    summary: 'Use the language selector in the top government utility bar at any time.',
    steps: [
      'Look at the top navy utility bar at the very top of the page.',
      'Click the Language dropdown (showing "English" or your current language) and select from 12+ Indian languages.',
      'The entire portal — navigation, forms, dashboards, and labels — updates automatically to your chosen language.',
    ],
    tip: 'Your selected language preference is remembered across pages during your session.',
  },
  {
    id: 'update-profile-details',
    categories: ['account'],
    question: 'How do I edit my name, email, phone number, or password?',
    summary: 'Manage all personal details and security settings from your Citizen Profile page.',
    steps: [
      'Sign in and click your name/avatar in the top-right header, then choose "Profile".',
      'Use the Edit buttons to update your Full Name or Mobile Number.',
      'To change your Email Address or Password, follow the secure verification modal on your Profile page.',
    ],
    tip: 'Keeping your phone number and email updated ensures smooth OTP and grievance alerts.',
    action: { label: 'Open Profile', to: '/profile' },
  },
  {
    id: 'delete-account-impact',
    categories: ['account', 'tracking'],
    question: 'What happens if I delete my Citizen account?',
    summary: 'Account deletion is permanent and removes your personal login access.',
    steps: [
      'Account deletion is located in the Danger Zone at the bottom of your Profile page (/profile).',
      'You must type "DELETE" to confirm before your account is permanently removed.',
      'Once deleted, you will no longer be able to sign in to that account or view your personal dashboard.',
    ],
    tip: 'Note down any active Tracking IDs (JNS-...) before deleting your account if you still wish to check their public status later.',
    action: { label: 'Open Profile', to: '/profile' },
  },
];

export function getIssuesByCategory(categoryId) {
  return SEVA_ISSUES.filter((issue) => issue.categories.includes(categoryId));
}
