"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import * as XLSX from "xlsx";
import {
  ArrowDownToLine,
  Database,
  FileSpreadsheet,
  Trash2,
  Upload,
  Trophy,
  ShieldAlert,
  BarChart3,
} from "lucide-react";
import { AuthLogoutButton } from "@/components/auth-logout-button";
import type { AppUser } from "@/lib/auth-config";
import {
  GradeDistributionChart,
  RiskChart,
  SubjectPerformanceChart,
  FailureChart,
} from "@/components/charts";
import {
  failureBySubject,
  formatPercent,
  getPromotionText,
  gradeCounts,
  preprocessWorkbookRows,
  riskBands,
  subjectPerformance,
  toStoredDataset,
  type StoredDataset,
  type StudentRecord,
} from "@/lib/datalens";

async function exportStudentPdf(student: StudentRecord, subjects: string[]) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf/dist/jspdf.umd.min.js"),
    import("jspdf-autotable"),
  ]);

  const autoTable = autoTableModule.default;
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const logoResponse = await fetch("/datalens-pdf-logo-horizontal-fixed.png");
  const logoBlob = await logoResponse.blob();
  const logoDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(logoBlob);
  });

  doc.setFillColor(8, 16, 38);
  doc.rect(0, 0, 210, 32, "F");
  doc.addImage(logoDataUrl, "PNG", 12, 6, 52, 18, undefined, "FAST");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Powered by codewright.space", 70, 14);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("© All rights reserved.", 70, 21);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Student Result Card", 16, 42);

  const infoRows = [
    ["Student", String(student.Name)],
    ["Roll No", String(student["Roll No"])],
    ["Admission No", String(student["Admission No"])],
    ["Class", String(student.Class)],
    ["Resident", String(student.Resident)],
    ["Rank", String(student.Rank)],
    ["Percentage", `${student.Perc}%`],
    ["Grade", String(student.Grade)],
    ["Status", String(student.Status)],
    ["Promotion", getPromotionText(String(student.Class), student.Grade)],
  ];

  autoTable(doc, {
    startY: 48,
    head: [["Field", "Value"]],
    body: infoRows,
    theme: "grid",
    headStyles: { fillColor: [30, 41, 59] },
    styles: { fontSize: 10 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 42 }, 1: { cellWidth: 128 } },
  });

  const lastTable = doc as typeof doc & { lastAutoTable?: { finalY?: number } };

  autoTable(doc, {
    startY: lastTable.lastAutoTable?.finalY ? lastTable.lastAutoTable.finalY + 8 : 118,
    head: [["Subject", "Marks", "Max Marks"]],
    body: subjects.map((subject) => [subject, String(student[subject]), "100"]),
    foot: [["Overall", String(student.Total), String(subjects.length * 100)]],
    theme: "striped",
    headStyles: { fillColor: [14, 165, 233] },
    footStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 10 },
  });

  const signatureY = 258;
  [
    { x1: 18, x2: 62, label: "Class Teacher" },
    { x1: 84, x2: 128, label: "Examination Head" },
    { x1: 150, x2: 194, label: "Principal" },
  ].forEach((item) => {
    doc.line(item.x1, signatureY, item.x2, signatureY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(item.label, (item.x1 + item.x2) / 2, signatureY + 10, { align: "center" });
  });

  doc.setDrawColor(148, 163, 184);
  doc.line(16, 278, 194, 278);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("DataLens · Powered by codewright.space · © All rights reserved.", 16, 286);
  doc.save(`${String(student.Name).replace(/\s+/g, "_")}_result_card.pdf`);
}

export function DataLensStudio({ currentUser }: { currentUser: AppUser }) {
  const [datasets, setDatasets] = useState<StoredDataset[]>([]);
  const [activeDatasetId, setActiveDatasetId] = useState<string>("");
  const [examName, setExamName] = useState("Term Result");
  const [pendingFileName, setPendingFileName] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingDataset, setPendingDataset] = useState<StoredDataset | null>(null);

  useEffect(() => {
    async function loadDatasets() {
      const response = await fetch("/api/datasets", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as { datasets?: StoredDataset[] } | null;
      const next = payload?.datasets ?? [];
      setDatasets(next);
      if (next[0]) setActiveDatasetId(next[0].id);
    }

    void loadDatasets();
  }, []);

  const activeDataset = useMemo(() => {
    if (pendingDataset) return pendingDataset;
    return datasets.find((dataset) => dataset.id === activeDatasetId) ?? null;
  }, [activeDatasetId, datasets, pendingDataset]);

  const analytics = useMemo(() => {
    if (!activeDataset) return null;
    const records = activeDataset.records;
    const subjects = activeDataset.subjects;
    const totalStudents = records.length;
    const average = totalStudents ? records.reduce((sum, record) => sum + record.Perc, 0) / totalStudents : 0;
    const passRate = totalStudents ? (records.filter((record) => record.Status === "Pass").length / totalStudents) * 100 : 0;
    const toppers = [...records].sort((a, b) => a.Rank - b.Rank).slice(0, 5);
    const borderline = records.filter((record) => record.Perc >= 33 && record.Perc < 45);
    const failed = records.filter((record) => record.Status === "Fail");

    return {
      totalStudents,
      average,
      passRate,
      topper: toppers[0]?.Name ?? "-",
      failCount: failed.length,
      toppers,
      borderline,
      failed,
      gradeData: gradeCounts(records),
      subjectData: subjectPerformance(records, subjects),
      failureData: failureBySubject(records, subjects),
      riskData: riskBands(records),
    };
  }, [activeDataset]);

  useEffect(() => {
    if (activeDataset?.records[0]) {
      setSelectedStudent((current) => current || activeDataset.records[0].Name);
    }
  }, [activeDataset]);

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      let rows: Record<string, unknown>[] = [];
      let selectedSheetName = "";

      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const parsed = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
        if (parsed.length) {
          rows = parsed;
          selectedSheetName = sheetName;
          break;
        }
      }

      if (!rows.length) {
        throw new Error("I couldn't find any usable rows in this workbook. Make sure at least one sheet has a normal header row and student data underneath it.");
      }

      const { records, subjects } = preprocessWorkbookRows(rows);
      const className = String(records[0]?.Class ?? "-");
      const dataset = toStoredDataset({
        id: `DL-${Date.now()}`,
        examName: examName.trim() || file.name.replace(/\.[^.]+$/, ""),
        className,
        fileName: file.name,
        uploadedAt: new Date().toLocaleString(),
        records,
        subjects,
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        ownerRole: currentUser.role,
        ownerAvatar: currentUser.avatar,
        ownerEmail: currentUser.email,
      });

      setPendingFileName(file.name);
      setPendingDataset(dataset);
      setActiveDatasetId(dataset.id);
      setSelectedStudent(records[0]?.Name ?? "");
      setSuccess(`Prepared ${records.length} student records from ${file.name} using sheet "${selectedSheetName}". Save it if you want it kept.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Failed to parse workbook.");
    } finally {
      event.target.value = "";
    }
  }

  async function persistPendingDataset() {
    if (!pendingDataset) return;
    const response = await fetch("/api/datasets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataset: pendingDataset }),
    });
    const payload = (await response.json().catch(() => null)) as { dataset?: StoredDataset; error?: string } | null;
    if (!response.ok || !payload?.dataset) {
      setError(payload?.error || "Failed to save dataset.");
      return;
    }
    const next = [payload.dataset, ...datasets.filter((dataset) => dataset.id !== payload.dataset?.id)];
    setDatasets(next);
    setPendingDataset(null);
    setActiveDatasetId(payload.dataset.id);
    setSuccess(`Saved ${payload.dataset.examName} locally for ${currentUser.name}.`);
  }

  function openDataset(datasetId: string) {
    setPendingDataset(null);
    setActiveDatasetId(datasetId);
    setSuccess("");
    setError("");
  }

  async function deleteDataset(datasetId: string) {
    const response = await fetch(`/api/datasets?id=${encodeURIComponent(datasetId)}`, { method: "DELETE" });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error || "Failed to delete dataset.");
      return;
    }
    const next = datasets.filter((dataset) => dataset.id !== datasetId);
    setDatasets(next);
    if (activeDatasetId === datasetId) setActiveDatasetId(next[0]?.id ?? "");
  }

  function exportMasterSheet() {
    if (!activeDataset) return;
    const sheet = XLSX.utils.json_to_sheet(activeDataset.records);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "DataLens Results");
    XLSX.writeFile(workbook, `${activeDataset.examName.replace(/\s+/g, "_")}_master_results.xlsx`);
  }

  async function exportStudentReport(student: StudentRecord) {
    if (!activeDataset) return;
    await exportStudentPdf(student, activeDataset.subjects);
  }

  function exportDatasetSnapshot() {
    if (!activeDataset || !analytics) return;
    const workbook = XLSX.utils.book_new();
    const summarySheet = XLSX.utils.json_to_sheet([{ Product: "DataLens", PoweredBy: "codewright.space", Copyright: "© 2026 DataLens. All rights reserved.", Dataset: activeDataset.examName, Class: activeDataset.className, File: activeDataset.fileName, UploadedAt: activeDataset.uploadedAt, Owner: activeDataset.ownerName, Students: analytics.totalStudents, Subjects: activeDataset.subjects.join(", "), ClassAverage: analytics.average.toFixed(2), PassRate: analytics.passRate.toFixed(2), TopPerformer: analytics.topper, BorderlineStudents: analytics.borderline.length, FailedStudents: analytics.failCount }]);
    const rankingSheet = XLSX.utils.json_to_sheet(activeDataset.records.map((student) => ({ Rank: student.Rank, Name: student.Name, RollNo: student["Roll No"], Total: student.Total, Percentage: student.Perc, Grade: student.Grade, Status: student.Status })));
    const topperSheet = XLSX.utils.json_to_sheet(analytics.toppers.map((student) => ({ Rank: student.Rank, Name: student.Name, Percentage: student.Perc, Grade: student.Grade })));
    const borderlineSheet = XLSX.utils.json_to_sheet((analytics.borderline.length ? analytics.borderline : [{ Name: "None", Perc: "-", Grade: "-" }]).map((student) => ({ Name: student.Name, Percentage: student.Perc, Grade: student.Grade })));
    const failureSheet = XLSX.utils.json_to_sheet(analytics.failureData.map((item) => ({ Subject: item.subject, Failures: item.failures })));
    const fullSheet = XLSX.utils.json_to_sheet(activeDataset.records);
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Overview");
    XLSX.utils.book_append_sheet(workbook, topperSheet, "Topper Sheet");
    XLSX.utils.book_append_sheet(workbook, borderlineSheet, "Borderline Sheet");
    XLSX.utils.book_append_sheet(workbook, failureSheet, "Failure Graph Data");
    XLSX.utils.book_append_sheet(workbook, rankingSheet, "Ranking");
    XLSX.utils.book_append_sheet(workbook, fullSheet, "Full Results");
    XLSX.writeFile(workbook, `${activeDataset.examName.replace(/\s+/g, "_")}_snapshot.xlsx`);
  }

  const currentStudent = activeDataset?.records.find((record) => record.Name === selectedStudent) ?? activeDataset?.records[0] ?? null;

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <AuthLogoutButton />
      <div className="orbit left-[-8rem] top-32 h-80 w-80" />
      <div className="orbit reverse right-[-7rem] top-[28rem] h-72 w-72" />
      <div className="mx-auto max-w-[1600px] space-y-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="surface overflow-hidden rounded-[40px] p-6 lg:p-8">
          <div className="grid gap-3 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <Image src="/nodejs.png" alt="DataLens logo" width={900} height={320} className="h-44 w-auto object-contain lg:h-48" priority unoptimized />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Saved datasets", value: String(datasets.length), icon: Database },
                { label: "Active students", value: String(activeDataset?.records.length ?? 0), icon: FileSpreadsheet },
                { label: "Subjects tracked", value: String(activeDataset?.subjects.length ?? 0), icon: BarChart3 },
                { label: "At-risk now", value: String(analytics?.failCount ?? 0), icon: ShieldAlert },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="metric-glow rounded-[28px] border border-white/8 bg-white/[0.04] p-5">
                  <Icon className="h-5 w-5 text-cyan-200" />
                  <div className="mt-4 text-xs uppercase tracking-[0.28em] text-white/45">{label}</div>
                  <div className="panel-title mt-3 text-4xl font-bold text-white">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="surface sticky top-6 h-fit rounded-[34px] p-6 lg:p-7">
            <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Ingestion bay</p><h2 className="panel-title mt-2 text-2xl font-semibold text-white">Workspace</h2></div><div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-white/68">DataLens V1</div></div>
            <div className="space-y-4">
              <input value={examName} onChange={(event) => setExamName(event.target.value)} className="w-full rounded-[22px] border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-cyan-300/40" placeholder="Exam name" />
              <label className="group flex min-h-[240px] cursor-pointer flex-col justify-between rounded-[28px] border border-dashed border-cyan-300/35 bg-[radial-gradient(circle_at_top,rgba(89,208,255,0.16),transparent_45%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 transition hover:border-cyan-200/60 hover:bg-white/8">
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileUpload} />
                <div className="inline-flex w-fit items-center gap-3 rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/70"><Upload className="h-4 w-4 text-cyan-200" /> Drop or choose workbook</div>
                <div><div className="text-2xl font-semibold text-white">Upload results and stage the dataset.</div><div className="mt-3 text-sm leading-7 text-white/60">Parse student sheets, detect subjects, and push the cleaned dataset into the analytics view.</div></div>
                <div className="text-sm text-white/70">{pendingFileName || "No workbook staged yet"}</div>
              </label>
              {pendingDataset ? <div className="rounded-[26px] border border-emerald-300/20 bg-emerald-300/8 p-4 text-emerald-100"><div className="font-medium">Ready to save</div><div className="mt-1 text-sm text-emerald-50/90">{pendingDataset.examName} · {pendingDataset.className} · {pendingDataset.records.length} students · {pendingDataset.subjects.length} subjects</div><button onClick={persistPendingDataset} className="mt-4 w-full rounded-full bg-white px-5 py-2 font-semibold text-slate-950 transition hover:scale-[1.02]">Save dataset locally</button></div> : null}
              {error ? <div className="rounded-[22px] border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
              {success ? <div className="rounded-[22px] border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-50">{success}</div> : null}
            </div>
            <div className="mt-8"><div className="mb-4 flex items-center justify-between"><div className="text-lg font-semibold text-white">Saved datasets</div><div className="text-sm text-white/50">{datasets.length}</div></div><div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">{datasets.length === 0 ? <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5 text-white/58">No saved datasets yet. Upload one and save it.</div> : datasets.map((dataset) => <div key={dataset.id} className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4"><div className="flex items-start justify-between gap-4"><div><div className="text-base font-semibold text-white">{dataset.examName}</div><div className="mt-1 text-sm text-white/58">{dataset.fileName} · {dataset.className} · by {dataset.ownerName}</div><div className="mt-1 text-xs uppercase tracking-[0.22em] text-white/38">{dataset.uploadedAt}</div></div><div className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/65">{dataset.students}</div></div><div className="mt-4 flex gap-3"><button onClick={() => openDataset(dataset.id)} className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-white transition hover:bg-white/10">Open</button><button onClick={() => deleteDataset(dataset.id)} className="inline-flex rounded-full border border-rose-300/20 bg-rose-300/10 px-4 py-2 text-sm text-rose-100 transition hover:bg-rose-300/18"><Trash2 className="mr-2 h-4 w-4" />Delete</button></div></div>)}</div></div>
          </aside>
          <section className="space-y-6">
            <div className="surface rounded-[34px] p-6 lg:p-8">
              <div className="mb-6 flex items-center justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.35em] text-white/50">Analytics stage</p><h2 className="panel-title mt-2 text-3xl font-semibold text-white">{activeDataset?.examName ?? "No active dataset"}</h2><div className="mt-2 text-sm text-white/56">{activeDataset ? `${activeDataset.className} · ${activeDataset.fileName} · created by ${activeDataset.ownerName}` : "Upload or open a dataset to populate the dashboard."}</div></div>{activeDataset ? <div className="flex flex-wrap gap-3"><button onClick={exportMasterSheet} className="inline-flex items-center rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-white transition hover:bg-white/10"><ArrowDownToLine className="mr-2 h-4 w-4" />Master sheet</button><button onClick={exportDatasetSnapshot} className="inline-flex items-center rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-white transition hover:bg-white/10"><Database className="mr-2 h-4 w-4" />Snapshot workbook</button></div> : null}</div>
              {!activeDataset || !analytics ? <div className="rounded-[28px] border border-white/8 bg-black/18 p-12 text-center text-white/58">No active dataset loaded yet.</div> : <><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{[{ label: "Students", value: String(analytics.totalStudents), sub: "Current cohort" }, { label: "Class average", value: formatPercent(analytics.average), sub: "Overall score health" }, { label: "Top performer", value: String(analytics.topper), sub: "Rank #1" }, { label: "Pass rate", value: formatPercent(analytics.passRate), sub: `${analytics.failCount} at risk` }].map((card) => <div key={card.label} className="metric-glow rounded-[24px] border border-white/8 bg-white/[0.04] p-5"><div className="text-xs uppercase tracking-[0.24em] text-white/45">{card.label}</div><div className="mt-3 text-3xl font-semibold text-white">{card.value}</div><div className="mt-2 text-sm text-white/52">{card.sub}</div></div>)}</div><div className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_1fr]"><div className="chart-shell rounded-[30px] p-6"><div className="mb-5 text-2xl font-semibold text-white">Subject averages vs benchmark</div><SubjectPerformanceChart data={analytics.subjectData} /></div><div className="chart-shell rounded-[30px] p-6"><div className="mb-5 text-2xl font-semibold text-white">Grade distribution</div><GradeDistributionChart data={analytics.gradeData} /></div><div className="chart-shell rounded-[30px] p-6"><div className="mb-5 text-2xl font-semibold text-white">Failure hotspots</div><FailureChart data={analytics.failureData} /></div><div className="chart-shell rounded-[30px] p-6"><div className="mb-5 text-2xl font-semibold text-white">Intervention radar</div><RiskChart data={analytics.riskData} /></div></div></>}
            </div>
            {activeDataset && analytics ? <section className="surface rounded-[34px] p-6 lg:p-8"><div className="mb-6 flex items-center gap-3"><Trophy className="h-5 w-5 text-cyan-200" /><h3 className="text-3xl font-semibold text-white">Rankings + reports</h3></div><div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]"><div className="grid gap-4 md:grid-cols-3 xl:grid-cols-1"><div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5"><div className="mb-3 text-sm uppercase tracking-[0.24em] text-white/46">Top 5 students</div><div className="space-y-2">{analytics.toppers.map((student) => <div key={`${student.Name}-${student.Rank}`} className="flex items-center justify-between rounded-[18px] bg-black/20 px-4 py-3 text-sm text-white/80"><span>#{student.Rank} {student.Name}</span><span>{student.Perc}% · {student.Grade}</span></div>)}</div></div><div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5"><div className="mb-3 text-sm uppercase tracking-[0.24em] text-white/46">Borderline students</div><div className="space-y-2 text-sm text-white/78">{analytics.borderline.length ? analytics.borderline.map((student) => <div key={student.Name} className="flex justify-between rounded-[18px] bg-black/20 px-4 py-3"><span>{student.Name}</span><span>{student.Perc}%</span></div>) : <div className="rounded-[18px] bg-black/20 px-4 py-3 text-white/55">None</div>}</div></div><div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5"><div className="mb-3 text-sm uppercase tracking-[0.24em] text-white/46">Failed students</div><div className="space-y-2 text-sm text-white/78">{analytics.failed.length ? analytics.failed.map((student) => <div key={student.Name} className="flex justify-between rounded-[18px] bg-black/20 px-4 py-3"><span>{student.Name}</span><span>{student.Perc}%</span></div>) : <div className="rounded-[18px] bg-black/20 px-4 py-3 text-white/55">None</div>}</div></div></div><div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]"><div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5"><div className="mb-3 text-sm uppercase tracking-[0.24em] text-white/46">Student report</div><select value={selectedStudent} onChange={(event) => setSelectedStudent(event.target.value)} className="w-full rounded-[18px] border border-white/10 bg-black/20 px-4 py-3 text-white outline-none">{activeDataset.records.map((student) => <option key={`${student.Name}-${student.Rank}`} value={student.Name}>{student.Name}</option>)}</select>{currentStudent ? <div className="mt-4 rounded-[22px] border border-cyan-300/18 bg-cyan-300/8 p-5 text-sm text-cyan-50"><div className="text-2xl font-semibold text-white">{currentStudent.Name}</div><div className="mt-2 text-white/78">Roll No {String(currentStudent["Roll No"])} · Rank {currentStudent.Rank} · {currentStudent.Perc}% · {currentStudent.Grade}</div><div className="mt-2 text-white/68">{getPromotionText(String(currentStudent.Class), currentStudent.Grade)}</div><button onClick={() => exportStudentReport(currentStudent)} className="mt-5 inline-flex items-center rounded-full bg-white px-4 py-2 font-semibold text-slate-950 transition hover:scale-[1.02]"><ArrowDownToLine className="mr-2 h-4 w-4" />Download PDF result card</button></div> : null}</div><div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5"><div className="mb-4 text-sm uppercase tracking-[0.24em] text-white/46">Full performance ledger</div><div className="data-table max-h-[540px] overflow-auto rounded-[20px] border border-white/8 bg-black/18"><table className="min-w-full text-left text-sm text-white/78"><thead className="sticky top-0 border-b border-white/8 bg-[#0b1227] text-xs uppercase tracking-[0.22em] text-white/45"><tr><th className="px-4 py-4">Rank</th><th className="px-4 py-4">Student</th><th className="px-4 py-4">Roll</th><th className="px-4 py-4">Total</th><th className="px-4 py-4">%</th><th className="px-4 py-4">Grade</th><th className="px-4 py-4">Status</th></tr></thead><tbody>{activeDataset.records.map((student) => <tr key={`${student.Name}-${student.Rank}`} className="border-b border-white/6 last:border-b-0"><td className="px-4 py-4">{student.Rank}</td><td className="px-4 py-4 font-medium text-white">{student.Name}</td><td className="px-4 py-4 text-white/58">{String(student["Roll No"])}</td><td className="px-4 py-4">{student.Total}</td><td className="px-4 py-4">{student.Perc}%</td><td className="px-4 py-4">{student.Grade}</td><td className="px-4 py-4">{student.Status}</td></tr>)}</tbody></table></div></div></div></div></section> : null}
          </section>
        </div>
        <footer className="surface rounded-[30px] px-6 py-5 lg:px-8"><div className="flex flex-col items-center justify-center gap-2 text-center text-sm text-white/58"><div>© 2026 DataLens. All rights reserved.</div><div>DataLens is a product of codewright.space. Built for academic result analysis, ranking, reporting, and institutional insights.</div></div></footer>
      </div>
    </main>
  );
}
