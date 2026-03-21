"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Database, FolderSearch, Trash2, EyeOff, Users } from "lucide-react";
import {
  FailureChart,
  GradeDistributionChart,
  RiskChart,
  SubjectPerformanceChart,
} from "@/components/charts";
import {
  failureBySubject,
  gradeCounts,
  riskBands,
  subjectPerformance,
  type StoredDataset,
} from "@/lib/datalens";
import type { AppUser } from "@/lib/auth-config";

type ActivityEntry = {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerRole: string;
  ownerAvatar: string;
  uploads: number;
  totalStudents: number;
  latestUpload: string;
};

export function AdminDatasetInsight({
  datasets,
  hiddenDatasets = [],
  activity = [],
  users = [],
  activeUserCount = 0,
  hiddenDatasetCount = 0,
}: {
  datasets: StoredDataset[];
  hiddenDatasets?: StoredDataset[];
  activity?: ActivityEntry[];
  users?: AppUser[];
  activeUserCount?: number;
  hiddenDatasetCount?: number;
}) {
  const [selectedId, setSelectedId] = useState(datasets[0]?.id ?? "");
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [liveDatasets, setLiveDatasets] = useState(datasets);
  const [liveHiddenDatasets, setLiveHiddenDatasets] = useState(hiddenDatasets);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => setLiveDatasets(datasets), [datasets]);
  useEffect(() => setLiveHiddenDatasets(hiddenDatasets), [hiddenDatasets]);

  const filteredDatasets = useMemo(() => {
    if (selectedUserId === "all") return liveDatasets;
    return liveDatasets.filter((dataset) => dataset.ownerId === selectedUserId);
  }, [liveDatasets, selectedUserId]);

  const filteredActivity = useMemo(() => {
    if (selectedUserId === "all") return activity;
    return activity.filter((item) => item.ownerId === selectedUserId);
  }, [activity, selectedUserId]);

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [users, selectedUserId],
  );

  useEffect(() => {
    if (!filteredDatasets.length) {
      setSelectedId("");
      return;
    }
    if (!filteredDatasets.some((dataset) => dataset.id === selectedId)) {
      setSelectedId(filteredDatasets[0].id);
    }
  }, [filteredDatasets, selectedId]);

  const selected = useMemo(
    () => filteredDatasets.find((dataset) => dataset.id === selectedId) ?? filteredDatasets[0] ?? null,
    [filteredDatasets, selectedId],
  );

  const analytics = useMemo(() => {
    if (!selected) return null;
    const records = selected.records;
    const subjects = selected.subjects;
    const totalStudents = records.length;
    const average = totalStudents ? records.reduce((sum, record) => sum + record.Perc, 0) / totalStudents : 0;
    const passRate = totalStudents ? (records.filter((record) => record.Status === "Pass").length / totalStudents) * 100 : 0;
    const topStudent = [...records].sort((a, b) => b.Perc - a.Perc)[0] ?? null;
    const borderline = records.filter((record) => record.Perc >= 33 && record.Perc < 45).length;
    const failures = records.filter((record) => record.Status === "Fail").length;

    return {
      totalStudents,
      average: average.toFixed(1),
      passRate: passRate.toFixed(1),
      topStudent,
      borderline,
      failures,
      subjectData: subjectPerformance(records, subjects),
      gradeData: gradeCounts(records),
      failureData: failureBySubject(records, subjects),
      riskData: riskBands(records),
    };
  }, [selected]);

  async function handleDelete(datasetId: string, hidden = false) {
    setDeletingId(datasetId);
    setMessage("");

    const response = await fetch(`/api/datasets?id=${encodeURIComponent(datasetId)}`, { method: "DELETE" });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;

    if (!response.ok) {
      setMessage(payload?.error || "Failed to delete dataset.");
      setDeletingId("");
      return;
    }

    if (hidden) {
      setLiveHiddenDatasets((current) => current.filter((dataset) => dataset.id !== datasetId));
      setMessage("Hidden dataset deleted.");
    } else {
      setLiveDatasets((current) => current.filter((dataset) => dataset.id !== datasetId));
      setMessage("Dataset deleted.");
    }

    setDeletingId("");
  }

  if (!activeUserCount && !liveHiddenDatasets.length) {
    return (
      <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-8 text-center text-white/60">
        <div className="mx-auto mb-4 inline-flex rounded-2xl border border-white/10 bg-black/20 p-3">
          <FolderSearch className="h-6 w-6 text-cyan-200" />
        </div>
        <div className="text-xl font-semibold text-white">No active users to analyze</div>
        <div className="mx-auto mt-2 max-w-2xl text-sm leading-7 text-white/56">
          The insights area stays empty until at least one active user exists.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message ? <div className="rounded-[22px] border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-50">{message}</div> : null}

      <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
        <div className="mb-4 flex items-center gap-2 text-white">
          <Users className="h-4 w-4 text-cyan-200" />
          <div className="text-lg font-semibold">User selector</div>
        </div>
        <select
          value={selectedUserId}
          onChange={(event) => setSelectedUserId(event.target.value)}
          className="w-full rounded-[18px] border border-white/10 bg-black/20 px-4 py-3 text-white outline-none"
        >
          <option value="all">All active users</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} · {user.role}
            </option>
          ))}
        </select>

        {selectedUser ? (
          <div className="mt-4 rounded-[20px] border border-white/8 bg-black/20 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-lg font-semibold text-white">{selectedUser.name}</div>
                <div className="mt-1 text-sm text-white/58">{selectedUser.role} · {selectedUser.email}</div>
                <div className="mt-1 text-sm text-white/58">{selectedUser.organization}</div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm font-semibold text-cyan-100">
                {selectedUser.avatar}
              </div>
            </div>
            {(selectedUser.className || selectedUser.section) ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[16px] border border-white/8 bg-white/[0.03] px-3 py-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-white/40">Class</div>
                  <div className="mt-2 text-sm font-medium text-white">{selectedUser.className || "—"}</div>
                </div>
                <div className="rounded-[16px] border border-white/8 bg-white/[0.03] px-3 py-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-white/40">Section</div>
                  <div className="mt-2 text-sm font-medium text-white">{selectedUser.section || "—"}</div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 rounded-[20px] border border-white/8 bg-black/20 p-4 text-sm text-white/56">
            Showing the full active user pool.
          </div>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
            <div className="mb-4 flex items-center gap-2 text-white">
              <Database className="h-4 w-4 text-cyan-200" />
              <div className="text-lg font-semibold">Dataset selector</div>
            </div>

            {filteredDatasets.length ? (
              <div className="max-h-[760px] space-y-3 overflow-y-auto pr-1">
                {filteredDatasets.map((dataset) => (
                  <div
                    key={dataset.id}
                    className={`rounded-[20px] border px-4 py-4 transition ${selected?.id === dataset.id ? "border-cyan-300/45 bg-cyan-300/10" : "border-white/8 bg-black/20 hover:bg-white/[0.05]"}`}
                  >
                    <button type="button" onClick={() => setSelectedId(dataset.id)} className="w-full text-left">
                      <div className="text-base font-semibold text-white">{dataset.examName}</div>
                      <div className="mt-1 text-sm text-white/58">{dataset.className} · {dataset.students} students</div>
                      <div className="mt-1 text-sm text-white/58">by {dataset.ownerName}</div>
                      <div className="mt-2 text-xs uppercase tracking-[0.22em] text-white/35">{dataset.uploadedAt}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(dataset.id)}
                      disabled={deletingId === dataset.id}
                      className="mt-4 inline-flex items-center rounded-full border border-rose-300/20 bg-rose-300/10 px-4 py-2 text-sm text-rose-100 transition hover:bg-rose-300/18 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {deletingId === dataset.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[20px] border border-white/8 bg-black/20 px-4 py-5 text-sm text-white/56">
                {selectedUser ? `No active datasets found for ${selectedUser.name}.` : "No active-user datasets available right now."}
              </div>
            )}
          </div>

          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
            <div className="mb-4 flex items-center gap-2 text-white">
              <Database className="h-4 w-4 text-cyan-200" />
              <div className="text-lg font-semibold">Uploads by user</div>
            </div>
            <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {filteredActivity.length ? filteredActivity.map((item) => (
                <div key={item.ownerId} className="rounded-[20px] border border-white/8 bg-black/20 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-base font-semibold text-white">{item.ownerName}</div>
                      <div className="mt-1 text-sm text-white/58">{item.ownerRole} · {item.ownerEmail}</div>
                    </div>
                    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.22em] text-white/60">{item.uploads} uploads</div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[16px] border border-white/8 bg-white/[0.03] px-3 py-3">
                      <div className="text-xs uppercase tracking-[0.2em] text-white/40">Students covered</div>
                      <div className="mt-2 text-xl font-semibold text-white">{item.totalStudents}</div>
                    </div>
                    <div className="rounded-[16px] border border-white/8 bg-white/[0.03] px-3 py-3">
                      <div className="text-xs uppercase tracking-[0.2em] text-white/40">Latest upload</div>
                      <div className="mt-2 text-sm font-medium text-white/80">{item.latestUpload}</div>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="rounded-[20px] border border-white/8 bg-black/20 px-4 py-5 text-sm text-white/56">
                  No per-user uploads to show for this selection yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {selected && analytics ? (
            <>
              <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                <div className="mb-4 flex items-center gap-2 text-white">
                  <Activity className="h-4 w-4 text-cyan-200" />
                  <div className="text-lg font-semibold">Selected dataset insight</div>
                </div>
                <div className="text-2xl font-semibold text-white">{selected.examName}</div>
                <div className="mt-2 text-sm text-white/60">{selected.className} · uploaded by {selected.ownerName} · {selected.uploadedAt}</div>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "Students", value: String(analytics.totalStudents) },
                    { label: "Average", value: `${analytics.average}%` },
                    { label: "Pass rate", value: `${analytics.passRate}%` },
                    { label: "Topper", value: analytics.topStudent ? analytics.topStudent.Name : "—" },
                  ].map((card) => (
                    <div key={card.label} className="rounded-[20px] border border-white/8 bg-black/20 p-4">
                      <div className="text-xs uppercase tracking-[0.22em] text-white/40">{card.label}</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{card.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <div className="chart-shell rounded-[28px] p-5"><div className="mb-4 text-xl font-semibold text-white">Subject averages vs benchmark</div><SubjectPerformanceChart data={analytics.subjectData} /></div>
                <div className="chart-shell rounded-[28px] p-5"><div className="mb-4 text-xl font-semibold text-white">Grade distribution</div><GradeDistributionChart data={analytics.gradeData} /></div>
                <div className="chart-shell rounded-[28px] p-5"><div className="mb-4 text-xl font-semibold text-white">Failure hotspots</div><FailureChart data={analytics.failureData} /></div>
                <div className="chart-shell rounded-[28px] p-5"><div className="mb-4 text-xl font-semibold text-white">Risk spread</div><RiskChart data={analytics.riskData} /></div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {[
                  { title: "Top performer", value: analytics.topStudent ? `${analytics.topStudent.Name} · ${analytics.topStudent.Perc}%` : "—" },
                  { title: "Borderline students", value: String(analytics.borderline) },
                  { title: "Failing students", value: String(analytics.failures) },
                ].map((item) => (
                  <div key={item.title} className="rounded-[22px] border border-white/8 bg-[linear-gradient(135deg,rgba(89,208,255,0.12),rgba(255,255,255,0.03))] p-5">
                    <div className="text-sm uppercase tracking-[0.2em] text-white/42">{item.title}</div>
                    <div className="mt-3 text-2xl font-semibold text-white">{item.value}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-8 text-center text-white/60">
              <div className="text-xl font-semibold text-white">No visible datasets selected</div>
              <div className="mx-auto mt-2 max-w-2xl text-sm leading-7 text-white/56">
                Use the dataset selector on the left to inspect active-user uploads.
              </div>
            </div>
          )}

          <div className="rounded-[24px] border border-amber-300/18 bg-amber-300/8 p-5">
            <div className="mb-4 flex items-center gap-2 text-amber-100">
              <EyeOff className="h-4 w-4" />
              <div className="text-lg font-semibold">Hidden datasets</div>
            </div>
            <div className="text-sm text-amber-50/85">
              Admin can review and permanently delete datasets that belong to removed or inactive users.
            </div>
            <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
              {liveHiddenDatasets.length ? liveHiddenDatasets.map((dataset) => (
                <div key={dataset.id} className="rounded-[20px] border border-amber-300/18 bg-black/20 p-4">
                  <div className="text-base font-semibold text-white">{dataset.examName}</div>
                  <div className="mt-1 text-sm text-white/62">{dataset.className} · {dataset.students} students</div>
                  <div className="mt-1 text-sm text-white/62">Former owner: {dataset.ownerName}</div>
                  <div className="mt-2 text-xs uppercase tracking-[0.22em] text-white/40">{dataset.uploadedAt}</div>
                  <button
                    type="button"
                    onClick={() => handleDelete(dataset.id, true)}
                    disabled={deletingId === dataset.id}
                    className="mt-4 inline-flex items-center rounded-full border border-rose-300/20 bg-rose-300/10 px-4 py-2 text-sm text-rose-100 transition hover:bg-rose-300/18 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {deletingId === dataset.id ? "Deleting..." : "Delete hidden dataset"}
                  </button>
                </div>
              )) : (
                <div className="rounded-[20px] border border-amber-300/18 bg-black/20 px-4 py-5 text-sm text-white/60">
                  No hidden datasets right now.
                </div>
              )}
            </div>
            {hiddenDatasetCount > 0 && !liveHiddenDatasets.length ? (
              <div className="mt-4 text-sm text-amber-50/85">Previously hidden datasets were removed from this view.</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
