import type {
  AdminUnit,
  CustomCampusDepartment,
  DepartmentCode,
  EventCategory,
  ResourceType,
  UserRole,
} from '../types/campus';

export interface BmsceDepartmentInfo {
  code: DepartmentCode;
  name: string;
  shortName: string;
  degree: string;
  stream: string;
  established: number;
  majorGroups: string[];
  accentHex: string;
  accentBgClass: string;
  accentTextClass: string;
  blockLocation: string;
  summary: string;
  isCustom?: boolean;
  customId?: string;
}

export const BMSCE_INSTITUTION = {
  fullName: 'B.M.S. College of Engineering',
  shortName: 'BMSCE',
  locationShort: 'Basavanagudi, Bengaluru',
  addressLine: 'P.O. Box No. 1908, Bull Temple Road, Basavanagudi, Bengaluru – 560 019, Karnataka, India',
  established: 1946,
  affiliation: 'Autonomous Institution under Visvesvaraya Technological University (VTU), Belagavi',
  accreditation: 'NAAC A++ Accredited (CGPA 3.83 / 4.00) · AICTE Approved · NBA Tier-I',
  motto: 'Creating Global Leaders in Engineering & Technology since 1946',
  phone: '+91-80-26622130-35',
  email: 'info@bmsce.ac.in',
  website: 'bmsce.ac.in',
  officialLogoImage: '/src/assets/images/bmsce_official_logo.jpg',
  officialSealImage: '/src/assets/images/bmsce_official_seal.svg',
  heroCampusImage: '/src/assets/images/bmsce_official_building1.png',
  campusBuildingImage: '/src/assets/images/bmsce_official_building.png',
  centralLibraryImage: '/src/assets/images/bmsce_official_library.jpg',
  eventSymposiumImage: '/src/assets/images/event_tech_symposium_1797184007153.jpg',
} as const;

export const BMSCE_DEPARTMENTS: BmsceDepartmentInfo[] = [
  {
    code: 'CSE',
    name: 'Computer Science & Engineering',
    shortName: 'Computer Science',
    degree: 'B.E.',
    stream: 'Computing & AI',
    established: 1983,
    majorGroups: [
      'AI & Machine Learning',
      'Distributed Systems & Cloud',
      'Cybersecurity & Networks',
      'Data Science & Analytics',
    ],
    accentHex: '#1D4ED8',
    accentBgClass: 'bg-blue-50',
    accentTextClass: 'text-blue-800',
    blockLocation: 'Platinum Jubilee Block (PJB)',
    summary: 'Flagship computing department specializing in systems, machine learning, cloud architecture, and research labs.',
  },
  {
    code: 'ISE',
    name: 'Information Science & Engineering',
    shortName: 'Information Science',
    degree: 'B.E.',
    stream: 'Computing & AI',
    established: 1992,
    majorGroups: [
      'Full-Stack & Software Engineering',
      'Enterprise Data Engineering',
      'Information Security',
    ],
    accentHex: '#0F766E',
    accentBgClass: 'bg-teal-50',
    accentTextClass: 'text-teal-800',
    blockLocation: 'Academic Platinum Block',
    summary: 'Software engineering, enterprise systems, applied AI, and scalable web architectures.',
  },
  {
    code: 'ECE',
    name: 'Electronics & Communication Engineering',
    shortName: 'Electronics & Comm.',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1971,
    majorGroups: [
      'VLSI & Semiconductor Design',
      'Embedded Systems & IoT',
      'Signal Processing & 5G Comm.',
    ],
    accentHex: '#B45309',
    accentBgClass: 'bg-amber-50',
    accentTextClass: 'text-amber-800',
    blockLocation: 'ECE Heritage Wing',
    summary: 'VLSI design, RF/microwave communications, robotics electronics, and embedded hardware research.',
  },
  {
    code: 'EEE',
    name: 'Electrical & Electronics Engineering',
    shortName: 'Electrical & Electronics',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1946,
    majorGroups: [
      'Power Systems & Smart Grids',
      'Electric Vehicles & Drives',
      'Renewable Energy Systems',
    ],
    accentHex: '#A16207',
    accentBgClass: 'bg-yellow-50',
    accentTextClass: 'text-yellow-800',
    blockLocation: 'Founders Main Block',
    summary: 'One of BMSCE’s founding 1946 departments advancing smart grids, EV powertrains, and high-voltage engineering.',
  },
  {
    code: 'ME',
    name: 'Mechanical Engineering',
    shortName: 'Mechanical Engg.',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1946,
    majorGroups: [
      'Robotics & Mechatronics',
      'Thermal & Aerospace Systems',
      'CAD/CAM & Additive Manufacturing',
    ],
    accentHex: '#991B1B',
    accentBgClass: 'bg-red-50',
    accentTextClass: 'text-red-800',
    blockLocation: 'Mechanical Heritage Block',
    summary: 'Founding 1946 department covering robotics, design engineering, aerospace propulsion, and precision manufacturing.',
  },
  {
    code: 'CV',
    name: 'Civil Engineering',
    shortName: 'Civil Engineering',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1946,
    majorGroups: [
      'Structural & Earthquake Engg.',
      'Urban Transportation & GIS',
      'Environmental & Green Infrastructure',
    ],
    accentHex: '#4338CA',
    accentBgClass: 'bg-indigo-50',
    accentTextClass: 'text-indigo-800',
    blockLocation: 'Founders Civil Block',
    summary: 'Founding 1946 department leading structural engineering, geotechnical design, and sustainable urban planning.',
  },
  {
    code: 'IEM',
    name: 'Industrial Engineering & Management',
    shortName: 'Industrial Engg.',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1979,
    majorGroups: [
      'Supply Chain & Operations Research',
      'Enterprise Analytics & ERP',
      'Quality & Lean Systems',
    ],
    accentHex: '#6D28D9',
    accentBgClass: 'bg-violet-50',
    accentTextClass: 'text-violet-800',
    blockLocation: 'PG & Management Annex',
    summary: 'Bridges engineering optimization with global supply chain analytics, product management, and lean manufacturing.',
  },
  {
    code: 'ETE',
    name: 'Electronics & Telecommunication Engineering',
    shortName: 'Telecommunication',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1992,
    majorGroups: [
      'Optical & Wireless Networks',
      'RF & Satellite Systems',
      'Edge Computing & IoT',
    ],
    accentHex: '#0369A1',
    accentBgClass: 'bg-sky-50',
    accentTextClass: 'text-sky-800',
    blockLocation: 'Telecom & Networking Wing',
    summary: 'Next-generation 5G/6G wireless communications, software-defined networking, and RF engineering.',
  },
  {
    code: 'EIE',
    name: 'Electronics & Instrumentation Engineering',
    shortName: 'Instrumentation',
    degree: 'B.E.',
    stream: 'Core & Circuits',
    established: 1991,
    majorGroups: [
      'Industrial Automation & PLC',
      'Sensor Networks & Control Systems',
      'MEMS & Process Instrumentation',
    ],
    accentHex: '#047857',
    accentBgClass: 'bg-emerald-50',
    accentTextClass: 'text-emerald-800',
    blockLocation: 'Science & Control Block',
    summary: 'Precision control engineering, industrial automation, autonomous sensors, and process instrumentation.',
  },
  {
    code: 'ML',
    name: 'Medical Electronics Engineering',
    shortName: 'Medical Electronics',
    degree: 'B.E.',
    stream: 'Bio, Chemical & PG',
    established: 1992,
    majorGroups: [
      'Biomedical Signal & Imaging',
      'Clinical Devices & Wearables',
      'Healthcare AI Systems',
    ],
    accentHex: '#BE123C',
    accentBgClass: 'bg-rose-50',
    accentTextClass: 'text-rose-800',
    blockLocation: 'Biomedical Innovation Wing',
    summary: 'Interdisciplinary healthcare engineering uniting diagnostic imaging, wearable sensors, and clinical instrumentation.',
  },
  {
    code: 'CH',
    name: 'Chemical Engineering',
    shortName: 'Chemical Engg.',
    degree: 'B.E.',
    stream: 'Bio, Chemical & PG',
    established: 1995,
    majorGroups: [
      'Process Design & Catalysis',
      'Clean Energy & Polymer Materials',
      'Biochemical Engineering',
    ],
    accentHex: '#C2410C',
    accentBgClass: 'bg-orange-50',
    accentTextClass: 'text-orange-800',
    blockLocation: 'Process Engineering Block',
    summary: 'Sustainable chemical process modeling, advanced materials, clean fuels, and environmental remediation.',
  },
  {
    code: 'BT',
    name: 'Bio-Technology',
    shortName: 'Bio-Technology',
    degree: 'B.E.',
    stream: 'Bio, Chemical & PG',
    established: 2002,
    majorGroups: [
      'Genomics & Bioinformatics',
      'Bioprocess & Pharmaceutical Tech',
      'Molecular & Cellular Engineering',
    ],
    accentHex: '#15803D',
    accentBgClass: 'bg-green-50',
    accentTextClass: 'text-green-800',
    blockLocation: 'Life Sciences Block',
    summary: 'Computational genomics, biopharmaceutical manufacturing, and applied life-sciences research.',
  },
  {
    code: 'MCA',
    name: 'Master of Computer Applications',
    shortName: 'MCA',
    degree: 'M.C.A.',
    stream: 'Computing & AI',
    established: 1984,
    majorGroups: [
      'Cloud-Native Applications',
      'Applied Machine Learning',
      'Enterprise Systems Architecture',
    ],
    accentHex: '#1E40AF',
    accentBgClass: 'bg-indigo-50',
    accentTextClass: 'text-indigo-800',
    blockLocation: 'PG Block (Bull Temple Wing)',
    summary: 'Postgraduate computing program producing software architects, data scientists, and enterprise engineering leads.',
  },
  {
    code: 'MBA',
    name: 'Master of Business Administration',
    shortName: 'MBA',
    degree: 'M.B.A.',
    stream: 'Bio, Chemical & PG',
    established: 1992,
    majorGroups: [
      'Finance & Quantitative Strategy',
      'Business Analytics & Product',
      'Marketing & Human Capital',
    ],
    accentHex: '#92400E',
    accentBgClass: 'bg-amber-50',
    accentTextClass: 'text-amber-800',
    blockLocation: 'Department of Management Studies',
    summary: 'Postgraduate management program integrating technology leadership, corporate finance, and analytics.',
  },
];

export const LIBRARY_DEPARTMENT_INFO: BmsceDepartmentInfo = {
  code: 'LIB',
  name: 'Central Library & Information Centre',
  shortName: 'Central Library',
  degree: 'Dept.',
  stream: 'Library & Research',
  established: 1946,
  majorGroups: [
    'Technical Circulation & Stacks',
    'Digital E-Journals & IEEE Access',
    'VTU Question Bank & Archives',
  ],
  accentHex: '#0F274A',
  accentBgClass: 'bg-amber-50',
  accentTextClass: 'text-[#0F274A]',
  blockLocation: 'Heritage Central Library Block · Bull Temple Wing',
  summary:
    'BMSCE Central Library & Information Centre housing textbooks, reference archives, IEEE/Springer portals, and research reading halls.',
};

export const DEPARTMENT_MAP: Record<DepartmentCode, BmsceDepartmentInfo> = Object.fromEntries(
  BMSCE_DEPARTMENTS.map((d) => [d.code, d])
) as Record<DepartmentCode, BmsceDepartmentInfo>;

export const ALL_DEPARTMENT_CODES: DepartmentCode[] = BMSCE_DEPARTMENTS.map((d) => d.code);

export const ADMIN_UNITS: AdminUnit[] = [
  'Academic',
  'Data Center',
  'Administrative',
  'Finance',
  'Admissions',
];

export const EVENT_CATEGORIES: EventCategory[] = [
  'Phase Shift (Tech Fest)',
  'Utsav (Cultural Fest)',
  'Department Symposium',
  'Technical Workshop',
  'Hackathon & Innovation',
  'Industry Colloquium',
  'Sports & NSS Activity',
];

export const RESOURCE_TYPES: ResourceType[] = [
  'Handwritten Notes',
  'Lecture Slides',
  'VTU / CIE Past Paper',
  'Lab Manual',
  'Senior Reference Guide',
];

export const WEBSITE_MANAGER_EMAIL = 'advithashenoy@gmail.com';

export const ASSIGNABLE_ROLES: Array<Exclude<UserRole, 'website_manager'>> = [
  'student',
  'faculty',
  'proctor',
  'hod',
  'principal',
  'placement',
  'librarian',
  'admin',
];

export const ROLE_META: Record<
  UserRole,
  { label: string; titleLabel: string; defaultDesignation: string; description: string }
> = {
  website_manager: {
    label: 'Website Manager',
    titleLabel: 'BMSCE Website Manager',
    defaultDesignation: 'Chief Website Manager & Access Controller',
    description:
      'Exclusive institutional authority to provision user accounts, assign roles and designations, and govern portal access.',
  },
  student: {
    label: 'Student',
    titleLabel: 'BMSCE Student',
    defaultDesignation: 'Undergraduate Engineering Student',
    description:
      'Track VTU grades, attendance, events, activity points, library loans, senior notes & document requests.',
  },
  faculty: {
    label: 'Faculty',
    titleLabel: 'Faculty Member',
    defaultDesignation: 'Assistant Professor',
    description:
      'Manage courses, record CIE/SEE marks, mark attendance, publish events & verify senior study notes.',
  },
  proctor: {
    label: 'Proctor',
    titleLabel: 'Faculty Proctor',
    defaultDesignation: 'Faculty Proctor & Academic Mentor',
    description:
      'Mentor assigned wards, monitor attendance shortages, and approve Stage 1 academic document requests.',
  },
  hod: {
    label: 'HOD',
    titleLabel: 'Head of Department',
    defaultDesignation: 'Professor & Head of Department',
    description:
      'Oversee department courses, confirm campus events, verify notes, and process Stage 2 HOD approvals.',
  },
  principal: {
    label: 'Principal',
    titleLabel: 'Principal, BMSCE',
    defaultDesignation: 'Principal, B.M.S. College of Engineering',
    description:
      'Institution-wide governance across all BMSCE departments and Stage 3 Principal document authorization.',
  },
  placement: {
    label: 'Placement Cell',
    titleLabel: 'Training & Placement Officer',
    defaultDesignation: 'Training & Placement Coordinator',
    description:
      'Publish BMSCE placement drives, verify student CGPA & activity-point eligibility, and manage shortlists.',
  },
  librarian: {
    label: 'Library Faculty',
    titleLabel: 'Central Library Faculty',
    defaultDesignation: 'Librarian & Information Officer',
    description:
      'Manage BMSCE Central Library books & e-resources, process member circulation & overdue loans, audit no-dues, and publish library circulars.',
  },
  admin: {
    label: 'Administration',
    titleLabel: 'Administrative Officer',
    defaultDesignation: 'Administrative Section Officer',
    description:
      'Process Stage 4 office issuance (Academic, Data Center, Administrative, Finance, Admissions) & manage unit operations.',
  },
};

export function mergeAcademicDepartments(
  customDepartments: CustomCampusDepartment[] = []
): BmsceDepartmentInfo[] {
  const byCode = new Map<string, BmsceDepartmentInfo>(
    BMSCE_DEPARTMENTS.map((d) => [d.code.toUpperCase(), d])
  );

  for (const custom of customDepartments) {
    if (custom.kind !== 'academic') continue;
    const code = custom.code.trim().toUpperCase();
    if (!code) continue;
    if (byCode.has(code)) continue;
    byCode.set(code, {
      code,
      name: custom.name.trim(),
      shortName: custom.name.trim().slice(0, 24),
      degree: custom.degree?.trim() || 'B.E.',
      stream: custom.stream?.trim() || 'Computing & AI',
      established: new Date(custom.createdAt || Date.now()).getFullYear(),
      majorGroups:
        custom.majorGroups && custom.majorGroups.length > 0
          ? custom.majorGroups
          : [`${custom.name.trim()} Core`],
      accentHex: '#0F274A',
      accentBgClass: 'bg-slate-100',
      accentTextClass: 'text-[#0F274A]',
      blockLocation: custom.blockLocation?.trim() || 'BMSCE Academic Wing',
      summary:
        custom.summary?.trim() ||
        `${custom.name.trim()} department added by the BMSCE Website Manager.`,
      isCustom: true,
      customId: custom.id,
    });
  }

  return Array.from(byCode.values());
}

export function mergeAdminDepartments(
  customDepartments: CustomCampusDepartment[] = []
): AdminUnit[] {
  const seen = new Set<string>(ADMIN_UNITS.map((u) => u.toLowerCase()));
  const merged: AdminUnit[] = [...ADMIN_UNITS];

  for (const custom of customDepartments) {
    if (custom.kind !== 'administrative') continue;
    const label = custom.name.trim();
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    merged.push(label);
  }

  return merged;
}

export function getDepartmentInfo(
  code: DepartmentCode,
  customDepartments: CustomCampusDepartment[] = []
): BmsceDepartmentInfo {
  if (code.toUpperCase() === 'LIB') return LIBRARY_DEPARTMENT_INFO;
  const all = mergeAcademicDepartments(customDepartments);
  const match = all.find((d) => d.code.toUpperCase() === code.toUpperCase());
  if (match) return match;
  return {
    code,
    name: code,
    shortName: code,
    degree: 'B.E.',
    stream: 'Engineering',
    established: 1946,
    majorGroups: [`${code} Core`],
    accentHex: '#0F274A',
    accentBgClass: 'bg-slate-100',
    accentTextClass: 'text-[#0F274A]',
    blockLocation: 'BMSCE Basavanagudi Campus',
    summary: `B.M.S. College of Engineering ${code} Department.`,
  };
}

export function getDepartmentName(
  code: DepartmentCode | 'All Departments',
  customDepartments: CustomCampusDepartment[] = []
): string {
  if (code === 'All Departments') return 'All Departments';
  return getDepartmentInfo(code, customDepartments).name;
}

export function isStaffRole(role: UserRole): boolean {
  return role !== 'student';
}

export interface AdminUnitProfile {
  unit: AdminUnit;
  officeTitle: string;
  location: string;
  mandate: string;
  recordTypes: string[];
  issueCategories: string[];
}

export const ADMIN_UNIT_PROFILES: Record<string, AdminUnitProfile> = {
  Academic: {
    unit: 'Academic',
    officeTitle: 'Academic Section & Controller of Examinations Desk',
    location: 'B.S. Narayan Platinum Jubilee Block · Ground Floor',
    mandate:
      'Assign section timetables, allocate teaching faculty to subjects & sections, manage student course enrollments, and issue VTU transcripts, provisional degrees & NOCs.',
    recordTypes: [
      'Section Timetable Schedule Approval',
      'Student Course Registration Override',
      'VTU Exam & Transcript Verification',
      'Autonomous Credit Transfer / Backlog Review',
    ],
    issueCategories: ['Academic & Timetable', 'Attendance / Marks Discrepancy'],
  },
  Finance: {
    unit: 'Finance',
    officeTitle: 'Finance, Accounts & Scholarship Wing',
    location: 'Main Heritage Block · Accounts Wing',
    mandate:
      'Audit semester tuition fee clearances, verify no-dues ledgers, process SSP/NSP scholarship attestations, and issue bank education loan fee structure letters.',
    recordTypes: [
      'Semester Tuition Fee Clearance',
      'SSP / NSP Scholarship Verification',
      'Education Loan Fee Estimate Audit',
      'Lab / Library No-Dues Settlement',
    ],
    issueCategories: ['Administrative / Fee Desk'],
  },
  'Data Center': {
    unit: 'Data Center',
    officeTitle: 'BMSCE Data Center & Campus IT Cell',
    location: 'New Academic Block · Level 2',
    mandate:
      'Provision @bmsce.ac.in institutional emails, issue Smart RFID ID cards, reset campus Wi-Fi/LMS access, and maintain classroom & lab IT infrastructure.',
    recordTypes: [
      'Smart RFID Campus ID Issuance',
      '@bmsce.ac.in Email & Portal Provisioning',
      'Campus Wi-Fi / MAC Address Registration',
      'Department Lab System Ticket',
    ],
    issueCategories: ['IT & Portal Support', 'Campus Infrastructure & Labs'],
  },
  Admissions: {
    unit: 'Admissions',
    officeTitle: 'Admissions, Allotment & Original Custody Office',
    location: 'Main Heritage Block · Admissions Counter',
    mandate:
      'Verify KCET / COMEDK / Management quota allotments, track 10th/12th/TC original document custody, finalize USN mappings, and issue Transfer & Migration certificates.',
    recordTypes: [
      'Original Marks Card Custody Log',
      'KCET / COMEDK / MQ Allotment Verification',
      'USN & Admission Register Finalization',
      'Temporary Original Document Release',
    ],
    issueCategories: ['Administrative / Fee Desk'],
  },
  Library: {
    unit: 'Library',
    officeTitle: 'Central Library & Information Centre',
    location: 'Heritage Central Library Wing · Bull Temple Road',
    mandate:
      'Curate textbooks, IEEE/Springer digital resources, manage member circulation counters, verify DrillBit plagiarism clearances, and issue Library No-Dues clearances.',
    recordTypes: [
      'Library No-Dues Clearance',
      'IEEE / Springer Remote Access Provisioning',
      'Book Procurement Recommendation',
      'Project Report DrillBit Similarity Verification',
    ],
    issueCategories: ['Library & Resources'],
  },
  Administrative: {
    unit: 'Administrative',
    officeTitle: 'Administrative & General Campus Operations Office',
    location: 'Main Heritage Block · Room 104',
    mandate:
      'Coordinate bonafide & conduct verification, BMTC bus/hostel pass endorsements, campus auditorium & seminar hall reservations, and hostel/facility clearances.',
    recordTypes: [
      'Hostel / BMTC Bus Pass Endorsement',
      'Auditorium / Seminar Hall Reservation',
      'Passport / Visa Conduct Clearance',
      'Campus Facility Maintenance Dispatch',
    ],
    issueCategories: ['Hostel & Facilities', 'Campus Infrastructure & Labs', 'Administrative / Fee Desk'],
  },
};

export function getAdminUnitProfile(unit: AdminUnit): AdminUnitProfile {
  if (ADMIN_UNIT_PROFILES[unit]) return ADMIN_UNIT_PROFILES[unit];
  return {
    unit,
    officeTitle: `BMSCE ${unit} Administrative Office`,
    location: 'B.M.S. College of Engineering, Basavanagudi',
    mandate: `Manage operational tasks, student clearance logs, and Stage 4 official issuances routed to ${unit}.`,
    recordTypes: [
      `${unit} Clearance Verification`,
      `${unit} Student Request Audit`,
      `${unit} Operational Task`,
    ],
    issueCategories: ['Administrative / Fee Desk', 'Campus Infrastructure & Labs'],
  };
}
