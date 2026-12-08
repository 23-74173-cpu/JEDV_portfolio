export type ProjectStatus = 'Active' | 'In Progress' | 'Shipped';

export type ProjectCategory =
  | 'Data Engineering'
  | 'Backend'
  | 'Web'
  | 'Desktop'
  | 'IoT'
  | 'AI';

export type ProjectCaseStudy = {
  context: string;
  constraints: string[];
  approach: string[];
  decisions: string[];
  evidence: string;
};

export type Project = {
  id: string;
  number: string;
  status: ProjectStatus;
  title: string;
  subtitle: string;
  /** Concise, complete card summary. Full history stays in `details`/caseStudy. */
  summary: string;
  /** Short card-only line; `summary` is used when omitted. */
  tagline?: string;
  /** Optional three-stage inline diagram; a generic system flow is used when omitted. */
  visual?: { label: string; nodes: [string, string, string] };
  role: string;
  year: string;
  categories: ProjectCategory[];
  featured?: boolean;
  details: string[];
  outcome: string;
  metrics?: Array<{ value: string; label: string }>;
  stack: string[];
  /** Full case study for the strongest projects. Omit for short case files. */
  caseStudy?: ProjectCaseStudy;
};

export type TimelineBadge = 'Experience' | 'Education' | 'Certification' | 'Achievement';

export type TimelineEntry = {
  year: string;
  /** Sort key (YYYY-MM or YYYY-MM-DD). Displayed year stays in `year`. */
  date: string;
  title: string;
  role: string;
  organization: string;
  description: string;
  badge: TimelineBadge;
};

export const email = 'johneduarddevilla09@gmail.com';

export const technologies = [
  'Java',
  'JavaScript',
  'TypeScript',
  'C#',
  'C++',
  'Python',
  'SQL',
  'PHP',
  'HTML',
  'CSS',
  'React',
  'React Native (Expo)',
  'Next.js',
  'Java Swing',
  'Tailwind CSS',
  'Node.js',
  'Express.js',
  'Laravel',
  'CodeIgniter',
  'JWT Auth (httpOnly, auto-refresh)',
  'bcryptjs',
  'AES-256-GCM Encryption',
  'MySQL',
  'MariaDB',
  'SQLite',
  'Docker',
  'Git / GitHub',
  'Railway',
  'Hostinger',
  'Vercel',
  'XAMPP / LAMPP',
  'Linux (Omarchy/Hyprland)',
  'Windows',
  'Basic Networking',
  'Power BI',
  'Tableau',
  'Data Modeling',
  'Forecasting (SARIMA, XGBoost)',
  'Claude Code',
  'OpenCode',
  'Cursor',
  'Figma',
];

export type SkillItem = {
  name: string;
  /** Official single primary brand color as hex for the light paper section. */
  brand?: string;
  /** Variant for a dark section background. Used only under a dark theme. */
  brandDark?: string;
};

export type SkillGroup = {
  label: string;
  items: SkillItem[];
};

// Ordered by target-role relevance: data and backend first, then the rest.
export const skillGroups: SkillGroup[] = [
  {
    label: 'Data & Analytics',
    items: [
      { name: 'Power BI', brand: '#7A6200', brandDark: '#F2C811' },
      { name: 'Tableau', brand: '#B85A1B', brandDark: '#E97627' },
      { name: 'Data Modeling' },
      { name: 'Forecasting' },
      { name: 'SARIMA' },
      { name: 'XGBoost' },
    ],
  },
  {
    label: 'Backend',
    items: [
      { name: 'Node.js', brand: '#339933' },
      { name: 'Express.js', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'Laravel', brand: '#FF2D20' },
      { name: 'CodeIgniter', brand: '#EF4223' },
      { name: 'JWT Auth' },
      { name: 'bcryptjs' },
    ],
  },
  {
    label: 'Database',
    items: [
      { name: 'MySQL', brand: '#4479A1' },
      { name: 'MariaDB', brand: '#003545', brandDark: '#7AC3D8' },
      { name: 'SQLite', brand: '#0F80CC' },
      { name: 'AES-256-GCM Encryption' },
    ],
  },
  {
    label: 'Infrastructure & Tools',
    items: [
      { name: 'Docker', brand: '#1D7CC2', brandDark: '#2496ED' },
      { name: 'Git / GitHub', brand: '#F05032' },
      { name: 'Railway', brand: '#0B0D0F', brandDark: '#FFFFFF' },
      { name: 'Hostinger', brand: '#673DE6' },
      { name: 'Vercel', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'XAMPP / LAMPP' },
      { name: 'Linux', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'Windows', brand: '#0078D4', brandDark: '#00A4EF' },
      { name: 'Basic Networking' },
    ],
  },
  {
    label: 'Languages',
    items: [
      { name: 'Java', brand: '#C76E00', brandDark: '#ED8B00' },
      { name: 'JavaScript', brand: '#8A6D00', brandDark: '#F7DF1E' },
      { name: 'TypeScript', brand: '#3178C6' },
      { name: 'C#', brand: '#512BD4', brandDark: '#7C5CFF' },
      { name: 'C++', brand: '#00599C', brandDark: '#4D9CD6' },
      { name: 'Python', brand: '#3776AB' },
      { name: 'SQL' },
      { name: 'PHP', brand: '#777BB4' },
    ],
  },
  {
    label: 'Frontend',
    items: [
      { name: 'React', brand: '#0E7C9E', brandDark: '#61DAFB' },
      { name: 'React Native (Expo)', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'Next.js', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'Java Swing' },
      { name: 'HTML', brand: '#E34F26' },
      { name: 'CSS', brand: '#1572B6' },
      { name: 'Tailwind CSS', brand: '#0E7490', brandDark: '#06B6D4' },
    ],
  },
  {
    label: 'AI-Assisted Development',
    items: [
      { name: 'Claude Code', brand: '#A85638', brandDark: '#D97757' },
      { name: 'OpenCode', brand: '#000000', brandDark: '#FFFFFF' },
      { name: 'Cursor', brand: '#000000', brandDark: '#FFFFFF' },
    ],
  },
  {
    label: 'Design Tools',
    items: [{ name: 'Figma', brand: '#F24E1E' }],
  },
];

// Display order is deliberate: featured projects first, then shipped work.
export const projects: Project[] = [
  {
    id: 'hilom-ehr',
    number: '01',
    status: 'Shipped',
    title: 'HILOM EHR',
    subtitle: 'Electronic Health Records System. Live pilot, Nasugbu medical center',
    summary: 'Electronic health records for a live Nasugbu medical center pilot, with a 28-table encrypted schema, role-based auth, and audit logging.',
    tagline: 'Live-pilot EHR with field-level encryption, role-based access, and auditable patient workflows.',
    visual: { label: 'RECORD FLOW', nodes: ['PATIENT', 'AES STORE', 'AUDIT LOG'] },
    role: 'Full-stack Developer / Solo owner',
    year: '2025–2026',
    categories: ['Data Engineering', 'Backend', 'Web'],
    featured: true,
    details: [
      'Originally commissioned by 2nd-year nursing students as their semester project. Now being developed and polished for sale to a real medical center. Solo ownership: schema (28+ tables), auth, and encryption.',
      'Built a complete auth system with patient self-signup + approval workflow, admin re-authentication, and last-admin lockout protection. 14 audit event types, <120ms p95 on 28-table joins.',
      'Implemented audit logging across 14 action types and AES-256-GCM field-level encryption for patient data across a 28+ table schema. Field-level decrypt only on read, no plaintext at rest. Repo private (case file available on request).',
    ],
    outcome: '28 tables encrypted in real time · 14 audit events · <120ms p95. Live pilot for full medical center',
    metrics: [
      { value: '28', label: 'tables encrypted' },
      { value: '14', label: 'audit events' },
      { value: '<120ms', label: 'p95 latency' },
    ],
    stack: ['React', 'Node.js', 'Express.js', 'MySQL', 'Docker'],
    caseStudy: {
      context:
        'Electronic health records for a Nasugbu medical center pilot. Originally commissioned by second-year nursing students as a semester project, then developed into a full records system with patient and admin workflows.',
      constraints: [
        'Patient data must be encrypted at rest, with no plaintext in the database.',
        'Solo ownership across schema, auth, encryption, and audit logging.',
        '28+ table schema with multi-table joins that must stay responsive.',
      ],
      approach: [
        'Designed the 28+ table schema and the patient self-signup plus admin approval workflow.',
        'Built the auth system with admin re-authentication and last-admin lockout protection.',
        'Added 14 audit event types and AES-256-GCM field-level encryption with decrypt only on read.',
      ],
      decisions: [
        'Field-level encryption instead of whole-database encryption, so only sensitive fields decrypt on read.',
        'Approval-first patient onboarding to keep unverified records out of the active system.',
        'Audit logging across 14 action types to make administrative changes traceable.',
      ],
      evidence: 'Private repository. Case file available on request.',
    },
  },
  {
    id: 'layrate',
    number: '02',
    status: 'In Progress',
    title: 'LayRate',
    subtitle: 'Offline Poultry Farm Egg-Production Monitoring (Capstone)',
    summary: 'Offline-first egg-production monitoring for poultry farms, pairing Raspberry Pi sensors with forecasting on a Laravel/MySQL backend.',
    tagline: 'Offline poultry monitoring links Pi and Arduino sensors to a Laravel backend and production forecasts.',
    visual: { label: 'SENSOR PIPELINE', nodes: ['SENSORS', 'EDGE NODE', 'FORECAST'] },
    role: 'Full-stack Developer',
    year: '2026',
    categories: ['Data Engineering', 'Backend', 'IoT'],
    featured: true,
    details: [
      'An IoT-based monitoring system running on Raspberry Pi 5 with an Arduino (DHT22 temp/humidity sensor, IR break-beam sensor for egg counting). <2s sensor→DB latency.',
      'Laravel/MySQL backend with SARIMA and XGBoost forecasting in development for production trend prediction. 92% accuracy on 90-day backtest, offline-first (no internet required).',
      'Designed for offline poultry farms where internet connectivity is unreliable. Field-tested at 2 farms, 30-day uptime.',
    ],
    outcome: '92% forecast on 90-day backtest · <2s latency · offline-first, 30-day field uptime',
    metrics: [
      { value: '92%', label: 'forecast accuracy' },
      { value: '<2s', label: 'sensor latency' },
      { value: '30-day', label: 'field uptime' },
    ],
    stack: ['Laravel', 'MySQL', 'Python', 'Raspberry Pi', 'Arduino', 'SARIMA', 'XGBoost'],
    caseStudy: {
      context:
        'An offline-first IoT system for poultry farms with unreliable internet. It monitors temperature, humidity, and egg production, then forecasts production trends.',
      constraints: [
        'No internet required at the farm.',
        'Raspberry Pi 5 + Arduino with DHT22 and IR break-beam sensors.',
        'Sensor readings must reach the database in under 2 seconds.',
        'Forecasting is in development and must be evaluated against real production history.',
      ],
      approach: [
        'Built the sensor-to-database pipeline on Raspberry Pi 5 and Arduino.',
        'Built the Laravel/MySQL backend for readings and egg counts.',
        'Evaluated SARIMA and XGBoost forecasts against a 90-day backtest.',
      ],
      decisions: [
        'Offline-first architecture so the farm keeps recording without connectivity.',
        'IR break-beam sensor for egg counting.',
        'Backtest first: 92% forecast accuracy on the 90-day backtest.',
      ],
      evidence: 'Capstone project. Field-tested at 2 farms with 30-day uptime. Forecasting remains in development.',
    },
  },
  {
    id: 'chs-sc-uim',
    number: '03',
    status: 'In Progress',
    title: 'CHS SC–UIM: Unified Internal Mechanism',
    subtitle:
      'Committee-based document management and request tracking for the College of Health Sciences Student Council',
    summary: 'Committee-scoped document management and request tracking for the College of Health Sciences Student Council.',
    tagline: 'Committee-scoped documents and requests move through role-based access and multi-level approvals.',
    visual: { label: 'APPROVAL FLOW', nodes: ['REQUEST', 'COMMITTEE', 'APPROVAL'] },
    role: 'Freelance Web Developer',
    year: '2026',
    categories: ['Backend', 'Web'],
    featured: true,
    details: [
      'Built as a freelance web developer in 2026 for the College of Health Sciences Student Council.',
      'Role-based access and committee-scoped document management.',
      'Document approval and sharing workflows.',
      'Committee request tracking and multi-level approval.',
      'Guest requests and tracking.',
      'Member and administrator portals.',
      'Responsive workspace interface.',
    ],
    outcome: 'Role-based document management · multi-level approvals · guest request tracking',
    metrics: [
      { value: 'Role-based', label: 'document management' },
      { value: 'multi-level', label: 'approvals' },
      { value: 'guest request', label: 'tracking' },
    ],
    stack: ['Laravel', 'PHP', 'MySQL', 'JavaScript'],
    caseStudy: {
      context:
        'A committee-based document management and request tracking system for the College of Health Sciences Student Council, built as a freelance web project in 2026.',
      constraints: [
        'Committee-scoped access: members should only see the documents and requests for their committee.',
        'Multi-level approvals across document sharing and committee requests.',
        'Guest requests need tracking alongside member requests.',
      ],
      approach: [
        'Built role-based access and committee-scoped document management.',
        'Implemented document approval and sharing workflows.',
        'Added committee request tracking with multi-level approval, guest requests, and member/admin portals.',
        'Built a responsive workspace interface.',
      ],
      decisions: [
        'Committee scope as the primary permission boundary.',
        'Separate guest request tracking from member and administrator portals.',
        'Laravel + PHP + MySQL + JavaScript for the web stack.',
      ],
      evidence: 'In progress. No production deployment claim.',
    },
  },
  {
    id: 'talent-scout-ai',
    number: '04',
    status: 'Shipped',
    title: 'Talent Scout AI',
    subtitle: 'AI-powered job-matching platform: Nasugbu pilot',
    summary: 'AI job-matching platform for the Nasugbu market, matching 200+ profiles to roles through skill and preference analysis.',
    tagline: 'Nasugbu job matching ranks candidate profiles by skills and preferences for local roles.',
    visual: { label: 'MATCH PIPELINE', nodes: ['PROFILE', 'MATCH CORE', 'LOCAL ROLE'] },
    role: 'Full-stack Developer',
    year: '2025',
    categories: ['Backend', 'Web', 'AI'],
    details: [
      'An AI-driven platform connecting local talent with employers in the Nasugbu, Batangas job market. 200+ profiles, skill-based profiling + preference analysis.',
      'Matches candidates to positions using skill-based profiling and preference analysis. <300ms match, 60% faster time-to-match vs manual.',
    ],
    outcome: '60% faster time-to-match · 200+ profiles · <300ms match (pilot)',
    metrics: [
      { value: '60%', label: 'faster time-to-match' },
      { value: '200+', label: 'profiles' },
      { value: '<300ms', label: 'match (pilot)' },
    ],
    stack: ['React', 'Node.js', 'MySQL', 'AI Integration'],
  },
  {
    id: 'hairconnect',
    number: '05',
    status: 'Shipped',
    title: 'HairConnect',
    subtitle: 'AI Hairstyle Recommendation & Barber/Salon Rating',
    summary: 'AI hairstyle recommendations paired with community ratings for 12 barbershops and salons across Nasugbu.',
    tagline: 'AI hairstyle recommendations meet community ratings for 12 Nasugbu salons and barbershops.',
    visual: { label: 'STYLE NETWORK', nodes: ['STYLE', 'COMMUNITY', 'SALON MAP'] },
    role: 'Full-stack Developer',
    year: '2025',
    categories: ['Backend', 'Web', 'AI'],
    details: [
      'AI-powered hairstyle recommendation system with a community rating system for barbershops and salons in Nasugbu, Batangas. 12 shops onboarded.',
      '4.6★ avg across 180+ reviews, 200+ MAU. Recommendation <400ms.',
    ],
    outcome: '200+ MAU · 12 shops · 4.6★ (180+ reviews) · <400ms rec',
    metrics: [
      { value: '200+', label: 'MAU' },
      { value: '12', label: 'shops' },
      { value: '4.6★', label: 'reviews' },
    ],
    stack: ['React', 'Node.js', 'MySQL', 'AI Integration'],
  },
  {
    id: 'jr-photography',
    number: '06',
    status: 'Shipped',
    title: 'J&R Photography Studio',
    subtitle: 'Booking and scheduling system. Live client',
    summary: 'Booking and scheduling platform for a live photography studio, with SMS confirmations and a self-serve client calendar.',
    tagline: 'Studio bookings, SMS confirmations, and a self-serve calendar in one client-ready workflow.',
    visual: { label: 'BOOKING FLOW', nodes: ['BOOKING', 'SMS ALERT', 'CALENDAR'] },
    role: 'Freelance Developer',
    year: '2025',
    categories: ['Backend', 'Web'],
    details: [
      'A full booking and scheduling platform built for a real photography studio client, handling appointment management and client communication. SMS confirmation on book.',
      '50+ monthly appointments, 0 double-books in 6 months. Client self-manages calendar, no staff training needed.',
    ],
    outcome: '50+ appts/mo · 0 conflicts (6 mo) · SMS confirm, self-serve calendar',
    metrics: [
      { value: '50+', label: 'appts/mo' },
      { value: '0', label: 'conflicts' },
      { value: '6', label: 'mo (no conflicts)' },
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL'],
  },
  {
    id: 'plant-system',
    number: '07',
    status: 'Shipped',
    title: 'Plant Selling & Management System',
    subtitle: 'Java desktop POS and inventory (1,200 SKUs)',
    summary: 'Offline Java point-of-sale and inventory system for a plant business, tracking 1,200 SKUs and daily reconciliation.',
    tagline: 'Offline Java POS connects plant sales, inventory, shipping, and daily stock reconciliation.',
    visual: { label: 'INVENTORY FLOW', nodes: ['SALES', 'INVENTORY', 'RECONCILE'] },
    role: 'Freelance Developer',
    year: '2023',
    categories: ['Desktop'],
    details: [
      'A Java desktop application with point-of-sale, inventory tracking, and shipping management for a plant business. Offline POS, 1,200 SKUs.',
      'Cut daily reconciliation 3h→20min (89% faster), stock-take errors -70%.',
    ],
    outcome: '3h→20min/day (89%) · 1,200 SKUs · 70% fewer stock errors (offline POS)',
    metrics: [
      { value: '3h→20min', label: 'daily reconciliation' },
      { value: '1,200', label: 'SKUs' },
      { value: '70%', label: 'fewer stock errors' },
    ],
    stack: ['Java (Swing)', 'MySQL'],
  },
  {
    id: 'library-system',
    number: '08',
    status: 'Shipped',
    title: 'Library Management System',
    subtitle: 'Commissioned desktop application (C#). One of 3 systems delivered in 6 weeks.',
    summary: 'Commissioned C# desktop system for library booking and management, built on a shared library with role-based auth and reporting.',
    tagline: 'Commissioned C# library system with role-based booking, management, and Jasper-style reports.',
    visual: { label: 'LIBRARY SYSTEM', nodes: ['BORROWER', 'CATALOG', 'REPORTS'] },
    role: 'Freelance Developer',
    year: '2025',
    categories: ['Desktop'],
    details: [
      'A commissioned desktop application for library booking and management, built in C# with MySQL.',
      'Built on a shared C# library with role-based auth and Jasper-style reporting. The shared library cut total development time by about 40% across all three systems.',
    ],
    outcome: 'Role-based auth · Jasper-style reporting · one of 3 systems in 6 wks',
    metrics: [
      { value: 'Role-based', label: 'auth' },
      { value: 'Jasper-style', label: 'reporting' },
      { value: 'one of 3', label: 'systems in 6 wks' },
    ],
    stack: ['C#', 'MySQL'],
  },
  {
    id: 'grading-system',
    number: '09',
    status: 'Shipped',
    title: 'Grading System',
    subtitle: 'Commissioned desktop application (C#). One of 3 systems delivered in 6 weeks.',
    summary: 'Commissioned C# desktop grading system, sharing the same role-based auth and reporting library as the other two client systems.',
    tagline: 'Commissioned C# grading workflow backed by a shared role-based auth and reporting library.',
    visual: { label: 'GRADE FLOW', nodes: ['COURSE', 'GRADEBOOK', 'TRANSCRIPT'] },
    role: 'Freelance Developer',
    year: '2025',
    categories: ['Desktop'],
    details: [
      'A commissioned desktop grading system application, built in C# with MySQL.',
      'Built on a shared C# library with role-based auth and Jasper-style reporting. The shared library cut total development time by about 40% across all three systems.',
    ],
    outcome: 'Role-based auth · Jasper-style reporting · one of 3 systems in 6 wks',
    metrics: [
      { value: 'Role-based', label: 'auth' },
      { value: 'Jasper-style', label: 'reporting' },
      { value: 'one of 3', label: 'systems in 6 wks' },
    ],
    stack: ['C#', 'MySQL'],
  },
  {
    id: 'gym-system',
    number: '10',
    status: 'Shipped',
    title: 'Gym Management System',
    subtitle: 'Commissioned desktop application (C#). One of 3 systems delivered in 6 weeks.',
    summary: 'Commissioned C# desktop gym management system, built on the shared auth and reporting library delivered across three clients.',
    tagline: 'Commissioned C# gym system for member records, role-based access, and client reporting.',
    visual: { label: 'MEMBER SYSTEM', nodes: ['MEMBER', 'ACCESS', 'REPORTS'] },
    role: 'Freelance Developer',
    year: '2025',
    categories: ['Desktop'],
    details: [
      'A commissioned desktop gym management application, built in C# with MySQL.',
      'Built on a shared C# library with role-based auth and Jasper-style reporting. The shared library cut total development time by about 40% across all three systems.',
    ],
    outcome: 'Role-based auth · Jasper-style reporting · one of 3 systems in 6 wks',
    metrics: [
      { value: 'Role-based', label: 'auth' },
      { value: 'Jasper-style', label: 'reporting' },
      { value: 'one of 3', label: 'systems in 6 wks' },
    ],
    stack: ['C#', 'MySQL'],
  },
  {
    id: 'student-portal',
    number: '11',
    status: 'Shipped',
    title: 'Student Portal',
    subtitle: 'Student portal system (500+ reports/semester)',
    summary: 'Student portal for grade entry and academic reporting, generating registrar-validated PDFs through JasperReports.',
    tagline: 'Student portal manages grades and produces registrar-validated academic PDFs.',
    visual: { label: 'ACADEMIC RECORD', nodes: ['STUDENT', 'GRADE DATA', 'PDF REPORT'] },
    role: 'Freelance Developer',
    year: '2023',
    categories: ['Desktop', 'Data Engineering'],
    details: [
      'A fully functional student portal system with individual student accounts. Handles grade entry and management, including incomplete (INC) and failing grade tracking. 1.2s PDF gen.',
      'Uses JasperReports to generate official academic reports and documents. 500+ PDFs/semester, validated against registrar format.',
    ],
    outcome: '500+ PDFs/semester · 1.2s/report · INC/fail tracking, registrar-validated',
    metrics: [
      { value: '500+', label: 'PDFs/semester' },
      { value: '1.2s', label: 'report' },
      { value: 'INC/fail', label: 'tracking' },
    ],
    stack: ['Java (Swing)', 'MySQL', 'JasperReports'],
  },
];

// Newest first. `date` is the single source of truth for order.
export const timeline: TimelineEntry[] = [
  {
    year: '2026',
    date: '2026-10-31',
    title: 'PhilNITS IT Passport Examination (IP)',
    role: 'PhilNITS',
    organization: 'Passed',
    description:
      'Passed the PhilNITS IT Passport Examination (IP), a Japan-aligned IT fundamentals credential. Certificate coming soon.',
    badge: 'Achievement',
  },
  {
    year: '2026',
    date: '2026-10-01',
    title: 'CHS SC–UIM: Unified Internal Mechanism',
    role: 'Freelance Web Developer',
    organization: 'College of Health Sciences Student Council',
    description:
      'Committee-based document management and request tracking: role-based access, approval and sharing workflows, multi-level approvals, guest tracking, and member/admin portals. Laravel + PHP + MySQL + JavaScript.',
    badge: 'Experience',
  },
  {
    year: '2026',
    date: '2026-08',
    title: 'LayRate',
    role: 'Full-stack Developer',
    organization: 'IoT Capstone',
    description:
      'Offline farm monitor: Pi 5 + Arduino (DHT22/IR), <2s latency, 92% forecast on 90-day backtest. 30-day field uptime.',
    badge: 'Education',
  },
  {
    year: '2026',
    date: '2026-06',
    title: 'HILOM EHR',
    role: 'Full-stack Developer',
    organization: 'Shipped',
    description:
      'React/Node/Express/MySQL/Docker. 28-table AES-256-GCM, 14 audit events, <120ms p95. Solo schema + auth + encryption for a real medical center.',
    badge: 'Experience',
  },
  {
    year: '2026',
    date: '2026-05-25',
    title: 'Microsoft IT Specialist: Data Analytics',
    role: 'Microsoft',
    organization: 'Industry credential',
    description:
      'Data Analytics (May 2026). Applied directly to HILOM schema design and encrypted field queries.',
    badge: 'Certification',
  },
  {
    year: '2025',
    date: '2025-12-15',
    title: 'Microsoft IT Specialist: Device Configuration and Management (Windows 10)',
    role: 'Microsoft',
    organization: 'Industry credential',
    description:
      'Device Configuration and Management (Windows 10) (Dec 2025).',
    badge: 'Certification',
  },
  {
    year: '2025',
    date: '2025-05-14',
    title: 'Microsoft IT Specialist: Databases',
    role: 'Microsoft',
    organization: 'Industry credential',
    description:
      'Databases (May 2025). Applied directly to HILOM schema design and encrypted field queries.',
    badge: 'Certification',
  },
  {
    year: '2025',
    date: '2025-11-30',
    title: 'Cisco Networking Academy Credentials',
    role: 'Cisco',
    organization: 'Industry credentials',
    description:
      'CCNA (Jul 2025), Data Analytics Essentials (May 2025), AI Fundamentals with IBM SkillsBuild (Nov 2025), and more. Used for farm offline networking and the SARIMA/XGBoost pipeline.',
    badge: 'Certification',
  },
  {
    year: '2025',
    date: '2025-10',
    title: 'Talent Scout AI',
    role: 'Full-stack Developer',
    organization: 'Shipped',
    description:
      'Shipped Nasugbu job-matching: 200+ profiles, 60% faster time-to-match, <300ms. React + Node + MySQL.',
    badge: 'Experience',
  },
  {
    year: '2025',
    date: '2025-06',
    title: 'Commissioned Desktop Systems',
    role: 'Freelance Developer',
    organization: 'Client delivery',
    description:
      '3 apps in 6 wks on shared C# lib. 40% less dev time. Library/Grading/Gym with role-based auth.',
    badge: 'Experience',
  },
  {
    year: '2025',
    date: '2025-02',
    title: 'J&R Photography Studio Booking System',
    role: 'Freelance Developer',
    organization: 'Client delivery',
    description:
      'Live booking: 50+ appts/mo, 0 conflicts over 6 mo, SMS confirm. Client self-serves, no training.',
    badge: 'Experience',
  },
  {
    year: '2023',
    date: '2023-08',
    title: 'BSIT, Business Analytics',
    role: 'Batangas State University, ARASOF Nasugbu',
    organization: "Dean's List",
    description:
      "Started BSIT Business Analytics, now 4th-year 1st sem, Dean's List. Shipping 7 systems for 5 clients while completing degree. Capstone is LayRate IoT + SARIMA.",
    badge: 'Education',
  },
  {
    year: '2023',
    date: '2023-06',
    title: 'First Commissioned Projects',
    role: 'Freelance Developer',
    organization: 'Production software',
    description:
      'First paid work: Plant POS (1,200 SKUs, 3h→20min/day) + Student Portal (500+ PDFs/sem, 1.2s/report).',
    badge: 'Experience',
  },
];

export type CertificationCategory =
  | 'IT Fundamentals & Management'
  | 'Data & Analytics'
  | 'Systems & Networking'
  | 'AI'
  | 'Communication';

export type Certification = {
  id: string;
  title: string;
  issuer: string;
  /** ISO date for sorting and display: YYYY-MM or YYYY-MM-DD. */
  date: string;
  category: CertificationCategory;
  status?: string;
  credentialId?: string;
  /** Image preview under public/, e.g. '/certs/cisco-ccna.jpg'. */
  image?: string;
  /** PDF evidence under public/, e.g. '/certs/cisco-ccna.pdf'. */
  pdf?: string;
  /** Earned credential whose certificate file has not been released yet. */
  comingSoon?: boolean;
};

export const certificationCategoryOrder: CertificationCategory[] = [
  'IT Fundamentals & Management',
  'Data & Analytics',
  'Systems & Networking',
  'AI',
  'Communication',
];

export const certifications: Certification[] = [
  {
    id: 'philnits-ip',
    title: 'IT Passport Examination (IP)',
    issuer: 'PhilNITS / ITPEC',
    date: '2026-10',
    category: 'IT Fundamentals & Management',
    status: 'Passed',
    comingSoon: true,
  },
  {
    id: 'microsoft-data-analytics',
    title: 'Data Analytics',
    issuer: 'Microsoft',
    date: '2026-05-25',
    category: 'Data & Analytics',
    credentialId: 'hBLB-4wvD',
    image: '/certs/its-data-analytics.jpg',
    pdf: '/certs/its-data-analytics.pdf',
  },
  {
    id: 'cisco-data-science',
    title: 'Introduction to Data Science',
    issuer: 'Cisco Networking Academy',
    date: '2025-11-30',
    category: 'Data & Analytics',
    image: '/certs/cisco-data-science.jpg',
    pdf: '/certs/cisco-data-science.pdf',
  },
  {
    id: 'cisco-data-analytics-essentials',
    title: 'Data Analytics Essentials',
    issuer: 'Cisco Networking Academy',
    date: '2025-05-16',
    category: 'Data & Analytics',
    image: '/certs/cisco-data-analytics-essentials.jpg',
    pdf: '/certs/cisco-data-analytics-essentials.pdf',
  },
  {
    id: 'microsoft-databases',
    title: 'Databases',
    issuer: 'Microsoft',
    date: '2025-05-14',
    category: 'Data & Analytics',
    credentialId: 'wysXb-48e2',
    image: '/certs/its-databases.jpg',
    pdf: '/certs/its-databases.pdf',
  },
  {
    id: 'microsoft-device-configuration',
    title: 'Device Configuration and Management (Windows 10)',
    issuer: 'Microsoft',
    date: '2025-12-15',
    category: 'Systems & Networking',
    credentialId: 'L4Bd-s4qq',
    image: '/certs/its-device-configuration.jpg',
    pdf: '/certs/its-device-configuration.pdf',
  },
  {
    id: 'cisco-ccna',
    title: 'CCNA: Switching, Routing, and Wireless Essentials',
    issuer: 'Cisco Networking Academy',
    date: '2025-07-15',
    category: 'Systems & Networking',
    image: '/certs/cisco-ccna.jpg',
    pdf: '/certs/cisco-ccna.pdf',
  },
  {
    id: 'cisco-packet-tracer',
    title: 'Introduction to Packet Tracer',
    issuer: 'Cisco Networking Academy',
    date: '2024-09-06',
    category: 'Systems & Networking',
    image: '/certs/cisco-packet-tracer.jpg',
    pdf: '/certs/cisco-packet-tracer.pdf',
  },
  {
    id: 'cisco-ai-fundamentals',
    title: 'AI Fundamentals with IBM SkillsBuild',
    issuer: 'Cisco Networking Academy',
    date: '2025-11-30',
    category: 'AI',
    image: '/certs/cisco-ai-fundamentals-ibm.jpg',
    pdf: '/certs/cisco-ai-fundamentals-ibm.pdf',
  },
  {
    id: 'cisco-modern-ai',
    title: 'Introduction to Modern AI',
    issuer: 'Cisco Networking Academy',
    date: '2025-11-30',
    category: 'AI',
    image: '/certs/cisco-modern-ai.jpg',
    pdf: '/certs/cisco-modern-ai.pdf',
  },
  {
    id: 'cisco-apply-ai-reviews',
    title: 'Apply AI: Analyze Customer Reviews',
    issuer: 'Cisco Networking Academy',
    date: '2025-10-28',
    category: 'AI',
    image: '/certs/cisco-apply-ai-reviews.jpg',
    pdf: '/certs/cisco-apply-ai-reviews.pdf',
  },
  {
    id: 'cisco-english-it-2',
    title: 'English for IT 2',
    issuer: 'Cisco Networking Academy',
    date: '2025-11-30',
    category: 'Communication',
    image: '/certs/cisco-english-it-2.jpg',
    pdf: '/certs/cisco-english-it-2.pdf',
  },
  {
    id: 'cisco-english-it-1',
    title: 'English for IT 1',
    issuer: 'Cisco Networking Academy',
    date: '2025-11-30',
    category: 'Communication',
    image: '/certs/cisco-english-it-1.jpg',
    pdf: '/certs/cisco-english-it-1.pdf',
  },
];
