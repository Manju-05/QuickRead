'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  GraduationCap,
  Landmark,
  MapPin,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  NewsCategory,
  OccupationType,
  RegionType,
  UserPreferences,
} from '@/types/news';
import { QrLogo } from './QrLogo';

const OCCUPATIONS: Array<{
  type: OccupationType;
  desc: string;
  icon: typeof GraduationCap;
  defaults: NewsCategory[];
}> = [
  {
    type: 'Student',
    desc: 'Internships, Hackathons, Govt Exams & Tech',
    icon: GraduationCap,
    defaults: ['Internships', 'Hackathons', 'Govt Jobs', 'New Languages', 'AI Models'],
  },
  {
    type: 'IT Professional',
    desc: 'IT Jobs, AI Models, Agents & Dev Tools',
    icon: Briefcase,
    defaults: ['IT & Jobs', 'AI Models', 'Agents', 'Dev Tools', 'New Languages'],
  },
  {
    type: 'Job Seeker',
    desc: 'Govt Jobs (Police, Court, Group-B) & Hiring',
    icon: Landmark,
    defaults: ['Govt Jobs', 'IT & Jobs', 'Internships', 'Hackathons'],
  },
  {
    type: 'Business / Founder',
    desc: 'AI breakthroughs, Agents & Startup trends',
    icon: Building2,
    defaults: ['AI Models', 'Agents', 'Trending on X/HN', 'IT & Jobs'],
  },
  {
    type: 'Tech Enthusiast',
    desc: 'Latest AI, Languages & Open Source',
    icon: Zap,
    defaults: ['AI Models', 'New Languages', 'Agents', 'Dev Tools', 'Trending on X/HN'],
  },
];

const REGIONS: Array<{ id: RegionType; sub: string }> = [
  { id: 'Andhra Pradesh', sub: 'AP Police, APPSC, Courts & Tech' },
  { id: 'Telangana', sub: 'TS jobs, IT hubs & national alerts' },
  { id: 'Karnataka', sub: 'Bengaluru tech, state & national jobs' },
  { id: 'Tamil Nadu', sub: 'Chennai tech, state & national jobs' },
  { id: 'Maharashtra', sub: 'Mumbai/Pune IT, state & national' },
  { id: 'Delhi NCR', sub: 'NCR tech, SSC & central exams' },
  { id: 'India (All States)', sub: 'All India Govt, IT, SIH & internships' },
  { id: 'Global', sub: 'Worldwide AI, tech & remote roles' },
];

const ALL_CATEGORIES: NewsCategory[] = [
  'Govt Jobs',
  'IT & Jobs',
  'Internships',
  'Hackathons',
  'AI Models',
  'Agents',
  'New Languages',
  'Dev Tools',
  'Trending on X/HN',
];

interface OnboardingModalProps {
  isOpen: boolean;
  initialPreferences?: UserPreferences | null;
  onComplete: (prefs: UserPreferences) => void;
  onSkip: () => void;
}

export function OnboardingModal({
  isOpen,
  initialPreferences,
  onComplete,
  onSkip,
}: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [occupation, setOccupation] = useState<OccupationType>(
    initialPreferences?.occupation ?? 'Student'
  );
  const [region, setRegion] = useState<RegionType>(
    initialPreferences?.region ?? 'Andhra Pradesh'
  );
  const [interests, setInterests] = useState<NewsCategory[]>(
    initialPreferences?.interests?.length
      ? initialPreferences.interests
      : ['Internships', 'Hackathons', 'Govt Jobs', 'AI Models', 'New Languages']
  );

  if (!isOpen) return null;

  const handleSelectOccupation = (next: OccupationType) => {
    setOccupation(next);
    const preset = OCCUPATIONS.find((o) => o.type === next);
    if (preset) setInterests(preset.defaults);
  };

  const toggleInterest = (cat: NewsCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleFinish = () => {
    onComplete({
      occupation,
      region,
      interests: interests.length > 0 ? interests : ALL_CATEGORIES,
      onboardingDone: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md sm:p-4">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Personalize your QuickRead feed"
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="w-full sm:max-w-[430px] max-h-[92dvh] overflow-y-auto rounded-t-[30px] sm:rounded-[30px] bg-white dark:bg-[#111216] border-t sm:border border-slate-200/80 dark:border-white/10 p-6 shadow-2xl text-slate-900 dark:text-zinc-100"
      >
        {/* Animated Brand Mark + Step Progress Indicator */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <QrLogo size={38} animate />
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    dot === step
                      ? 'w-7 bg-emerald-500'
                      : dot < step
                        ? 'w-3 bg-emerald-500/45'
                        : 'w-3 bg-slate-200 dark:bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            Skip
          </button>
        </div>

        {/* Step 1: Occupation */}
        {step === 1 && (
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Step 1 of 3
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight">
              What describes you best?
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Based on your preferences, content will be personalized with the
              most relevant jobs, exams, hackathons, and tech updates for you.
            </p>

            <div className="mt-4 space-y-2">
              {OCCUPATIONS.map(({ type, desc, icon: Icon }) => {
                const active = occupation === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSelectOccupation(type)}
                    className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/10 border-emerald-500/45 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/70 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-emerald-500 text-white'
                          : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{type}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {desc}
                      </div>
                    </div>
                    {active && (
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Step 2 of 3
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-500" />
              Select your location
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Prioritizes state police/court/Group-B alerts, local internships, and hiring.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {REGIONS.map(({ id, sub }) => {
                const active = region === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRegion(id)}
                    className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/12 border-emerald-500/50 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/70 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{id}</div>
                    <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Interests */}
        {step === 3 && (
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Step 3 of 3
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-500" />
              Pick your categories
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Pre-picked for <strong>{occupation}</strong> in <strong>{region}</strong>. Customize anytime in User Settings.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const active = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                        : 'bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-white/10 hover:border-slate-300'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-white/[0.08] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 text-xs font-semibold shadow-sm cursor-pointer transition-colors"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 text-xs font-semibold shadow-sm cursor-pointer transition-colors"
            >
              Start Reading
              <Check className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
