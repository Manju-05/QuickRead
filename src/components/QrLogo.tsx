'use client';

import { motion } from 'framer-motion';

interface QrLogoProps {
  size?: number;
  animate?: boolean;
  className?: string;
}

/**
 * Animated QuickRead (QR) vector monogram.
 * Draws cleanly on mount with a subtle emerald speed-pulse dot.
 */
export function QrLogo({
  size = 48,
  animate = true,
  className = '',
}: QrLogoProps) {
  return (
    <motion.div
      initial={animate ? { scale: 0.88, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      style={{ width: size, height: size }}
      className={`relative shrink-0 select-none ${className}`}
    >
      {/* Soft ambient emerald glow behind monogram */}
      {animate && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.35, 0.7, 0.35], scale: [0.92, 1.08, 0.92] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-1 rounded-[28%] bg-emerald-500/30 blur-md"
        />
      )}

      <svg
        viewBox="0 0 512 512"
        fill="none"
        className="relative h-full w-full drop-shadow-md"
        aria-hidden="true"
      >
        <rect
          width="512"
          height="512"
          rx="116"
          fill="#09090B"
          stroke="#27272A"
          strokeWidth="12"
        />

        {/* Subtle inner emerald radial wash */}
        <circle cx="256" cy="240" r="158" fill="#10B981" fillOpacity="0.14" />

        {/* Stylized Q circle */}
        <motion.circle
          cx="182"
          cy="252"
          r="76"
          stroke="#F8FAFC"
          strokeWidth="36"
          strokeLinecap="round"
          initial={animate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Emerald Q diagonal tail */}
        <motion.path
          d="M214 294 L256 340"
          stroke="#34D399"
          strokeWidth="36"
          strokeLinecap="round"
          initial={animate ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 0.32,
            delay: animate ? 0.38 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        />

        {/* Stylized R stem + loop */}
        <motion.path
          d="M298 328 V176 H356 C392 176 414 198 414 228 C414 256 394 276 362 280 H298"
          stroke="#F8FAFC"
          strokeWidth="36"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 0.72,
            delay: animate ? 0.14 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        />

        {/* R diagonal leg */}
        <motion.path
          d="M352 280 L414 334"
          stroke="#F8FAFC"
          strokeWidth="36"
          strokeLinecap="round"
          initial={animate ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 0.32,
            delay: animate ? 0.52 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        />

        {/* Pulsing emerald live dot */}
        <motion.circle
          cx="404"
          cy="128"
          r="20"
          fill="#34D399"
          animate={
            animate
              ? { scale: [1, 1.28, 1], opacity: [0.9, 1, 0.9] }
              : undefined
          }
          style={{ transformOrigin: '404px 128px' }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </motion.div>
  );
}
