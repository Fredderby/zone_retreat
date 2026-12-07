import { BookOpen, Heart, Music2, UsersRound } from "lucide-react";
import Image from "next/image";
import { RetreatVerses } from "@/components/features/retreat-verses";
import { LoginForm } from "@/components/features/login-form";

export const metadata = { title: "Sign in — December 2026 Retreat" };

export default function LoginPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-white text-black">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,#ffffff_0%,#fffdf8_48%,#f4ead8_100%)]" />
      <div className="pointer-events-none absolute -left-32 top-[18%] h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(184,138,68,0.12)_0%,transparent_68%)] animate-[softGlow_9s_ease-in-out_infinite]" />
      <div className="pointer-events-none absolute bottom-[-16rem] right-[-10rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(0,0,0,0.045)_0%,transparent_70%)]" />

      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 lg:py-12">
          <header className="flex items-center gap-4">
            <div className="rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.35)]">
              <Image src="/logo.jpg" width={56} height={56} alt="December 2026 Retreat logo" priority className="rounded-xl" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8a6a35]">December 2026 Retreat</p>
              <p className="mt-1 text-sm font-medium text-black/55">Registration &amp; Management Portal</p>
            </div>
          </header>

          <div className="mx-auto w-full max-w-2xl py-12 lg:mx-0 lg:max-w-none">
            <div className="mb-10 inline-flex items-center gap-2 rounded-full border border-[#b88a44]/25 bg-[#b88a44]/8 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#8a6a35]">
              <BookOpen className="h-3.5 w-3.5" /> Scripture for rest, renewal and purpose
            </div>
            <RetreatVerses />
          </div>

          <div className="mb-4 hidden items-center justify-between text-xs font-medium uppercase tracking-[0.18em] text-black/40 lg:flex">
            <span>Prayer · Community · Renewal</span>
            <div className="flex items-center gap-4">
              <Heart className="h-4 w-4" /> <UsersRound className="h-4 w-4" /> <Music2 className="h-4 w-4" />
            </div>
          </div>
        </section>

        <section className="relative flex items-center justify-center px-4 py-8 sm:px-10 sm:py-12 lg:border-l lg:border-black/5">
          <div className="absolute inset-y-0 left-0 hidden w-px bg-[linear-gradient(to_bottom,transparent,rgba(184,138,68,0.3),transparent)] lg:block" />
          <div className="relative w-full max-w-[450px] rounded-[1.75rem] border border-black/8 bg-white/95 p-6 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-all duration-500 ease-out hover:shadow-[0_34px_100px_-30px_rgba(0,0,0,0.34)] sm:p-9 card-reveal">
            <div className="mb-8 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8a6a35]">Welcome back</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-black">Sign in to the portal</h1>
              <p className="mt-2 text-sm leading-relaxed text-black/55">A secure workspace for registration, verification, catering and welfare teams.</p>
            </div>

            <LoginForm />

            <p className="mt-7 border-t border-black/5 pt-5 text-center text-xs leading-relaxed text-black/45">
              DECEMBER 2026 RETREAT<br />
              <span className="mt-1 inline-block">Registration &amp; Management Portal</span>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
