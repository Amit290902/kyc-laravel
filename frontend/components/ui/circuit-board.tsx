"use client"

import React, { useId } from "react"
import { motion, type Variants } from "motion/react"

const spring = { type: "spring" as const, stiffness: 300, damping: 24 }

const cardStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.15,
    },
  },
}

const cardFadeUp: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: spring,
  },
}

export interface CircuitBoardCardItem {
  id?: string
  name: string
  description: string
  icon?: React.ReactNode
  glowColor?: string
  glowDelay?: number
}

export interface CircuitBoardProps {
  eyebrow?: string
  title?: string
  subtitle?: string
  cards?: CircuitBoardCardItem[]
  chipLabel?: string
  className?: string
}

export function CircuitBoard({
  eyebrow = "WHY CHOOSE US",
  title = "More Than Just Research",
  subtitle = "We combine regulatory rigor with technical precision to deliver unmatched clarity.",
  chipLabel = " ss",
  cards,
  className = "",
}: CircuitBoardProps) {
  const id = useId()

  const defaultCards: CircuitBoardCardItem[] = [
    {
      id: "clarity",
      name: "Absolute Clarity",
      description: "Simplified, actionable entry and exit framework.",
      glowColor: "rgba(0, 180, 216, 0.22)",
      glowDelay: 0,
      icon: <SparkleIcon />,
    },
    {
      id: "consistency",
      name: "Consistency",
      description: "Proven research process refined over a decade.",
      glowColor: "rgba(139, 92, 246, 0.22)",
      glowDelay: 0.8,
      icon: <TargetIcon />,
    },
    {
      id: "alpha",
      name: "High-Alpha Opportunities",
      description: "Direct access to volume and trend breakouts.",
      glowColor: "rgba(6, 182, 212, 0.22)",
      glowDelay: 1.6,
      icon: <BarsIcon />,
    },
    {
      id: "desk",
      name: "Direct Analyst Desk",
      description: "We stand with you throughout every trading session.",
      glowColor: "rgba(16, 185, 129, 0.22)",
      glowDelay: 2.4,
      icon: <ShieldIcon />,
    },
  ]

  const items = cards || defaultCards

  return (
    <div className={`flex flex-col items-center justify-center w-full ${className}`}>
      <style>{`
        @keyframes pulse-glow {
          0%, 65%, 100% { opacity: 0; }
          12%, 28% { opacity: 1; }
        }
      `}</style>

      {/* Optional Eyebrow & Titles if present */}
      {(eyebrow || title || subtitle) && (
        <div className="mb-6 flex flex-col items-center text-center">
          {eyebrow && (
            <div className="mb-3 inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-bold tracking-wider text-sky-400">
              {eyebrow}
            </div>
          )}
          {title && (
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-2.5 max-w-2xl text-sm text-zinc-400 sm:text-base">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="relative w-full max-w-[920px]">
        <svg
          aria-label="Circuit lines connecting to a CPU chip labeled Powered By"
          className="h-auto w-full overflow-visible"
          fill="none"
          height="264"
          role="img"
          viewBox="0 0 891 264"
          width="891"
        >
          <defs>
            {/* Orange Pulse Gradients */}
            <linearGradient
              id={`${id}-orange-pulse-1`}
              x1="0%"
              x2="100%"
              y1="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(255, 135, 0, 0)" />
              <stop offset="50%" stopColor="rgba(255, 135, 0, 1)" />
              <stop offset="100%" stopColor="rgba(255, 135, 0, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2s"
                from="-1 0"
                repeatCount="indefinite"
                to="1 0"
                type="translate"
              />
            </linearGradient>

            <linearGradient
              id={`${id}-orange-pulse-2`}
              x1="0%"
              x2="100%"
              y1="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(255, 135, 0, 0)" />
              <stop offset="50%" stopColor="rgba(255, 135, 0, 1)" />
              <stop offset="100%" stopColor="rgba(255, 135, 0, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2.5s"
                from="-1 0"
                repeatCount="indefinite"
                to="1 0"
                type="translate"
              />
            </linearGradient>

            {/* Blue Pulse Gradients */}
            <linearGradient
              id={`${id}-blue-pulse-1`}
              x1="0%"
              x2="100%"
              y1="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(0, 180, 216, 0)" />
              <stop offset="50%" stopColor="rgba(0, 180, 216, 1)" />
              <stop offset="100%" stopColor="rgba(0, 180, 216, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2s"
                from="-1 0"
                repeatCount="indefinite"
                to="1 0"
                type="translate"
              />
            </linearGradient>

            <linearGradient
              id={`${id}-blue-pulse-2`}
              x1="0%"
              x2="100%"
              y1="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(0, 180, 216, 0)" />
              <stop offset="50%" stopColor="rgba(0, 180, 216, 1)" />
              <stop offset="100%" stopColor="rgba(0, 180, 216, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="1.8s"
                from="-1 0"
                repeatCount="indefinite"
                to="1 0"
                type="translate"
              />
            </linearGradient>

            {/* Pink Pulse Gradient */}
            <linearGradient
              id={`${id}-pink-pulse`}
              x1="0%"
              x2="0%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="rgba(255, 0, 128, 0)" />
              <stop offset="50%" stopColor="rgba(255, 0, 128, 1)" />
              <stop offset="100%" stopColor="rgba(255, 0, 128, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2s"
                from="0 -1"
                repeatCount="indefinite"
                to="0 1"
                type="translate"
              />
            </linearGradient>

            {/* Connector pulse gradients (vertical direction) */}
            <linearGradient
              id={`${id}-blue-conn`}
              x1="0%"
              x2="0%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="rgba(0, 180, 216, 0)" />
              <stop offset="50%" stopColor="rgba(0, 180, 216, 0.8)" />
              <stop offset="100%" stopColor="rgba(0, 180, 216, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2s"
                from="0 -1"
                repeatCount="indefinite"
                to="0 1"
                type="translate"
              />
            </linearGradient>
            <linearGradient
              id={`${id}-orange-conn`}
              x1="0%"
              x2="0%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="rgba(255, 135, 0, 0)" />
              <stop offset="50%" stopColor="rgba(255, 135, 0, 0.8)" />
              <stop offset="100%" stopColor="rgba(255, 135, 0, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2s"
                from="0 -1"
                repeatCount="indefinite"
                to="0 1"
                type="translate"
              />
            </linearGradient>
            <linearGradient
              id={`${id}-mixed-conn`}
              x1="0%"
              x2="0%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="rgba(180, 120, 255, 0)" />
              <stop offset="50%" stopColor="rgba(180, 120, 255, 0.6)" />
              <stop offset="100%" stopColor="rgba(180, 120, 255, 0)" />
              <animateTransform
                attributeName="gradientTransform"
                dur="2.2s"
                from="0 -1"
                repeatCount="indefinite"
                to="0 1"
                type="translate"
              />
            </linearGradient>

            {/* Chip ambient halo */}
            <radialGradient id={`${id}-halo`}>
              <stop offset="0%" stopColor="rgba(0, 242, 254, 0.08)" />
              <stop offset="40%" stopColor="rgba(99, 102, 241, 0.04)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>

          {/* Static background lines */}
          <g
            className="stroke-white/10"
            strokeLinecap="round"
          >
            <path d="M388 96L388 68C388 65.7909 386.209 64 384 64L310 64" />
            <path d="M349 150L73 150C70.7909 150 69 151.791 69 154L69 174" />
            <path d="M574 96L574 4C574 1.79086 575.791 0 578 0L751 0" />
            <path d="M506 96L506 62C506 59.7909 507.791 58 510 58L579 58" />
            <path d="M388 96L388 44C388 41.7909 389.791 40 392 40L509 40C511.209 40 513 38.2091 513 36L513 0" />
            <path d="M547 110L822 110C824.209 110 826 108.209 826 106L826 0" />
            <path d="M349 110L67 110C64.7909 110 63 108.209 63 106L63 0" />
            <path d="M547 150L697 150C699.209 150 701 148.209 701 146L701 0" />
            <path d="M349 150L199 150C196.791 150 195 148.209 195 146L195 0" />
          </g>

          {/* Endpoint dots on visible static path terminals */}
          <g className="fill-white/20">
            <circle cx="310" cy="64" r="2.5" />
            <circle cx="69" cy="174" r="2.5" />
            <circle cx="579" cy="58" r="2.5" />
          </g>

          {/* Orange animated line - right side */}
          <g>
            <path
              className="stroke-white/10"
              d="M547 130L822 130C824.209 130 826 131.791 826 134L826 264"
              strokeLinecap="round"
            />
            <path
              d="M547 130L822 130C824.209 130 826 131.791 826 134L826 264"
              opacity="0.3"
              stroke={`url(#${id}-orange-pulse-1)`}
              strokeWidth="6"
            />
            <path
              d="M547 130L822 130C824.209 130 826 131.791 826 134L826 264"
              stroke={`url(#${id}-orange-pulse-1)`}
              strokeWidth="2"
            />
            <circle fill="#ff8700" r="2.5">
              <animateMotion
                dur="3s"
                path="M547 130L822 130C824.209 130 826 131.791 826 134L826 264"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                dur="3s"
                keyTimes="0;0.1;0.9;1"
                repeatCount="indefinite"
                values="0;0.9;0.9;0"
              />
            </circle>
          </g>

          {/* Blue animated line - left side */}
          <g>
            <path
              className="stroke-white/10"
              d="M349 130L5.00002 130C2.79088 130 1.00001 131.791 1.00001 134L1.00001 264"
              strokeLinecap="round"
            />
            <path
              d="M349 130L5.00002 130C2.79088 130 1.00001 131.791 1.00001 134L1.00001 264"
              opacity="0.3"
              stroke={`url(#${id}-blue-pulse-1)`}
              strokeLinecap="round"
              strokeWidth="6"
            />
            <path
              d="M349 130L5.00002 130C2.79088 130 1.00001 131.791 1.00001 134L1.00001 264"
              stroke={`url(#${id}-blue-pulse-1)`}
              strokeLinecap="round"
              strokeWidth="2"
            />
            <circle fill="#00b4d8" r="2.5">
              <animateMotion
                dur="3.5s"
                path="M349 130L5.00002 130C2.79088 130 1.00001 131.791 1.00001 134L1.00001 264"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                dur="3.5s"
                keyTimes="0;0.1;0.9;1"
                repeatCount="indefinite"
                values="0;0.9;0.9;0"
              />
            </circle>
          </g>

          {/* Orange animated line - center right */}
          <g>
            <path
              className="stroke-white/10"
              d="M547 150L633 150C635.209 150 637 151.791 637 154L637 236C637 238.209 635.209 240 633 240L488 240C485.791 240 484 241.791 484 244L484 264"
              strokeLinecap="round"
            />
            <path
              d="M547 150L633 150C635.209 150 637 151.791 637 154L637 236C637 238.209 635.209 240 633 240L488 240C485.791 240 484 241.791 484 244L484 264"
              opacity="0.3"
              stroke={`url(#${id}-orange-pulse-2)`}
              strokeWidth="6"
            />
            <path
              d="M547 150L633 150C635.209 150 637 151.791 637 154L637 236C637 238.209 635.209 240 633 240L488 240C485.791 240 484 241.791 484 244L484 264"
              stroke={`url(#${id}-orange-pulse-2)`}
              strokeWidth="2"
            />
          </g>

          {/* Blue animated line - center left */}
          <g>
            <path
              className="stroke-white/10"
              d="M349 150L261 150C258.791 150 257 151.791 257 154L257 236C257 238.209 258.791 240 261 240L406 240C408.209 240 410 241.791 410 244L410 264"
              strokeLinecap="round"
            />
            <path
              d="M349 150L261 150C258.791 150 257 151.791 257 154L257 236C257 238.209 258.791 240 261 240L406 240C408.209 240 410 241.791 410 244L410 264"
              opacity="0.3"
              strokeLinecap="round"
              strokeWidth="6"
            />
            <path
              d="M349 150L261 150C258.791 150 257 151.791 257 154L257 236C257 238.209 258.791 240 261 240L406 240C408.209 240 410 241.791 410 244L410 264"
              stroke={`url(#${id}-blue-pulse-2)`}
              strokeLinecap="round"
              strokeWidth="2"
            />
          </g>

          {/* Pink animated vertical line */}
          <g>
            <path
              className="stroke-white/10"
              d="M506 96L506 2C506 0.895431 505.105 0 504 0L484 0"
              strokeLinecap="round"
            />
            <path
              d="M506 96L506 2C506 0.895431 505.105 0 504 0L484 0"
              opacity="0.3"
              stroke={`url(#${id}-pink-pulse)`}
              strokeWidth="6"
            />
            <path
              d="M506 96L506 2C506 0.895431 505.105 0 504 0L484 0"
              stroke={`url(#${id}-pink-pulse)`}
              strokeWidth="2"
            />
          </g>

          {/* Ambient halo behind chip */}
          <ellipse
            cx="448"
            cy="132"
            fill={`url(#${id}-halo)`}
            rx="120"
            ry="60"
          />

          {/* Dynamic connector traces towards the 4 cards */}
          <g>
            <path
              d="M65 264 C65 290 91 320 143 320"
              stroke={`url(#${id}-blue-conn)`}
              strokeLinecap="round"
              strokeWidth="1.5"
            />
            <circle
              className="fill-white/20"
              cx="143"
              cy="320"
              r="2.5"
            />

            <path
              d="M406 264 C406 290 380 320 328 320"
              stroke={`url(#${id}-mixed-conn)`}
              strokeLinecap="round"
              strokeWidth="1.5"
            />
            <circle
              className="fill-white/20"
              cx="328"
              cy="320"
              r="2.5"
            />

            <path
              d="M488 264 C488 290 514 320 566 320"
              stroke={`url(#${id}-mixed-conn)`}
              strokeLinecap="round"
              strokeWidth="1.5"
            />
            <circle
              className="fill-white/20"
              cx="566"
              cy="320"
              r="2.5"
            />

            <path
              d="M826 264 C826 290 800 320 748 320"
              stroke={`url(#${id}-orange-conn)`}
              strokeLinecap="round"
              strokeWidth="1.5"
            />
            <circle
              className="fill-white/20"
              cx="748"
              cy="320"
              r="2.5"
            />
          </g>
        </svg>

        {/* Central CPU Microchip */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute flex select-none items-center justify-center"
          style={{
            left: "50.3%",
            top: "51.3%",
            transform: "translate(-50%, -50%)",
          }}
        >
          <div className="flex flex-col items-center">
            {/* Top connectors */}
            <div className="flex gap-[5px]">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  className="block h-[6px] w-[7px] rounded-[1px] bg-white/10 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.1)]"
                  key={`t-${i}`}
                />
              ))}
            </div>

            <div className="flex items-center">
              {/* Left connectors */}
              <div className="flex flex-col gap-[5px]">
                {Array.from({ length: 2 }).map((_, i) => (
                  <span
                    className="block h-[7px] w-[6px] rounded-[1px] bg-white/10 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.1)]"
                    key={`l-${i}`}
                  />
                ))}
              </div>

              {/* Chip body */}
              <div
                className="relative rounded-lg px-5 py-4 sm:px-6 sm:py-5"
                style={{
                  background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                  border: "1px solid rgba(56, 189, 248, 0.35)",
                  boxShadow:
                    "0 0 25px rgba(56, 189, 248, 0.25), inset 0 1px 1px rgba(255,255,255,0.15)",
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 rounded-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, transparent 60%)",
                  }}
                />
                <span className="relative whitespace-nowrap font-bold text-sm tracking-wide text-sky-400 sm:text-base md:text-lg uppercase">
                  {chipLabel}
                </span>
              </div>

              {/* Right connectors */}
              <div className="flex flex-col gap-[5px]">
                {Array.from({ length: 2 }).map((_, i) => (
                  <span
                    className="block h-[7px] w-[6px] rounded-[1px] bg-white/10 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.1)]"
                    key={`r-${i}`}
                  />
                ))}
              </div>
            </div>

            {/* Bottom connectors */}
            <div className="flex gap-[5px]">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  className="block h-[6px] w-[7px] rounded-[1px] bg-white/10 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.1)]"
                  key={`b-${i}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Cards Grid - Non-clickable as requested */}
      <motion.div
        animate="visible"
        className="-mt-4 relative z-10 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        initial="hidden"
        variants={cardStagger}
      >
        {items.map((card, idx) => (
          <CircuitBoardCard
            key={card.id || card.name || idx}
            name={card.name}
            description={card.description}
            icon={card.icon}
            glowColor={card.glowColor || "rgba(0, 180, 216, 0.18)"}
            glowDelay={card.glowDelay ?? idx * 0.8}
          />
        ))}
      </motion.div>
    </div>
  )
}

function CircuitBoardCard({
  name,
  icon,
  description,
  glowColor,
  glowDelay,
}: {
  name: string
  icon?: React.ReactNode
  description: string
  glowColor: string
  glowDelay: number
}) {
  return (
    <motion.div
      className="group relative flex flex-col overflow-hidden rounded-xl bg-[#0c1322] border border-white/10 p-6 shadow-[0px_0px_0px_1px_rgba(255,255,255,0.06),0px_4px_16px_rgba(0,0,0,0.5)] transition-all duration-300"
      variants={cardFadeUp}
    >
      {/* Glow overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          boxShadow: `0 0 24px 4px ${glowColor}, inset 0 0 16px 1px ${glowColor}`,
          animation: `pulse-glow 4s ease-in-out ${glowDelay}s infinite`,
        }}
      />
      {/* Top accent line */}
      <div
        className="pointer-events-none absolute inset-x-4 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${glowColor}, transparent)`,
          animation: `pulse-glow 4s ease-in-out ${glowDelay}s infinite`,
        }}
      />

      {/* Icon */}
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 border border-white/10">
        {icon}
      </div>

      {/* Title (Non-clickable, no arrow) */}
      <h3 className="mb-2 font-bold text-white text-base tracking-tight sm:text-lg">
        {name}
      </h3>

      {/* Description */}
      <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
        {description}
      </p>
    </motion.div>
  )
}

function SparkleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="rgba(56, 189, 248, 0.2)" />
    </svg>
  )
}

function TargetIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" strokeDasharray="2 2" />
      <circle cx="12" cy="12" r="2" fill="#a78bfa" />
    </svg>
  )
}

function BarsIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="13" width="3.5" height="7" rx="1" fill="rgba(34, 211, 238, 0.25)" />
      <rect x="10.25" y="8" width="3.5" height="12" rx="1" fill="rgba(34, 211, 238, 0.45)" />
      <rect x="16.5" y="4" width="3.5" height="16" rx="1" fill="#22d3ee" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="rgba(52, 211, 153, 0.2)" />
      <path d="M9 12l2 2 4-4" strokeWidth="2.5" />
    </svg>
  )
}

export default CircuitBoard
