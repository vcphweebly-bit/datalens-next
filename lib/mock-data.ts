import type { AppUser } from "@/lib/auth-config";

export type Student = {
  name: string;
  rollNo: string;
  total: number;
  percentage: number;
  grade: string;
  risk: "Low" | "Watch" | "High";
};

export type DatasetOwner = Pick<AppUser, "id" | "name" | "email" | "role" | "avatar">;

export type Dataset = {
  id: string;
  examName: string;
  className: string;
  board: string;
  uploadedAt: string;
  students: number;
  fileName: string;
  status: "Live" | "Archived";
  owner: DatasetOwner;
  createdBy: string;
  ownerId: string;
  visibility: "Private" | "Shared with school";
  lastEditedBy: string;
};

export const datasets: Dataset[] = [
  {
    id: "DL-2026-041",
    examName: "Final Performance Grid",
    className: "Class 10-A",
    board: "CBSE",
    uploadedAt: "19 Mar 2026 · 22:58",
    students: 128,
    fileName: "final_results_term2.xlsx",
    status: "Live",
    owner: { id: "usr_admin_001", name: "Samy Verma", email: "admin@datalens.local", role: "Admin", avatar: "SV" },
    createdBy: "Samy Verma",
    ownerId: "usr_admin_001",
    visibility: "Shared with school",
    lastEditedBy: "Aisha Thomas",
  },
  {
    id: "DL-2026-037",
    examName: "Midterm Precision Audit",
    className: "Class 9-B",
    board: "ICSE",
    uploadedAt: "18 Mar 2026 · 14:20",
    students: 96,
    fileName: "midterm_class9b.xlsx",
    status: "Archived",
    owner: { id: "usr_teacher_002", name: "Aisha Thomas", email: "teacher@datalens.local", role: "Teacher", avatar: "AT" },
    createdBy: "Aisha Thomas",
    ownerId: "usr_teacher_002",
    visibility: "Private",
    lastEditedBy: "Aisha Thomas",
  },
  {
    id: "DL-2026-034",
    examName: "Section Performance Atlas",
    className: "Class 8-C",
    board: "State",
    uploadedAt: "16 Mar 2026 · 10:15",
    students: 84,
    fileName: "section_atlas_8c.xlsx",
    status: "Archived",
    owner: { id: "usr_analyst_003", name: "Rohan Mehta", email: "analyst@datalens.local", role: "Analyst", avatar: "RM" },
    createdBy: "Rohan Mehta",
    ownerId: "usr_analyst_003",
    visibility: "Shared with school",
    lastEditedBy: "Samy Verma",
  },
];

export const kpis = [
  { label: "Mean score", value: "78.4%", delta: "+6.8%", tone: "cyan" },
  { label: "Top percentile", value: "94.9%", delta: "+2.1%", tone: "violet" },
  { label: "At-risk students", value: "11", delta: "-5", tone: "rose" },
  { label: "Pass confidence", value: "91.4%", delta: "+4.7%", tone: "gold" },
];

export const subjectPerformance = [
  { subject: "Mathematics", average: 81, benchmark: 74 },
  { subject: "Science", average: 77, benchmark: 72 },
  { subject: "English", average: 84, benchmark: 76 },
  { subject: "Social Sci", average: 72, benchmark: 70 },
  { subject: "Computer", average: 88, benchmark: 78 },
];

export const gradeDistribution = [
  { grade: "A1", students: 18 },
  { grade: "A2", students: 26 },
  { grade: "B1", students: 31 },
  { grade: "B2", students: 25 },
  { grade: "C1", students: 17 },
  { grade: "C2", students: 8 },
  { grade: "D", students: 2 },
  { grade: "F", students: 1 },
];

export const riskBands = [
  { band: "Low Risk", value: 82, fill: "#59d0ff" },
  { band: "Watchlist", value: 12, fill: "#ffcf70" },
  { band: "Critical", value: 6, fill: "#ff7bb0" },
];

export const ranking: Student[] = [
  { name: "Aarav Menon", rollNo: "10A-004", total: 474, percentage: 94.8, grade: "A1", risk: "Low" },
  { name: "Diya Nair", rollNo: "10A-017", total: 468, percentage: 93.6, grade: "A1", risk: "Low" },
  { name: "Krish Shah", rollNo: "10A-012", total: 455, percentage: 91, grade: "A1", risk: "Low" },
  { name: "Reyansh Gupta", rollNo: "10A-021", total: 446, percentage: 89.2, grade: "A2", risk: "Watch" },
  { name: "Mira Thomas", rollNo: "10A-028", total: 439, percentage: 87.8, grade: "A2", risk: "Watch" },
  { name: "Sara Joseph", rollNo: "10A-030", total: 301, percentage: 60.2, grade: "B2", risk: "High" },
];

export const reportModules = [
  {
    title: "Executive performance deck",
    description: "Board-ready narrative export with KPI framing, subject narratives, and cohort movement.",
  },
  {
    title: "Student report cards",
    description: "Printable individualized summaries with promotion signals, score profile, and grade confidence.",
  },
  {
    title: "Intervention watchlist",
    description: "Focused export for low performers, failure clusters, and subject-specific remediation planning.",
  },
];

export function getDatasetsForUser(userId: string) {
  return datasets.filter((dataset) => dataset.ownerId === userId || dataset.visibility === "Shared with school");
}
