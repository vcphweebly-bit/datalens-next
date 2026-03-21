import type { AppUser } from "@/lib/auth-config";

export const INFO_COLUMNS = ["Name", "Roll No", "Admission No", "Class", "Resident"] as const;

export const GRADE_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2", "D", "F"] as const;

export type Grade = (typeof GRADE_ORDER)[number];

export type StudentRecord = {
  Name: string;
  "Roll No": string;
  "Admission No": string;
  Class: string;
  Resident: string;
  Total: number;
  Perc: number;
  Grade: Grade;
  Status: "Pass" | "Fail";
  Rank: number;
  [subject: string]: string | number;
};

export type DatasetOwner = Pick<AppUser, "id" | "name" | "email" | "role" | "avatar">;

export type DatasetMeta = {
  id: string;
  examName: string;
  className: string;
  fileName: string;
  uploadedAt: string;
  students: number;
  subjects: string[];
  ownerId: string;
  ownerName: string;
  ownerRole: AppUser["role"];
  ownerAvatar: string;
  ownerEmail: string;
};

export type StoredDataset = DatasetMeta & {
  records: StudentRecord[];
};

export function getGrade(percentage: number): Grade {
  if (percentage >= 90) return "A1";
  if (percentage >= 81) return "A2";
  if (percentage >= 71) return "B1";
  if (percentage >= 61) return "B2";
  if (percentage >= 51) return "C1";
  if (percentage >= 41) return "C2";
  if (percentage >= 33) return "D";
  return "F";
}

export function normalizeColumnName(value: unknown) {
  return String(value ?? "").trim();
}

export function getPromotionText(currentClass: string, grade: Grade) {
  if (grade === "F") return "HELD BACK";
  const match = String(currentClass).match(/\d+/);
  if (match) return `PROMOTED TO CLASS ${Number(match[0]) + 1}`;
  return "PROMOTED TO NEXT HIGHER CLASS";
}

export function preprocessWorkbookRows(rows: Record<string, unknown>[]) {
  if (!rows.length) throw new Error("The worksheet is empty.");

  const normalizedRows = rows.map((row) => {
    const entries = Object.entries(row).map(([key, value]) => [normalizeColumnName(key), value]);
    return Object.fromEntries(entries);
  });

  const firstKeys = Object.keys(normalizedRows[0]);
  if (!firstKeys.length) throw new Error("No usable columns were detected.");

  const firstColumn = firstKeys[0];
  const renamedRows = normalizedRows.map((row) => {
    const copy = { ...row };
    if (firstColumn !== "Name") {
      copy.Name = copy[firstColumn];
      delete copy[firstColumn];
    }
    return copy;
  });

  const excluded = new Set([...INFO_COLUMNS, "Total", "Perc", "Rank", "Grade", "Status"]);
  const subjects = Object.keys(renamedRows[0]).filter((key) => key && !excluded.has(key as never) && !key.startsWith("Unnamed"));

  if (!subjects.length) {
    throw new Error("No subject columns detected. Keep student info columns and subject mark columns in the workbook.");
  }

  const records: StudentRecord[] = renamedRows.map((row) => {
    const base = {
      Name: String(row.Name ?? "-"),
      "Roll No": String(row["Roll No"] ?? "-"),
      "Admission No": String(row["Admission No"] ?? "-"),
      Class: String(row.Class ?? "-"),
      Resident: String(row.Resident ?? "-"),
    } as StudentRecord;

    let total = 0;
    for (const subject of subjects) {
      const numeric = Number(row[subject] ?? 0);
      const mark = Number.isFinite(numeric) ? numeric : 0;
      base[subject] = mark;
      total += mark;
    }

    const perc = subjects.length ? (total / (subjects.length * 100)) * 100 : 0;
    const grade = getGrade(perc);
    base.Total = Number(total.toFixed(2));
    base.Perc = Number(perc.toFixed(2));
    base.Grade = grade;
    base.Status = grade === "F" ? "Fail" : "Pass";
    base.Rank = 0;
    return base;
  });

  records.sort((a, b) => Number(b.Total) - Number(a.Total) || String(a.Name).localeCompare(String(b.Name)));
  records.forEach((record, index) => {
    record.Rank = index + 1;
  });

  return {
    records,
    subjects,
  };
}

export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function gradeCounts(records: StudentRecord[]) {
  return GRADE_ORDER.map((grade) => ({ grade, students: records.filter((record) => record.Grade === grade).length }));
}

export function subjectPerformance(records: StudentRecord[], subjects: string[]) {
  return subjects.map((subject) => {
    const values = records.map((record) => Number(record[subject] ?? 0));
    const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    const benchmark = Math.max(0, Math.min(100, average - 6 + (subjects.indexOf(subject) % 3) * 3));
    return {
      subject,
      average: Number(average.toFixed(1)),
      benchmark: Number(benchmark.toFixed(1)),
    };
  });
}

export function failureBySubject(records: StudentRecord[], subjects: string[]) {
  return subjects.map((subject) => ({
    subject,
    failures: records.filter((record) => Number(record[subject] ?? 0) < 33).length,
  }));
}

export function riskBands(records: StudentRecord[]) {
  const low = records.filter((record) => record.Perc >= 60).length;
  const watch = records.filter((record) => record.Perc >= 33 && record.Perc < 60).length;
  const critical = records.filter((record) => record.Perc < 33).length;
  return [
    { band: "Low Risk", value: low, fill: "#59d0ff" },
    { band: "Watchlist", value: watch, fill: "#ffcf70" },
    { band: "Critical", value: critical, fill: "#ff7bb0" },
  ];
}

export function toStoredDataset(meta: Omit<DatasetMeta, "students"> & { records: StudentRecord[]; subjects: string[] }): StoredDataset {
  return {
    ...meta,
    students: meta.records.length,
    records: meta.records,
    subjects: meta.subjects,
  };
}
