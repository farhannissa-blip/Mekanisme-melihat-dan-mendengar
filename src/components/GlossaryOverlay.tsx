import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Ear, Eye, Search, X } from 'lucide-react';
import {
  HEARING_STEPS,
  VISION_STEPS,
  type AppMode,
  type MechanismStep,
} from '../data/anatomyContent';

interface GlossaryOverlayProps {
  open: boolean;
  onClose: () => void;
  currentMode: AppMode;
  activeStepIndex: number;
  onJumpToStep: (mode: 'cahaya' | 'bunyi', stepIndex: number) => void;
}

export const GlossaryOverlay: React.FC<GlossaryOverlayProps> = ({
  open,
  onClose,
  currentMode,
  activeStepIndex,
  onJumpToStep,
}) => {
  const [selectedTab, setSelectedTab] = useState<'cahaya' | 'bunyi'>('cahaya');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    if (currentMode === 'telinga' || currentMode === 'bunyi') {
      setSelectedTab('bunyi');
    } else if (currentMode === 'mata' || currentMode === 'cahaya') {
      setSelectedTab('cahaya');
    }
    setSearchQuery('');
  }, [open, currentMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeSteps: MechanismStep[] = selectedTab === 'cahaya' ? VISION_STEPS : HEARING_STEPS;

  const filteredSteps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeSteps;
    return activeSteps.filter((step) => {
      const inStep =
        step.title.toLowerCase().includes(q) ||
        step.scientificTerm.toLowerCase().includes(q) ||
        step.description.toLowerCase().includes(q);
      const inTerms = step.glossaryTerms.some(
        (t) =>
          t.term.toLowerCase().includes(q) ||
          t.medicalName.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q)
      );
      return inStep || inTerms;
    });
  }, [activeSteps, searchQuery]);

  if (!open) return null;

  const isEyeTab = selectedTab === 'cahaya';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-dialog-title"
      onClick={onClose}
    >
      {/* Solid dark anatomical panel (zero backdrop-filter over WebGL for mobile speed) */}
      <div
        className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-xl border border-slate-700/80 bg-[#0f172a] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3.5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-400 shrink-0" />
              <h2
                id="glossary-dialog-title"
                className="text-base sm:text-lg font-bold tracking-tight text-slate-100"
              >
                Glosarium IPA &amp; Istilah Medis
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Penjelasan sederhana dan istilah ilmiah untuk {VISION_STEPS.length} tahap penglihatan &amp;{' '}
              {HEARING_STEPS.length} tahap pendengaran.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup glosarium"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs + Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3 border-b border-slate-800/90 bg-slate-900/55">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 p-1 border border-slate-800 self-start"
            role="tablist"
            aria-label="Kategori Glosarium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isEyeTab}
              onClick={() => setSelectedTab('cahaya')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                isEyeTab
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Penglihatan ({VISION_STEPS.length} Tahap)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!isEyeTab}
              onClick={() => setSelectedTab('bunyi')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                !isEyeTab
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Ear className="h-3.5 w-3.5" />
              <span>Pendengaran ({HEARING_STEPS.length} Tahap)</span>
            </button>
          </div>

          <label className="relative flex-1 sm:max-w-[230px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari istilah anatomi..."
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/90 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </label>
        </div>

        {/* Scrollable Step-by-Step Glossary Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-slate-800/90">
          {filteredSteps.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Tidak ada istilah yang cocok dengan &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredSteps.map((step) => {
              const stepIdx = step.index - 1;
              const isCurrent3DStep =
                currentMode === selectedTab && activeStepIndex === stepIdx;

              return (
                <section
                  key={step.id}
                  className={`py-4 first:pt-1 last:pb-1 ${
                    isCurrent3DStep ? 'bg-slate-800/35 -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                        <span
                          className={`font-mono-tabular mr-1.5 ${
                            isEyeTab ? 'text-sky-400' : 'text-amber-400'
                          }`}
                        >
                          0{step.index}.
                        </span>
                        <span>{step.title}</span>
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <span>{step.scientificTerm}</span>
                        {isCurrent3DStep && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-medium ${
                                isEyeTab ? 'text-sky-300' : 'text-amber-300'
                              }`}
                            >
                              Sedang ditampilkan
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onJumpToStep(selectedTab, stepIdx);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      <span>Lihat di 3D</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300 mb-3">
                    {step.description}
                  </p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 pt-2 border-t border-slate-800/70">
                    {step.glossaryTerms.map((item) => (
                      <div key={item.term} className="min-w-0">
                        <dt className="text-xs font-semibold text-slate-100 leading-snug">
                          <span>{item.term}</span>
                          <span aria-hidden="true" className="mx-1.5 text-slate-600">
                            ·
                          </span>
                          <span
                            className={`font-mono-tabular font-normal text-[11px] ${
                              isEyeTab ? 'text-sky-300/90' : 'text-amber-300/90'
                            }`}
                          >
                            {item.medicalName}
                          </span>
                        </dt>
                        <dd className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {item.summary}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
