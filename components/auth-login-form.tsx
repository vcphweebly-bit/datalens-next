"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";

export function AuthLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const redirectTo = searchParams.get("redirectTo") || "/app";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; user?: { role?: string } } | null;

      if (!response.ok) {
        setError(payload?.error || "Unable to sign in.");
        return;
      }

      const destination = payload?.user?.role === "Admin" && redirectTo === "/app" ? "/admin" : redirectTo;
      router.push(destination);
      router.refresh();
    });
  }

  return (
    <div className="surface rounded-[36px] p-6 lg:p-8">
      <div className="mb-8 flex items-center gap-4">
        <Image src="/nodejs.png" alt="DataLens" width={340} height={120} className="h-16 w-auto object-contain" priority unoptimized />
      </div>

      <div className="mb-6">
        <p className="mb-2 text-xs uppercase tracking-[0.35em] text-cyan-200/70">Protected access</p>
        <h1 className="panel-title text-4xl font-bold text-white">Sign in to your workspace</h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-white/62">
          Authorized users can access uploads, analytics, reports, and admin controls through a role-aware session flow.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="mb-2 block text-sm text-white/70">Email</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none transition focus:border-cyan-300/50"
            placeholder="you@codewright.space"
            autoComplete="username"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Password</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none transition focus:border-cyan-300/50"
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </div>

        {error ? <div className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {isPending ? "Signing in..." : "Enter DataLens"}
        </button>
      </form>

      <div className="mt-6 grid gap-3">
        <div className="rounded-[24px] border border-white/8 bg-white/[0.04] p-4 text-sm text-white/68">
          <div className="mb-2 flex items-center gap-2 font-medium text-white"><ShieldCheck className="h-4 w-4 text-cyan-200" /> Role-aware access</div>
          Admin users are redirected to the control panel. Teachers and analysts go straight to the DataLens workspace.
        </div>
        <div className="rounded-[24px] border border-white/8 bg-white/[0.04] p-4 text-sm text-white/68">
          <div className="mb-2 flex items-center gap-2 font-medium text-white"><LockKeyhole className="h-4 w-4 text-cyan-200" /> Controlled onboarding</div>
          New users are added from the admin side and require a protected secret code before they can be created.
        </div>
      </div>
    </div>
  );
}
