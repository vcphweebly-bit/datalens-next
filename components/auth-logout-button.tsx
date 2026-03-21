"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";

export function AuthLogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        startTransition(async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          router.push("/login");
          router.refresh();
        });
      }}
      className="fixed right-6 top-6 z-[120] inline-flex items-center gap-2 rounded-full border border-red-300/45 bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_0_1px_rgba(248,113,113,0.22),0_18px_36px_rgba(127,29,29,0.45)] transition hover:bg-red-500"
    >
      {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
      {isPending ? "Signing out..." : "Log out"}
    </button>
  );
}
