"use client";

import { useEffect, useState } from "react";
import { Cormorant_Garamond } from "next/font/google";

const verseFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  display: "swap",
});

const verses = [
  {
    text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
    reference: "Matthew 11:28",
  },
  {
    text: "Be still, and know that I am God.",
    reference: "Psalm 46:10",
  },
  {
    text: "Thy word is a lamp unto my feet, and a light unto my path.",
    reference: "Psalm 119:105",
  },
  {
    text: "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.",
    reference: "Isaiah 40:31",
  },
  {
    text: "Be strong and of a good courage, fear not, nor be afraid of them: for the LORD thy God, he it is that doth go with thee; he will not fail thee, nor forsake thee.",
    reference: "Deuteronomy 31:6",
  },
];

export function RetreatVerses() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % verses.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  const verse = verses[index];
  return (
    <figure key={verse.reference} className="verse-enter max-w-xl border-l border-[#b88a44]/40 pl-5">
      <blockquote className={`${verseFont.className} text-lg font-normal italic leading-relaxed tracking-[-0.01em] text-[#241d15] sm:text-2xl`}>
        <span className="mr-2 text-[#b88a44]">“</span>
        {verse.text}
        <span className="ml-1 text-[#b88a44]">”</span>
      </blockquote>
      <figcaption className="mt-4 flex items-center justify-between gap-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#8a6a35]">
        <span>{verse.reference}</span>
        <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
          {verses.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? "w-6 bg-[#b88a44]" : "w-1.5 bg-[#b88a44]/25"}`} />)}
        </span>
      </figcaption>
    </figure>
  );
}
