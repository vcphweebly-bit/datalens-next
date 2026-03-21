"use client";

import { motion } from "framer-motion";
import { FileUp, Sparkles, CheckCircle2, UserRound } from "lucide-react";
import * as XLSX from "xlsx";
import { useMemo, useState } from "react";
import type { AppUser } from "@/lib/auth-config";

export function UploadWorkspace({ currentUser }: { currentUser?: AppUser }) {
  const [fileName, setFileName] = useState<string>("");
  const [sheetCount, setSheetCount] = useState<number>(0);
  const [rowsDetected, setRowsDetected] = useState<number>(0);

  const stats = useMemo(
    () => [
      { label: "Workbook status", value: fileName ? "Ready for ingestion" : "Awaiting upload" },
      { label: "Sheets scanned", value: sheetCount ? String(sheetCount) : "0" },
      { label: "Rows detected", value: rowsDetected ? String(rowsDetected) : "0" },
    ],
    [fileName, rowsDetected, sheetCount],
  );

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

    setFileName(file.name);
    setSheetCount(workbook.SheetNames.length);
    setRowsDetected(json.length);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="surface relative overflow-hidden rounded-[32px] p-6 lg:p-8"
    >
      <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.38em] text-cyan-200/70">Ingestion bay</p>
          <h3 className="panel-title text-2xl font-semibold text-white">Upload workspace</h3>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white/70">API-ready</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <label className="group relative flex min-h-[260px] cursor-pointer flex-col justify-between rounded-[28px] border border-dashed border-cyan-300/30 bg-[radial-gradient(circle_at_top,rgba(89,208,255,0.16),transparent_45%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 transition duration-300 hover:border-cyan-200/60 hover:bg-white/8">
          <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
          <div className="flex items-center gap-3 text-cyan-100">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-3"><FileUp className="h-6 w-6" /></div>
            <span className="text-sm uppercase tracking-[0.28em] text-white/60">Drop workbook</span>
          </div>

          <div>
            <div className="mb-3 max-w-xl text-3xl font-semibold leading-tight text-white">Drag in an exam sheet and stage it for analytics, ranking, risk scans, and export-ready reporting.</div>
            <div className="max-w-lg text-sm leading-7 text-white/62">This frontend parses workbook metadata immediately in-browser. Replace the client parser with your Next API or backend pipeline when the migration is ready.</div>
          </div>

          <div className="flex items-center justify-between gap-4 text-sm text-white/70">
            <span>{fileName || "No file loaded yet"}</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2"><Sparkles className="h-4 w-4 text-cyan-200" /> Smart preview</span>
          </div>
        </label>

        <div className="space-y-4 rounded-[28px] border border-white/10 bg-black/20 p-5">
          {stats.map((item) => (
            <div key={item.label} className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
              <div className="text-xs uppercase tracking-[0.25em] text-white/45">{item.label}</div>
              <div className="mt-3 text-xl font-semibold text-white">{item.value}</div>
            </div>
          ))}
          <div className="rounded-[24px] border border-cyan-300/20 bg-cyan-300/8 p-4 text-sm text-cyan-50">
            <div className="mb-2 flex items-center gap-2 font-medium"><UserRound className="h-4 w-4" /> Ownership stamp</div>
            New dataset records should persist <span className="font-semibold">ownerId={currentUser?.id ?? "sessionUser.id"}</span> and <span className="font-semibold">createdBy={currentUser?.name ?? "sessionUser.name"}</span> on save.
          </div>
          <div className="rounded-[24px] border border-emerald-300/20 bg-emerald-300/8 p-4 text-sm text-emerald-100">
            <div className="mb-2 flex items-center gap-2 font-medium"><CheckCircle2 className="h-4 w-4" /> Next migration path</div>
            Persist upload state to a Next route handler, then connect to PostgreSQL or the existing Python pipeline behind a thin service layer.
          </div>
        </div>
      </div>
    </motion.section>
  );
}
