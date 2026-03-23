"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import type { UserRole } from "@/lib/auth-config";

export function AdminUserCreator() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organization, setOrganization] = useState("codewright.space");
  const [avatar, setAvatar] = useState("");
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("");
  const [role, setRole] = useState<UserRole>("Teacher");
  const [secretCode, setSecretCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    startTransition(async () => {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, organization, avatar, className, section, role, secretCode }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; user?: { name?: string } } | null;

      if (!response.ok) {
        setError(payload?.error || "Failed to create user.");
        return;
      }

      setSuccess(`Created ${payload?.user?.name ?? "user"} successfully.`);
      setName("");
      setEmail("");
      setPassword("");
      setOrganization("codewright.space");
      setAvatar("");
      setClassName("");
      setSection("");
      setRole("Teacher");
      setSecretCode("");
      window.location.reload();
    });
  }

  return (
    <section className="surface h-fit self-start rounded-[34px] p-5 lg:p-6">
      <div className="mb-4">
        <div className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Controlled onboarding</div>
        <h2 className="panel-title mt-2 text-2xl font-semibold text-white">Add a new authorized user</h2>
        <p className="mt-2 text-sm leading-6 text-white/60">Only admins can create users, and creation requires the protected secret code.</p>
      </div>

      <form className="space-y-3" onSubmit={handleSubmit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Full name</label>
            <input value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Email</label>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Password</label>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Role</label>
            <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50">
              <option value="Teacher">Teacher</option>
              <option value="Analyst">Analyst</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Organization</label>
            <input value={organization} onChange={(event) => setOrganization(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Avatar</label>
            <input value={avatar} onChange={(event) => setAvatar(event.target.value)} placeholder="SV" className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Class (optional)</label>
            <input value={className} onChange={(event) => setClassName(event.target.value)} placeholder="Class 10" className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-white/70">Section (optional)</label>
            <input value={section} onChange={(event) => setSection(event.target.value)} placeholder="A" className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-white/70">Secret code</label>
          <input type="password" value={secretCode} onChange={(event) => setSecretCode(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-white outline-none focus:border-cyan-300/50" />
        </div>

        {error ? <div className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-2.5 text-sm text-rose-100">{error}</div> : null}
        {success ? <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-2.5 text-sm text-emerald-100">{success}</div> : null}

        <button type="submit" disabled={isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
          {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {isPending ? "Creating user..." : "Create authorized user"}
        </button>
      </form>
    </section>
  );
}
