import { Suspense } from "react";
import Image from "next/image";
import { Copyright } from "lucide-react";
import { AuthLoginForm } from "@/components/auth-login-form";

export default function LoginPage() {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-[1450px] gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="surface rounded-[36px] p-6 lg:p-10">
          <div className="flex h-full min-h-[720px] flex-col justify-between gap-8 lg:min-h-[780px]">
            <div className="flex flex-1 items-center justify-center">
              <Image
                src="/codewright.png"
                alt="codewright.space"
                width={2200}
                height={2200}
                className="h-64 w-full object-contain sm:h-72 lg:h-[28rem]"
                priority
                unoptimized
              />
            </div>

            <div className="border-t border-white/8 pt-5 text-sm text-white/58">
              <div className="flex items-center gap-2 font-medium text-white/72">
                <Copyright className="h-4 w-4" />
                All rights reserved.
              </div>
              <div className="mt-2">© 2026 codewright.space. All rights reserved.</div>
            </div>
          </div>
        </section>

        <Suspense fallback={<div className="surface rounded-[32px] p-6 lg:p-8 text-white/70">Loading secure access…</div>}>
          <AuthLoginForm />
        </Suspense>
      </div>
    </main>
  );
}
