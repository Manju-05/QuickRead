'use client';

import { useState } from 'react';
import type { User } from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  Briefcase,
  ChevronRight,
  Flame,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  formatAuthError,
  signInWithEmail,
  signInWithGooglePopup,
  signOutFirebase,
  signUpWithEmail,
} from '@/lib/firebase/auth';
import { TextSize, UserPreferences } from '@/types/news';
import { QrLogo } from './QrLogo';

interface UserSettingsModalProps {
  isOpen: boolean;
  firebaseReady: boolean;
  user: User | null;
  theme: 'dark' | 'light';
  textSize: TextSize;
  preferences: UserPreferences | null;
  readCount: number;
  dailyCap: number;
  streakCount: number;
  onClose: () => void;
  onAuthSuccess?: () => void;
  onReplayIntro?: () => void;
  onSetTheme: (theme: 'dark' | 'light') => void;
  onSetTextSize: (size: TextSize) => void;
  onEditProfile: () => void;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function UserSettingsModal({
  isOpen,
  firebaseReady,
  user,
  theme,
  textSize,
  preferences,
  readCount,
  dailyCap,
  streakCount,
  onClose,
  onAuthSuccess,
  onReplayIntro,
  onSetTheme,
  onSetTextSize,
  onEditProfile,
}: UserSettingsModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isFullUser = Boolean(user && !user.isAnonymous);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGooglePopup();
      onClose();
      onAuthSuccess?.();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, displayName);
      }
      setPassword('');
      onClose();
      onAuthSuccess?.();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await signOutFirebase();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="User settings"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full sm:max-w-[400px] max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#111216] border-t sm:border border-slate-200/80 dark:border-white/10 p-6 shadow-2xl text-slate-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Handle on Mobile */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/15 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReplayIntro}
              aria-label="Replay QuickRead intro animation"
              title="Replay intro animation"
              className="rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50 cursor-pointer"
            >
              <QrLogo size={46} animate />
            </button>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                {isFullUser ? 'Your QuickRead Account' : 'Sign in to QuickRead'}
              </h2>
              <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-snug">
                {isFullUser
                  ? 'Bookmarks, streak & beats synced'
                  : 'Sync saved stories, streaks & beats'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user settings"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Personalization Note */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-emerald-500/[0.08] dark:bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-emerald-900 dark:text-emerald-200">
          <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            Based on your role, location, and selected categories,{' '}
            <strong>QuickRead</strong> personalizes AI news, IT jobs,
            hackathons, internships, and govt exam updates just for you.
            {!isFullUser && ' Sign in below to sync your preferences everywhere.'}
          </span>
        </div>

        {/* Reading Snapshot */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3.5 py-3">
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-zinc-50">
              {readCount}/{dailyCap}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              Read today
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3.5 py-3">
            <div className="flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              <Flame className="h-4 w-4 fill-amber-500/25" />
              {streakCount}d
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              Daily streak
            </div>
          </div>
        </div>

        {/* Personalization Card (Occupation & Location) */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onEditProfile();
          }}
          className="mt-4 w-full flex items-center justify-between gap-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 px-3.5 py-3 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span>{preferences?.occupation || 'Set your role & location'}</span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-0.5 flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {preferences?.region || 'Tap to personalize jobs, govt exams & tech'}
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
        </button>

        {/* Appearance & Text Size */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
              Appearance
            </span>
            <div className="grid grid-cols-2 rounded-2xl bg-slate-100 dark:bg-white/[0.06] p-1">
              <button
                type="button"
                onClick={() => onSetTheme('light')}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => onSetTheme('dark')}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-zinc-900 text-zinc-50 shadow-sm border border-white/10'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
              Text Size
            </span>
            <div className="grid grid-cols-3 rounded-2xl bg-slate-100 dark:bg-white/[0.06] p-1">
              {(
                [
                  { id: 'sm', label: 'A-' },
                  { id: 'md', label: 'A' },
                  { id: 'lg', label: 'A+' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSetTextSize(id)}
                  className={`rounded-xl py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    textSize === id
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="my-5 h-px bg-slate-200/80 dark:bg-white/10" />

        {/* Account Section */}
        {isFullUser && user ? (
          <div className="space-y-3.5">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600/15 text-blue-700 dark:text-sky-300 font-bold text-sm border border-blue-500/25">
                {(user.displayName || user.email || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">
                  {user.displayName || 'QuickRead Reader'}
                </div>
                <div className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                  {user.email}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3 w-3" />
                  Synced
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.07] dark:hover:bg-white/[0.12] py-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign Out
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Account
              </span>
              {firebaseReady && user?.isAnonymous && (
                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  Guest sync active
                </span>
              )}
            </div>

            {/* Sign In / Create Account switch */}
            <div className="grid grid-cols-2 rounded-full bg-slate-100 dark:bg-white/[0.06] p-1 mb-3.5">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`rounded-full py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`rounded-full py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                Create Account
              </button>
            </div>

            <button
              type="button"
              disabled={!firebaseReady || busy}
              onClick={handleGoogle}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-white hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-slate-300 dark:border-white/15 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-colors cursor-pointer disabled:opacity-45"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="my-3.5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                or email
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-2.5">
              {mode === 'signup' && (
                <div className="relative">
                  <UserIcon className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display name"
                    disabled={!firebaseReady || busy}
                    className="w-full rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  disabled={!firebaseReady || busy}
                  className="w-full rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
                />
              </div>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                disabled={!firebaseReady || busy}
                className="w-full rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
              />

              {error && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!firebaseReady || busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        )}

        {/* Quiet desktop shortcut footnote */}
        <p className="hidden sm:block mt-5 pt-3 border-t border-slate-200/70 dark:border-white/[0.07] text-center font-mono text-[10px] text-slate-400 dark:text-zinc-500">
          Shortcuts: J/K or ↑/↓ flip · S save · O source · / search
        </p>
      </motion.div>
    </div>
  );
}
