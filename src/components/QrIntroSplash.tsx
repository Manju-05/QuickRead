'use client';

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface QrIntroSplashProps {
  onFinish: () => void;
  subtitle?: string;
}

/**
 * Clean, centered QR logo animation (no sliding black screen / no skew wipes).
 * Plays smoothly on launch and sign-in; fades out gently into the feed.
 */
export function QrIntroSplash({
  onFinish,
  subtitle = 'TECH · AI · JOBS · EXAMS',
}: QrIntroSplashProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const durationMs = prefersReduced ? 550 : 1650;
    const timer = window.setTimeout(onFinish, durationMs);
    const onKey = () => onFinish();
    window.addEventListener('keydown', onKey, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onFinish, prefersReduced]);

  return (
    <motion.div
      role="status"
      aria-label="Welcome to QuickRead"
      onClick={onFinish}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.28, ease: 'easeOut' } }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050507] cursor-pointer select-none"
    >
      {/* Center QR Logo only — clean radial emerald glow, zero sliding wipe */}
      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { scale: 0.86, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative h-32 w-32 sm:h-40 sm:w-40"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-full bg-emerald-500/20 blur-2xl"
        />

        <svg viewBox="0 0 512 512" fill="none" className="relative h-full w-full">
          <defs>
            <linearGradient
              id="introTail"
              x1="200"
              y1="280"
              x2="270"
              y2="355"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          <rect
            width="512"
            height="512"
            rx="116"
            fill="#09090B"
            stroke="#27272A"
            strokeWidth="10"
          />

          {/* Q Outer Ring */}
          <motion.circle
            cx="182"
            cy="252"
            r="76"
            stroke="#F8FAFC"
            strokeWidth="36"
            strokeLinecap="round"
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.58, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Q Emerald Tail */}
          <motion.path
            d="M210 290 C226 308, 240 326, 258 342"
            stroke="url(#introTail)"
            strokeWidth="36"
            strokeLinecap="round"
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.34, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* R Stem + Loop */}
          <motion.path
            d="M298 328 V176 H356 C392 176 414 198 414 228 C414 256 394 276 362 280 H298"
            stroke="#F8FAFC"
            strokeWidth="36"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* R Diagonal Leg */}
          <motion.path
            d="M352 280 L414 334"
            stroke="#F8FAFC"
            strokeWidth="36"
            strokeLinecap="round"
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Emerald Pulse Dot */}
          <motion.circle
            cx="404"
            cy="128"
            r="20"
            fill="#34D399"
            initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
            animate={
              prefersReduced
                ? { scale: 1, opacity: 1 }
                : { scale: [0, 1.32, 1], opacity: [0, 1, 1] }
            }
            transition={{ duration: 0.38, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: '404px 128px' }}
          />
        </svg>
      </motion.div>

      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.4,
          delay: prefersReduced ? 0 : 0.7,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mt-5 text-center"
      >
        <div className="text-2xl font-bold tracking-[-0.03em] text-white">
          Quick<span className="text-emerald-400">Read</span>
        </div>
        <div className="mt-1 font-mono text-[10px] tracking-[0.26em] text-zinc-400 uppercase">
          {subtitle}
        </div>
      </motion.div>
    </motion.div>
  );
}
