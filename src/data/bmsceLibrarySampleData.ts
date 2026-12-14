import type { LibraryBook, ResourceType } from '../types/campus';

export type SampleLibraryBookSeed = Omit<LibraryBook, 'id'>;

export interface SampleLibraryGuideSeed {
  title: string;
  department: string;
  courseCode: string;
  courseTitle: string;
  semester: number;
  resourceType: ResourceType;
  pageCount: number;
  summary: string;
  contentNotes: string;
  externalUrl?: string;
  keyTopics: string[];
}

export const SAMPLE_LIBRARY_BOOKS: SampleLibraryBookSeed[] = [
  {
    isbn: '978-0262046305',
    title: 'Introduction to Algorithms (4th Edition)',
    author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
    department: 'CSE',
    subject: 'Design & Analysis of Algorithms',
    shelfLocation: 'Rack CS-04 · Floor 1',
    callNumber: '005.1 COR-4',
    format: 'Textbook',
    totalCopies: 18,
    availableCopies: 18,
    publicationYear: 2022,
    eResourceUrl: 'https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/',
    description:
      'Core VTU autonomous reference for asymptotic analysis, dynamic programming, greedy algorithms, and graph theory.',
  },
  {
    isbn: '978-1119800361',
    title: 'Operating System Concepts (10th Edition)',
    author: 'Abraham Silberschatz, Peter B. Galvin, Greg Gagne',
    department: 'CSE',
    subject: 'Operating Systems',
    shelfLocation: 'Rack CS-07 · Floor 1',
    callNumber: '005.43 SIL-10',
    format: 'Textbook',
    totalCopies: 14,
    availableCopies: 14,
    publicationYear: 2021,
    eResourceUrl: 'https://www.os-book.com/OS10/',
    description:
      'Standard BMSCE textbook covering CPU scheduling, process synchronization, deadlocks, and virtual memory management.',
  },
  {
    isbn: '978-0134757599',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    department: 'ISE',
    subject: 'Distributed Systems & Databases',
    shelfLocation: 'Rack IS-02 · Floor 1',
    callNumber: '005.74 KLE',
    format: 'Reference',
    totalCopies: 8,
    availableCopies: 8,
    publicationYear: 2020,
    description:
      'Deep architectural guide on replication, partitioning, consensus protocols, and stream processing for senior ISE/CSE electives.',
  },
  {
    isbn: '978-0133594140',
    title: 'Computer Networking: A Top-Down Approach (8th Edition)',
    author: 'James F. Kurose, Keith W. Ross',
    department: 'ISE',
    subject: 'Computer Networks',
    shelfLocation: 'Rack IS-05 · Floor 1',
    callNumber: '004.6 KUR-8',
    format: 'Textbook',
    totalCopies: 15,
    availableCopies: 15,
    publicationYear: 2021,
    description:
      'Protocol-layer coverage from HTTP/DNS/QUIC down to TCP congestion control, SDN, and wireless networking.',
  },
  {
    isbn: '978-0134092669',
    title: 'CMOS VLSI Design: A Circuits and Systems Perspective',
    author: 'Neil H. E. Weste, David Money Harris',
    department: 'ECE',
    subject: 'VLSI Design',
    shelfLocation: 'Rack EC-11 · Floor 2',
    callNumber: '621.395 WES',
    format: 'Textbook',
    totalCopies: 10,
    availableCopies: 10,
    publicationYear: 2019,
    description:
      'BMSCE ECE department primary reference on CMOS logic, static timing analysis, SRAM design, and FinFET scaling.',
  },
  {
    isbn: '978-1119457503',
    title: 'Power System Analysis and Design',
    author: 'J. Duncan Glover, Thomas J. Overbye, Mulukutla S. Sarma',
    department: 'EEE',
    subject: 'Power Systems & Smart Grids',
    shelfLocation: 'Rack EE-03 · Floor 2',
    callNumber: '621.31 GLO',
    format: 'Textbook',
    totalCopies: 12,
    availableCopies: 12,
    publicationYear: 2022,
    description:
      'Transmission line modeling, load-flow analysis, symmetrical faults, and smart-grid transient stability.',
  },
  {
    isbn: '978-1260597707',
    title: "Shigley's Mechanical Engineering Design (11th Edition)",
    author: 'Richard G. Budynas, J. Keith Nisbett',
    department: 'ME',
    subject: 'Design of Machine Elements',
    shelfLocation: 'Rack ME-06 · Floor 2',
    callNumber: '621.815 BUD',
    format: 'Textbook',
    totalCopies: 16,
    availableCopies: 16,
    publicationYear: 2020,
    description:
      'Foundational BMSCE Mechanical reference for fatigue failure theories, shaft design, bearings, and bolted joints.',
  },
  {
    isbn: '978-0134610672',
    title: 'Structural Analysis (10th Edition)',
    author: 'Russell C. Hibbeler',
    department: 'CV',
    subject: 'Structural Engineering',
    shelfLocation: 'Rack CV-02 · Floor 2',
    callNumber: '624.171 HIB',
    format: 'Textbook',
    totalCopies: 11,
    availableCopies: 11,
    publicationYear: 2020,
    description:
      'Matrix stiffness methods, indeterminate trusses, influence lines, and lateral load frame analysis.',
  },
  {
    isbn: '978-0128189160',
    title: 'IEEE Xplore & VTU Research Methodology Compendium',
    author: 'C. R. Kothari & BMSCE Research Council',
    department: 'LIB',
    subject: 'Research Methodology & IPR',
    shelfLocation: 'Reference Archive · Floor 1',
    callNumber: '001.42 KOT',
    format: 'Journal',
    totalCopies: 6,
    availableCopies: 6,
    publicationYear: 2024,
    eResourceUrl: 'https://ieeexplore.ieee.org/',
    description:
      'Campus IEEE/Springer citation manual, patent filing primer, and VTU Research Methodology & IPR reference set.',
  },
  {
    isbn: '978-1264258185',
    title: 'Corporate Finance & Quantitative Analytics for Engineering Managers',
    author: 'Stephen A. Ross, Randolph W. Westerfield, Jeffrey Jaffe',
    department: 'MBA',
    subject: 'Financial Management',
    shelfLocation: 'PG Wing Rack MB-04',
    callNumber: '658.15 ROS',
    format: 'Reference',
    totalCopies: 9,
    availableCopies: 9,
    publicationYear: 2022,
    description:
      'Capital budgeting, valuation models, risk-adjusted returns, and corporate strategy for BMSCE MBA & IEM cohorts.',
  },
];

export const SAMPLE_LIBRARY_GUIDES: SampleLibraryGuideSeed[] = [
  {
    title: 'BMSCE IEEE Xplore, SpringerLink & VTU e-Consortium Access Guide',
    department: 'LIB',
    courseCode: 'LIB-101',
    courseTitle: 'Central Library Digital Portal & E-Journals',
    semester: 1,
    resourceType: 'Senior Reference Guide',
    pageCount: 14,
    summary:
      'Step-by-step instructions to access IEEE Xplore, SpringerLink, Elsevier ScienceDirect, and VTU e-Shikshana on campus Wi-Fi and remote login.',
    contentNotes:
      '1. Connect to BMSCE-Campus Wi-Fi or sign in via the BMSCE Central Library Remote Access Portal using your @bmsce.ac.in institutional ID.\n2. Subscribed Databases: IEEE All-Society Periodicals Package, Springer Engineering eBooks, ASME/ASCE Civil & Mechanical Journals, ProQuest ABI/INFORM.\n3. Citation Export: Export BibTeX directly from IEEE Xplore for final-year B.E. and M.Tech dissertations (IEEE Standard Format).\n4. Plagiarism Check (Turnitin/DrillBit): Submit chapter drafts at the Central Library Research Cell before HOD synopsis clearance.',
    externalUrl: 'https://ieeexplore.ieee.org/',
    keyTopics: ['IEEE Xplore', 'SpringerLink', 'Turnitin / DrillBit', 'VTU e-Shikshana'],
  },
  {
    title: 'Autonomous Previous Year CIE & SEE Question Paper Archive Index',
    department: 'LIB',
    courseCode: 'LIB-202',
    courseTitle: 'BMSCE Autonomous Examination Archives',
    semester: 3,
    resourceType: 'VTU / CIE Past Paper',
    pageCount: 28,
    summary:
      'Catalog index of BMSCE Autonomous Semester End Exam (SEE) papers from 2019–2025 organized by scheme (2022 CBCS & 2024 NEP Scheme).',
    contentNotes:
      '• Coverage: All 14 UG/PG departments (CSE, ISE, ECE, EEE, ME, CV, ETE, EIE, IEM, ML, CH, BT, MCA, MBA).\n• Location: Digital Reading Hall Terminal 01–12 & Bound Reference Volumes at Counter B.\n• Scheme Mapping: Includes 18CS / 22CS / 24CS equivalence tables for backlog & credit-transfer preparation.',
    keyTopics: ['Autonomous SEE Papers', '22 Scheme', 'Model Solutions', 'CIE Question Banks'],
  },
  {
    title: 'B.E. Final Year Capstone Project Report & IEEE Template Handbook',
    department: 'LIB',
    courseCode: 'LIB-401',
    courseTitle: 'Dissertation & Technical Writing Standards',
    semester: 7,
    resourceType: 'Lab Manual',
    pageCount: 22,
    summary:
      'Official BMSCE Central Library formatting specification for 8th Semester Major Project hardbound black-and-gold archive copies.',
    contentNotes:
      '• Margin & Font Specification: Left 1.25 in, Right/Top/Bottom 1.0 in; Times New Roman 12pt body, 1.5 line spacing.\n• Similarity Threshold: Must achieve <= 15% similarity on DrillBit at Central Library Verification Counter prior to Viva Voce.\n• Repository Deposit: Upload softcopy PDF/A alongside signed Proctor & HOD certificate.',
    keyTopics: ['Project Report Format', 'DrillBit Clearance', 'Hardbound Archive', 'IEEE Citation'],
  },
  {
    title: 'Competitive Exam & Higher Studies Corner (GATE / GRE / CAT)',
    department: 'LIB',
    courseCode: 'LIB-305',
    courseTitle: 'Career & Competitive Reference Wing',
    semester: 5,
    resourceType: 'Handwritten Notes',
    pageCount: 36,
    summary:
      'Curated shelf guide to BMSCE Central Library GATE (CS, EC, EE, ME, CE), GRE Quantitative, and CAT preparation collections.',
    contentNotes:
      '• Reference Wing Mezzanine Level holds 450+ GATE previous year solved topic books, Standard Data Handbooks (PSG Design Data, IS Codes), and GRE/IELTS prep guides.\n• Extended Reference Lending: Reference desk issues IS 456 / IS 800 / Design Data Handbooks for 2-day exam preparation slots.',
    keyTopics: ['GATE PYQs', 'PSG Design Data Book', 'IS Codes', 'GRE & CAT Prep'],
  },
];
