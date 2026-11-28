import React, { useEffect, useMemo, useState } from 'react';
import {
  BookText,
  ChevronRight,
  Cpu,
  Ear,
  Eye,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COMPARISON_ROWS,
  TECHNICAL_MECHANISM_REFERENCES,
  type AppMode,
  type OrganDetail,
  type TechnicalMechanismRef,
} from '../data/anatomyContent';
import { triggerHaptic } from '../utils/haptics';

interface OrganInfoPanelProps {
  mode: AppMode;
  selectedOrgan: OrganDetail | null;
  onCloseOrgan: () => void;
  panelOpen: boolean;
  onTogglePanel: () => void;
  onOpenTechDrawer?: () => void;
}

type PanelTab = 'overview' | 'technical';
type TechFilter = 'semua' | 'mata' | 'telinga';

const TechnicalMechanismCard: React.FC<{
  item: TechnicalMechanismRef;
  highlighted?: boolean;
}> = ({ item, highlighted = false }) => {
  const isEye = item.organGroup === 'mata';

  return (
    <article
      className={`rounded-lg border p-2.5 space-y-2 ${
        highlighted
          ? isEye
            ? 'border-sky-400/70 bg-sky-950/35'
            : 'border-amber-400/70 bg-amber-950/30'
          : 'border-slate-800 bg-slate-900/85'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide">
            {isEye ? (
              <Eye className="h-3 w-3 text-sky-400 shrink-0" />
            ) : (
              <Ear className="h-3 w-3 text-amber-400 shrink-0" />
            )}
            <span className={isEye ? 'text-sky-300' : 'text-amber-300'}>
              {isEye ? `Mekanisme Mata ${item.order}` : `Mekanisme Telinga ${item.order}`}
            </span>
          </div>
          <h3 className="text-xs font-bold text-slate-100 mt-0.5 leading-snug">
            {item.title}
          </h3>
          <p className="text-[10.5px] font-mono-tabular text-slate-400">
            {item.scientificTerm}
          </p>
        </div>
        {highlighted && (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              isEye
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
            }`}
          >
            Organ Dipilih
          </span>
        )}
      </div>

      <div className="rounded bg-slate-950/80 border border-slate-800/90 px-2 py-1 text-[10.5px] font-mono-tabular text-slate-200 leading-snug">
        {item.keyParameters}
      </div>

      <p className="text-[11.5px] text-slate-200 leading-relaxed">{item.summary}</p>

      <ol className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed list-decimal pl-4">
        {item.steps.map((step, idx) => (
          <li key={idx}>{step}</li>
        ))}
      </ol>

      <div className="pt-1.5 border-t border-slate-800/90 text-[10.5px] leading-relaxed text-slate-300">
        <span className={isEye ? 'font-semibold text-sky-300' : 'font-semibold text-amber-300'}>
          Prinsip Fisika / Fisiologi:{' '}
        </span>
        {item.physicalPrinciple}
      </div>
    </article>
  );
};

/**
 * Non-obstructive side/floating explanation panel for:
 * 1) Selected 3D Organ (Nama, Lokasi, Fungsi, Cara Kerja, Fakta Menarik + Referensi Teknis)
 * 2) Side-by-side Eye vs Ear Comparison + Referensi Teknis
 * 3) On-demand Referensi Teknis drawer in Mata / Cahaya / Telinga / Bunyi modes
 * Uses solid/RGBA surface (NO backdrop-filter over WebGL).
 */
export const OrganInfoPanel: React.FC<OrganInfoPanelProps> = ({
  mode,
  selectedOrgan,
  onCloseOrgan,
  panelOpen,
  onTogglePanel,
  onOpenTechDrawer,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('overview');
  const [techDrawerOpen, setTechDrawerOpen] = useState(false);
  const [techFilter, setTechFilter] = useState<TechFilter>('semua');

  const showComparison = mode === 'perbandingan';
  const modeGroup: 'mata' | 'telinga' | null =
    mode === 'mata' || mode === 'cahaya'
      ? 'mata'
      : mode === 'telinga' || mode === 'bunyi'
        ? 'telinga'
        : null;

  // Reset tab cleanly when user selects a new organ or changes mode
  useEffect(() => {
    setActiveTab('overview');
  }, [selectedOrgan?.id, mode]);

  // Close standalone technical drawer when switching modes or selecting an organ
  useEffect(() => {
    setTechDrawerOpen(false);
    setTechFilter('semua');
  }, [mode, selectedOrgan?.id]);

  const relatedTechnicalRef = useMemo(() => {
    if (!selectedOrgan) return null;
    return (
      TECHNICAL_MECHANISM_REFERENCES.find((item) =>
        item.relatedOrganIds.includes(selectedOrgan.id)
      ) ?? null
    );
  }, [selectedOrgan]);

  const visibleTechnicalRefs = useMemo(() => {
    if (selectedOrgan) {
      const groupItems = TECHNICAL_MECHANISM_REFERENCES.filter(
        (item) => item.organGroup === selectedOrgan.organGroup
      );
      if (!relatedTechnicalRef) return groupItems;
      return [
        relatedTechnicalRef,
        ...groupItems.filter((item) => item.id !== relatedTechnicalRef.id),
      ];
    }
    if (showComparison) {
      if (techFilter === 'semua') return TECHNICAL_MECHANISM_REFERENCES;
      return TECHNICAL_MECHANISM_REFERENCES.filter((item) => item.organGroup === techFilter);
    }
    if (modeGroup) {
      return TECHNICAL_MECHANISM_REFERENCES.filter((item) => item.organGroup === modeGroup);
    }
    return TECHNICAL_MECHANISM_REFERENCES;
  }, [selectedOrgan, relatedTechnicalRef, showComparison, techFilter, modeGroup]);

  const hasPrimaryCard = showComparison || selectedOrgan !== null;

  // In mata/cahaya/telinga/bunyi without a selected organ, show a sleek non-obstructive chip
  // that opens the Technical Reference panel on demand.
  if (!hasPrimaryCard) {
    if (!modeGroup) return null;

    if (!techDrawerOpen) {
      return (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('tap');
            setTechDrawerOpen(true);
            onOpenTechDrawer?.();
          }}
          className={`fixed top-[84px] sm:top-[104px] right-2.5 sm:right-4 z-20 inline-flex items-center gap-1.5 rounded-lg border bg-[#0f172a]/95 px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-semibold shadow-lg hover:bg-slate-800 transition-colors cursor-pointer ${
            modeGroup === 'mata'
              ? 'border-sky-400/55 text-sky-200'
              : 'border-amber-400/55 text-amber-200'
          }`}
        >
          <Cpu
            className={`h-3.5 w-3.5 ${
              modeGroup === 'mata' ? 'text-sky-400' : 'text-amber-400'
            }`}
          />
          <span className="sm:hidden">
            {modeGroup === 'mata' ? 'Teknis Mata' : 'Teknis Telinga'}
          </span>
          <span className="hidden sm:inline">
            {modeGroup === 'mata' ? 'Referensi Teknis Mata' : 'Referensi Teknis Telinga'}
          </span>
        </button>
      );
    }

    return (
      <aside
        aria-label={
          modeGroup === 'mata'
            ? 'Referensi Teknis Mekanisme Mata'
            : 'Referensi Teknis Mekanisme Telinga'
        }
        className="fixed bottom-[68px] inset-x-2.5 max-h-[38vh] md:bottom-auto md:inset-x-auto md:top-[108px] md:right-4 z-30 md:z-20 md:w-[340px] md:max-h-[calc(100vh-290px)] flex flex-col rounded-xl border border-slate-700/80 bg-[#0f172a]/95 shadow-2xl overflow-hidden"
      >
        <div className="flex items-start justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <Cpu
                className={`h-3.5 w-3.5 ${
                  modeGroup === 'mata' ? 'text-sky-400' : 'text-amber-400'
                }`}
              />
              <span>Data Referensi Biofisika</span>
            </div>
            <h2 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug mt-0.5">
              {modeGroup === 'mata'
                ? 'Mekanisme Teknis Penglihatan'
                : 'Mekanisme Teknis Pendengaran'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setTechDrawerOpen(false);
            }}
            aria-label="Tutup panel referensi teknis"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
          {visibleTechnicalRefs.map((item) => (
            <TechnicalMechanismCard key={item.id} item={item} />
          ))}
        </div>
      </aside>
    );
  }

  const isEye = selectedOrgan?.organGroup === 'mata';

  // Compact floating re-open chip on small screens when user collapses the card
  if (!panelOpen) {
    return (
      <button
        type="button"
        onClick={onTogglePanel}
        className="fixed top-[84px] sm:top-[104px] right-2.5 sm:right-4 z-20 inline-flex items-center gap-1.5 rounded-lg border border-sky-400/60 bg-[#0f172a]/95 px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-semibold text-sky-200 shadow-lg hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <Info className="h-3.5 w-3.5 text-sky-400 shrink-0" />
        <span className="truncate max-w-[160px] sm:max-w-none">
          {showComparison
            ? 'Perbandingan & Referensi'
            : `Info: ${selectedOrgan?.name ?? 'Organ'}`}
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label={showComparison ? 'Perbandingan Mata dan Telinga' : 'Penjelasan Organ Anatomi'}
      className="fixed bottom-[68px] inset-x-2.5 max-h-[38vh] md:bottom-auto md:inset-x-auto md:top-[108px] md:right-4 z-30 md:z-20 md:w-[340px] md:max-h-[calc(100vh-290px)] flex flex-col rounded-xl border border-slate-700/80 bg-[#0f172a]/95 shadow-2xl overflow-hidden"
    >
      {showComparison ? (
        <>
          <div className="flex items-start justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800">
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
                Perbedaan Cara Mata &amp; Telinga Bekerja
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Ringkasan perbandingan &amp; data teknis fisiologi.
              </p>
            </div>
            <button
              type="button"
              onClick={onTogglePanel}
              aria-label="Sembunyikan ringkasan perbandingan"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 px-3 py-1.5 border-b border-slate-800 bg-slate-950/60">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setActiveTab('overview');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookText className="h-3.5 w-3.5" />
              <span>Ringkasan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setActiveTab('technical');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'technical'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>Referensi Teknis</span>
            </button>
          </div>

          {activeTab === 'overview' ? (
            <div className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-2.5 text-xs">
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.aspect}
                  className="pb-2 border-b border-slate-800/80 last:border-b-0 last:pb-0"
                >
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">
                    {row.aspect}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <div className="flex items-start gap-1.5 text-slate-200">
                      <Eye className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" />
                      <span className="leading-snug">{row.eye}</span>
                    </div>
                    <div className="flex items-start gap-1.5 text-slate-200">
                      <Ear className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="leading-snug">{row.ear}</span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 text-[11px] leading-relaxed text-slate-300">
                <strong className="text-sky-300 font-semibold">Persamaan Penting: </strong>
                Keduanya menangkap informasi dari lingkungan, mengubahnya menjadi sinyal listrik, lalu
                mengirimkannya ke otak untuk dipahami.
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
              <div className="flex items-center gap-1.5">
                {(['semua', 'mata', 'telinga'] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setTechFilter(filterKey)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize border transition-colors cursor-pointer ${
                      techFilter === filterKey
                        ? filterKey === 'telinga'
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                          : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {filterKey === 'semua'
                      ? 'Semua (6)'
                      : filterKey === 'mata'
                        ? 'Mata (3)'
                        : 'Telinga (3)'}
                  </button>
                ))}
              </div>
              {visibleTechnicalRefs.map((item) => (
                <TechnicalMechanismCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </>
      ) : selectedOrgan ? (
        <>
          <div className="flex items-start justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                {isEye ? (
                  <Eye className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                ) : (
                  <Ear className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                )}
                <span>{selectedOrgan.subGroup}</span>
              </div>
              <h2 className="text-sm font-bold text-slate-100 leading-snug mt-0.5">
                {selectedOrgan.name}
              </h2>
              <p
                className={`text-[11px] font-mono-tabular ${
                  isEye ? 'text-sky-300/90' : 'text-amber-300/90'
                }`}
              >
                {selectedOrgan.medicalName}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseOrgan}
              aria-label="Tutup kartu penjelasan organ"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 px-3 py-1.5 border-b border-slate-800 bg-slate-950/60">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setActiveTab('overview');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Info className="h-3.5 w-3.5" />
              <span>Info Organ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setActiveTab('technical');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'technical'
                  ? isEye
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>Referensi Teknis</span>
            </button>
          </div>

          {activeTab === 'overview' ? (
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 text-xs">
              <div>
                <div className="text-[11px] font-semibold text-slate-400">Lokasi</div>
                <p className="text-slate-200 leading-relaxed mt-0.5">{selectedOrgan.location}</p>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-400">Fungsi Utama</div>
                <p className="text-slate-100 leading-relaxed mt-0.5 font-medium">
                  {selectedOrgan.functionText}
                </p>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-400">Cara Kerja</div>
                <p className="text-slate-300 leading-relaxed mt-0.5">{selectedOrgan.howItWorks}</p>
              </div>

              {relatedTechnicalRef && (
                <button
                  type="button"
                  onClick={() => setActiveTab('technical')}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                    isEye
                      ? 'border-sky-500/40 bg-sky-950/35 hover:bg-sky-950/60'
                      : 'border-amber-500/40 bg-amber-950/30 hover:bg-amber-950/55'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[10.5px] font-semibold uppercase tracking-wide ${
                        isEye ? 'text-sky-300' : 'text-amber-300'
                      }`}
                    >
                      Referensi Teknis Terkait
                    </div>
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {relatedTechnicalRef.title} ({relatedTechnicalRef.scientificTerm})
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </button>
              )}

              <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 mb-0.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>Fakta Menarik</span>
                </div>
                <p className="text-[11.5px] leading-relaxed text-slate-300">
                  {selectedOrgan.funFact}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
              {visibleTechnicalRefs.map((item) => (
                <TechnicalMechanismCard
                  key={item.id}
                  item={item}
                  highlighted={relatedTechnicalRef?.id === item.id}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </aside>
  );
};
