import { BookOpen, Heart, Music2, UsersRound } from "lucide-react";
import Image from "next/image";
import { RetreatVerses } from "@/components/features/retreat-verses";
import { LoginForm } from "@/components/features/login-form";

export const metadata = { title: "Sign in — December 2026 Retreat" };

const bubbles = [
  { size: 14, left: "7%", top: "18%", delay: "0s", duration: "13s" },
  { size: 9, left: "17%", top: "72%", delay: "-3s", duration: "15s" },
  { size: 22, left: "29%", top: "12%", delay: "-6s", duration: "18s" },
  { size: 12, left: "43%", top: "82%", delay: "-9s", duration: "14s" },
  { size: 18, left: "57%", top: "24%", delay: "-4s", duration: "17s" },
  { size: 8, left: "69%", top: "68%", delay: "-8s", duration: "12s" },
  { size: 24, left: "82%", top: "15%", delay: "-2s", duration: "19s" },
  { size: 11, left: "91%", top: "55%", delay: "-11s", duration: "16s" },
];

export default function LoginPage() {
  return (
    <main className="relative h-dvh max-h-dvh w-full overflow-hidden bg-white text-black">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {bubbles.map((bubble, i) => (
          <span
            key={i}
            className="login-bubble"
            style={{
              width: bubble.size,
              height: bubble.size,
              left: bubble.left,
              top: bubble.top,
              animationDelay: bubble.delay,
              animationDuration: bubble.duration,
            }}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,#ffffff_0%,#f8fbff_48%,#eaf3ff_100%)]" />
      <div className="pointer-events-none absolute -left-32 top-[18%] h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_68%)] animate-[softGlow_9s_ease-in-out_infinite]" />
      <div className="pointer-events-none absolute bottom-[-16rem] right-[-10rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(0,0,0,0.045)_0%,transparent_70%)]" />

      <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden px-6 py-8 lg:flex lg:px-16 lg:py-12">
          <header className="flex items-center gap-4">
            <div className="rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.35)]">
              <Image src="/deeper-life-bible-church-logo.jpg" width={56} height={56} alt="Deeper Life Bible Church logo" priority className="rounded-xl" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#1d4ed8]">December 2026 Retreat</p>
              <p className="mt-1 text-sm font-medium text-black/55">Registration &amp; Management Portal</p>
            </div>
          </header>

          <div className="mx-auto w-full max-w-2xl py-12 lg:mx-0 lg:max-w-none">
            <div className="mb-10 inline-flex items-center gap-2 rounded-full border border-[#2563eb]/20 bg-[#eff6ff] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#1d4ed8]">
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

        <section className="relative flex min-w-0 items-center justify-center px-4 py-4 sm:px-10 lg:py-8">
          <div className="relative w-full max-w-[460px] rounded-[1.75rem] border border-[#dbe7f5]/90 bg-[rgba(255,255,255,0.96)] p-4 shadow-[0_34px_100px_-38px_rgba(11,31,58,0.32)] backdrop-blur-xl transition-all duration-500 ease-out hover:shadow-[0_38px_110px_-38px_rgba(11,31,58,0.38)] sm:rounded-[2rem] sm:p-9 lg:p-8 card-reveal">
            <div className="mb-4 text-center lg:mb-5 lg:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1d4ed8]">Welcome back</p>
              <h1 className="mt-2 text-[1.7rem] font-semibold tracking-[-0.035em] text-black sm:text-3xl">Sign in to the portal</h1>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-black/55 lg:mx-0">A secure workspace for registration, verification, catering and welfare teams.</p>
            </div>

            <LoginForm />

            <p className="mt-6 text-center text-[10px] font-semibold uppercase leading-relaxed tracking-[0.17em] text-black/38">
              December 2026 Retreat
              <span className="mt-1 block font-medium normal-case tracking-[0.08em] text-black/40">Registration &amp; Management Portal</span>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
