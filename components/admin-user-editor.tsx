"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Save, Trash2 } from "lucide-react";
import type { AppUser, UserRole } from "@/lib/auth-config";

const PRIMARY_ADMIN_ID = "usr_admin_001";

export function AdminUserEditor({ user }: { user: AppUser }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [organization, setOrganization] = useState(user.organization);
  const [avatar, setAvatar] = useState(user.avatar);
  const [className, setClassName] = useState(user.className ?? "");
  const [section, setSection] = useState(user.section ?? "");
  const [role, setRole] = useState<UserRole>(user.role);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleSave() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, name, email, organization, avatar, className, section, role }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; user?: { name?: string } } | null;

      if (!response.ok) {
        setError(payload?.error || "Failed to update user.");
        return;
      }

      setSuccess(`Updated ${payload?.user?.name ?? name}.`);
      window.location.reload();
    });
  }

  async function handleDissolve() {
    setError("");
    setSuccess("");

    const confirmed = window.confirm(`Dissolve ${user.name}? This will disable their access.`);
    if (!confirmed) return;

    startTransition(async () => {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, action: "deactivate" }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(payload?.error || "Failed to dissolve user.");
        return;
      }

      setSuccess(`Dissolved ${user.name}.`);
      window.location.reload();
    });
  }

  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="text-xl font-semibold text-white">{user.name}</div>
          <div className="mt-1 text-sm text-white/55">{user.email}</div>
        </div>
        <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/68">{user.role}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm text-white/70">Name</label>
          <input value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Email</label>
          <input value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Organization</label>
          <input value={organization} onChange={(event) => setOrganization(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Role</label>
          <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50">
            <option value="Teacher">Teacher</option>
            <option value="Analyst">Analyst</option>
            <option value="Admin">Admin</option>
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Avatar</label>
          <input value={avatar} onChange={(event) => setAvatar(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Class</label>
          <input value={className} onChange={(event) => setClassName(event.target.value)} placeholder="Optional" className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Section</label>
          <input value={section} onChange={(event) => setSection(event.target.value)} placeholder="Optional" className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-cyan-300/50" />
        </div>
      </div>

      {error ? <div className="mt-4 rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
      {success ? <div className="mt-4 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{success}</div> : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <button onClick={handleSave} disabled={isPending} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
          {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isPending ? "Saving..." : "Save changes"}
        </button>
        {user.id !== PRIMARY_ADMIN_ID ? (
          <button onClick={handleDissolve} disabled={isPending} className="inline-flex items-center gap-2 rounded-full border border-rose-300/30 bg-rose-300/10 px-5 py-3 font-semibold text-rose-100 transition hover:bg-rose-300/20 disabled:cursor-not-allowed disabled:opacity-70">
            <Trash2 className="h-4 w-4" />
            Dissolve user
          </button>
        ) : null}
      </div>
    </div>
  );
}
