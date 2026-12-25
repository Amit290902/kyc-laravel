"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import ReactLenis from "lenis/react";
import React, { useRef } from "react";

export interface TestimonialCardItem {
  quote: string;
  name: string;
  role: string;
  avatarInitial?: string;
  accentColor?: string;
}

export const defaultTestimonials: TestimonialCardItem[] = [
  {
    quote:
      "“Worth Market Research has completely transformed my trading consistency. Their option strike selection and stop-loss levels are remarkably precise.”",
    name: "Rohit S.",
    role: "Full-Time Index Trader, Mumbai",
    avatarInitial: "R",
    accentColor: "#4F46E5",
  },
  {
    quote:
      "“Professional team with high ethical standards. The follow-up alerts and risk-first guidance keep me disciplined during volatile expiries.”",
    name: "Priya M.",
    role: "Equity Investor, Bangalore",
    avatarInitial: "P",
    accentColor: "#6366F1",
  },
  {
    quote:
      "“The dedicated analyst support and prompt KYC onboarding made the whole experience seamless. Best research partner I've traded with.”",
    name: "Amit K.",
    role: "HNI Derivatives Trader, Delhi",
    avatarInitial: "A",
    accentColor: "#818CF8",
  },
];

interface StickyCard001Props {
  i: number;
  item: TestimonialCardItem;
  progress: any;
  range: [number, number];
  targetScale: number;
}

const StickyCard_001 = ({
  i,
  item,
  progress,
  range,
  targetScale,
}: StickyCard001Props) => {
  const container = useRef<HTMLDivElement>(null);

  const scale = useTransform(progress, range, [1, targetScale]);

  return (
    <div
      ref={container}
      className="sticky top-0 flex w-full items-center justify-center py-6"
    >
      <motion.div
        style={{
          scale,
          top: `calc(-5vh + ${i * 24 + 180}px)`,
        }}
        className="relative origin-top w-full max-w-[820px] rounded-3xl border border-white/10 bg-[#111827] p-8 md:p-10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-shadow hover:border-indigo-500/30"
      >
        {/* Ambient Top Glow */}
        <div
          className="pointer-events-none absolute -top-10 left-1/2 h-32 w-72 -translate-x-1/2 rounded-full blur-3xl opacity-20"
          style={{ background: item.accentColor || "#4F46E5" }}
        />

        {/* Card Content (Twist from image to rich Testimonial Card) */}
        <div className="relative z-10 flex flex-col justify-between gap-8">
          {/* Quote Text */}
          <p className="text-lg md:text-xl font-normal leading-relaxed text-slate-200 italic font-['Plus_Jakarta_Sans',sans-serif]">
            {item.quote}
          </p>

          {/* Author Row */}
          <div className="flex items-center justify-between border-t border-white/5 pt-6">
            <div className="flex items-center gap-4">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full text-base font-bold text-white shadow-inner"
                style={{
                  background:
                    item.accentColor || "linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)",
                }}
              >
                {item.avatarInitial || item.name.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold text-white tracking-tight">
                  {item.name}
                </span>
                <span className="text-xs md:text-sm text-slate-400">
                  {item.role}
                </span>
              </div>
            </div>

            {/* SEBI Compliance Verified Pill */}
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Verified Client
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface Skiper16Props {
  items?: TestimonialCardItem[];
}

const Skiper16 = ({ items = defaultTestimonials }: Skiper16Props) => {
  const container = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: container,
    offset: ["start start", "end end"],
  });

  return (
    <ReactLenis root>
      <main
        ref={container}
        className="relative flex w-full flex-col items-center justify-center pb-[80vh] pt-[20vh]"
      >
        <div className="mb-12 flex flex-col items-center gap-3 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Client Testimonials
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            Trusted by Active Traders Across India
          </h2>
          <p className="max-w-xl text-sm md:text-base text-slate-400">
            Scroll down to explore real experiences from traders and investors who rely on our research discipline daily.
          </p>
        </div>

        {items.map((item, i) => {
          const targetScale = Math.max(
            0.8,
            1 - (items.length - i - 1) * 0.08,
          );
          return (
            <StickyCard_001
              key={`testimonial_${i}`}
              i={i}
              item={item}
              progress={scrollYProgress}
              range={[i * (0.8 / items.length), 1]}
              targetScale={targetScale}
            />
          );
        })}
      </main>
    </ReactLenis>
  );
};

export { Skiper16, StickyCard_001 };

/**
 * Skiper 16 StickyCard_001 — Adapted for Testimonial Cards
 * Stacked cards with scroll-triggered reveal animations and depth effects.
 *
 * Author: @gurvinder-singh02 (Skiper UI)
 * Adapted for: Worth Market Research Testimonials Section
 */
