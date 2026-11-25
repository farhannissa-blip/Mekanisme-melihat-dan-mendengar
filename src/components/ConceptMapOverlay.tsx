import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Ear,
  Eye,
  Network,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type { AppMode } from '../data/anatomyContent';
import { triggerHaptic } from '../utils/haptics';

interface ConceptMapOverlayProps {
  open: boolean;
  onClose: () => void;
  onJumpTo3D: (mode: AppMode, stepIndex?: number, organId?: string) => void;
}

interface ConceptNode {
  id: string;
  track: 'mata' | 'telinga';
  label: string;
  shortNote: string;
  explanation: string;
  dailyExample: string;
  targetMode: AppMode;
  targetStepIndex?: number;
  targetOrganId?: string;
}

const EYE_CONCEPT_NODES: ConceptNode[] = [
  {
    id: 'eye-cahaya',
    track: 'mata',
    label: 'Cahaya',
    shortNote: 'Sumber / Pantulan',
    explanation:
      'Semua proses melihat dimulai dari cahaya. Benda dapat terlihat karena menghasilkan cahaya sendiri (seperti Matahari dan lampu) atau memantulkan cahaya ke mata kita.',
    dailyExample: 'Kamu bisa membaca buku di kamar karena cahaya lampu memantul dari halaman buku ke matamu.',
    targetMode: 'cahaya',
    targetStepIndex: 0,
  },
  {
    id: 'eye-mata',
    track: 'mata',
    label: 'Mata',
    shortNote: 'Kornea, Pupil, Lensa',
    explanation:
      'Cahaya masuk melalui kornea, melewati lubang pupil yang diatur oleh iris, lalu difokuskan oleh lensa mata agar bayangan benda terbentuk jelas.',
    dailyExample: 'Saat kamu keluar ke halaman yang terik, pupil matamu otomatis mengecil supaya tidak silau.',
    targetMode: 'cahaya',
    targetStepIndex: 2,
  },
  {
    id: 'eye-retina',
    track: 'mata',
    label: 'Retina',
    shortNote: 'Sel Peka Cahaya',
    explanation:
      'Retina adalah lapisan di bagian belakang mata yang memiliki sel peka terhadap cahaya. Sel ini mengubah rangsangan cahaya menjadi sinyal listrik.',
    dailyExample: 'Retina bekerja seperti sensor kamera yang menangkap gambar benda yang sedang kamu lihat.',
    targetMode: 'cahaya',
    targetStepIndex: 4,
    targetOrganId: 'retina',
  },
  {
    id: 'eye-saraf',
    track: 'mata',
    label: 'Saraf Optik',
    shortNote: 'Kabel Sinyal Mata',
    explanation:
      'Saraf optik membawa sinyal listrik dari mata menuju otak agar informasi penglihatan dapat diproses dengan cepat.',
    dailyExample: 'Seperti kabel internet super cepat yang mengirim foto dari kamera langsung ke komputer.',
    targetMode: 'mata',
    targetOrganId: 'saraf_optik',
  },
  {
    id: 'eye-otak',
    track: 'mata',
    label: 'Otak',
    shortNote: 'Mengolah Informasi',
    explanation:
      'Otak menerima sinyal dari saraf optik lalu menerjemahkannya menjadi gambar yang utuh, berwarna, dan bermakna.',
    dailyExample: 'Otak membantu kamu langsung mengenali wajah guru, warna lampu lalu lintas, dan huruf di papan tulis.',
    targetMode: 'cahaya',
    targetStepIndex: 5,
  },
  {
    id: 'eye-penglihatan',
    track: 'mata',
    label: 'Penglihatan',
    shortNote: 'Kita Mengenali Benda',
    explanation:
      'Hasil kerja sama cahaya, mata, retina, saraf optik, dan otak membuat kita dapat melihat bentuk, warna, ukuran, dan gerakan di sekitar kita!',
    dailyExample: 'Kamu bisa menangkap bola yang dilempar teman karena matamu melihat gerakannya dengan jelas.',
    targetMode: 'perbandingan',
  },
];

const EAR_CONCEPT_NODES: ConceptNode[] = [
  {
    id: 'ear-getaran',
    track: 'telinga',
    label: 'Getaran',
    shortNote: 'Sumber Bunyi',
    explanation:
      'Setiap bunyi berasal dari benda yang bergetar, seperti lonceng yang dipukul, senar gitar yang dipetik, atau pita suara saat kita berbicara.',
    dailyExample: 'Sentuh tenggorokanmu pelan saat bersenandung—kamu akan merasakan getarannya!',
    targetMode: 'bunyi',
    targetStepIndex: 0,
  },
  {
    id: 'ear-gelombang',
    track: 'telinga',
    label: 'Gelombang Bunyi',
    shortNote: 'Merambat di Udara',
    explanation:
      'Getaran benda mendorong udara di sekitarnya sehingga terbentuk gelombang bunyi yang merambat melalui udara, air, atau benda padat menuju telinga.',
    dailyExample: 'Suara bel sekolah terdengar sampai ke dalam kelas karena merambat melalui udara.',
    targetMode: 'bunyi',
    targetStepIndex: 0,
  },
  {
    id: 'ear-telinga',
    track: 'telinga',
    label: 'Telinga',
    shortNote: 'Daun, Gendang, Tulang',
    explanation:
      'Daun telinga menangkap bunyi, saluran telinga meneruskannya ke gendang telinga yang bergetar, lalu tiga tulang pendengaran (martil, landasan, sanggurdi) meneruskan dan memperkuat getaran.',
    dailyExample: 'Telinga luar, tengah, dan dalam bekerja berurutan seperti estafet meneruskan getaran suara.',
    targetMode: 'bunyi',
    targetStepIndex: 3,
  },
  {
    id: 'ear-koklea',
    track: 'telinga',
    label: 'Koklea',
    shortNote: 'Rumah Siput',
    explanation:
      'Koklea atau rumah siput adalah bagian telinga dalam yang memiliki cairan dan sel rambut halus untuk mengubah getaran menjadi sinyal listrik.',
    dailyExample: 'Koklea membantu kita membedakan suara seruling bernada tinggi dan suara drum bernada rendah.',
    targetMode: 'bunyi',
    targetStepIndex: 5,
    targetOrganId: 'koklea',
  },
  {
    id: 'ear-saraf',
    track: 'telinga',
    label: 'Saraf Pendengaran',
    shortNote: 'Kabel Sinyal Bunyi',
    explanation:
      'Saraf pendengaran membawa sinyal listrik dari koklea di telinga dalam menuju otak.',
    dailyExample: 'Sinyal suara melaju sangat cepat sehingga kamu langsung menoleh begitu namamu dipanggil.',
    targetMode: 'telinga',
    targetOrganId: 'saraf_pendengaran',
  },
  {
    id: 'ear-otak',
    track: 'telinga',
    label: 'Otak',
    shortNote: 'Mengolah Suara',
    explanation:
      'Otak menerjemahkan sinyal listrik dari saraf pendengaran agar kita mengenali arti kata, irama musik, dan arah asal suara.',
    dailyExample: 'Otak bisa membedakan suara ibu, suara hujan, dan suara klakson kendaraan di jalan.',
    targetMode: 'bunyi',
    targetStepIndex: 6,
  },
  {
    id: 'ear-pendengaran',
    track: 'telinga',
    label: 'Pendengaran',
    shortNote: 'Kita Mengenali Bunyi',
    explanation:
      'Hasil kerja sama getaran, gelombang bunyi, bagian telinga, koklea, saraf pendengaran, dan otak memungkinkan kita mendengar dan berkomunikasi setiap hari!',
    dailyExample: 'Kamu bisa menikmati lagu favorit dan berdiskusi bersama teman di kelas.',
    targetMode: 'perbandingan',
  },
];

export const ConceptMapOverlay: React.FC<ConceptMapOverlayProps> = ({
  open,
  onClose,
  onJumpTo3D,
}) => {
  const [selectedNode, setSelectedNode] = useState<ConceptNode>(EYE_CONCEPT_NODES[0]);
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isEyeNode = selectedNode.track === 'mata';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/85 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conceptmap-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0b1324] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Zoom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Network className="h-5 w-5 text-violet-400 shrink-0" />
              <h2
                id="conceptmap-title"
                className="text-base sm:text-lg font-bold tracking-tight text-white"
              >
                Peta Konsep Interaktif · Mata &amp; Telinga
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Ketuk kotak mana saja pada peta konsep untuk membaca penjelasannya atau melompat langsung ke model 3D.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setZoomPercent((z) => Math.max(75, z - 15));
              }}
              aria-label="Perkecil peta konsep"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="font-mono-tabular text-xs font-semibold text-slate-300 w-11 text-center">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setZoomPercent((z) => Math.min(135, z + 15));
              }}
              aria-label="Perbesar peta konsep"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setZoomPercent(100);
              }}
              title="Reset Zoom"
              aria-label="Reset zoom peta konsep"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                onClose();
              }}
              aria-label="Tutup Peta Konsep"
              className="h-8 w-8 ml-1 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Zoomable Interactive Concept Map Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-5 bg-[#080f1d]">
          <div
            style={{
              transform: `scale(${zoomPercent / 100})`,
              transformOrigin: 'top left',
              width: zoomPercent > 100 ? `${zoomPercent}%` : '100%',
            }}
            className="space-y-5 transition-transform duration-150"
          >
            {/* Track 1: MATA */}
            <div className="rounded-2xl border border-sky-500/35 bg-sky-950/20 p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500 text-slate-950">
                  <Eye className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-sky-200">
                    Peta Konsep Melihat (Petualangan Cahaya)
                  </h3>
                  <p className="text-[11px] text-sky-300/80">
                    Cahaya → Mata → Retina → Saraf optik → Otak → Penglihatan
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {EYE_CONCEPT_NODES.map((node, index) => {
                  const active = selectedNode.id === node.id;
                  return (
                    <React.Fragment key={node.id}>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('organ');
                          setSelectedNode(node);
                        }}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer min-w-[118px] ${
                          active
                            ? 'border-sky-300 bg-sky-500 text-slate-950 shadow-lg -translate-y-0.5'
                            : 'border-sky-500/40 bg-slate-900/95 text-slate-100 hover:border-sky-400 hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-xs font-extrabold leading-tight">{node.label}</div>
                        <div
                          className={`text-[10.5px] mt-0.5 ${
                            active ? 'text-slate-900 font-semibold' : 'text-sky-300/90'
                          }`}
                        >
                          {node.shortNote}
                        </div>
                      </button>

                      {index < EYE_CONCEPT_NODES.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Track 2: TELINGA */}
            <div className="rounded-2xl border border-amber-400/35 bg-amber-950/20 p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-slate-950">
                  <Ear className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-amber-200">
                    Peta Konsep Mendengar (Petualangan Bunyi)
                  </h3>
                  <p className="text-[11px] text-amber-300/80">
                    Getaran → Gelombang bunyi → Telinga → Koklea → Saraf pendengaran → Otak → Pendengaran
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {EAR_CONCEPT_NODES.map((node, index) => {
                  const active = selectedNode.id === node.id;
                  return (
                    <React.Fragment key={node.id}>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('organ');
                          setSelectedNode(node);
                        }}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer min-w-[114px] ${
                          active
                            ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-lg -translate-y-0.5'
                            : 'border-amber-400/40 bg-slate-900/95 text-slate-100 hover:border-amber-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-xs font-extrabold leading-tight">{node.label}</div>
                        <div
                          className={`text-[10.5px] mt-0.5 ${
                            active ? 'text-slate-900 font-semibold' : 'text-amber-300/90'
                          }`}
                        >
                          {node.shortNote}
                        </div>
                      </button>

                      {index < EAR_CONCEPT_NODES.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Shared Brain Connection Banner */}
            <div className="rounded-xl border border-violet-400/35 bg-violet-950/25 px-4 py-3 flex items-center gap-3">
              <Brain className="h-5 w-5 text-violet-300 shrink-0" />
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-violet-300">Benang Merah Penting:</strong> Baik mata maupun
                telinga bekerja sebagai penerima rangsangan yang mengubah cahaya atau getaran menjadi
                sinyal listrik, lalu mengirimkannya ke <strong>Otak</strong> agar kita mengenal dunia!
              </p>
            </div>
          </div>
        </div>

        {/* Selected Node Explanation Footer */}
        <div className="border-t border-slate-800 bg-[#0f172a] px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  isEyeNode ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-400/20 text-amber-300'
                }`}
              >
                {isEyeNode ? 'Jalur Penglihatan' : 'Jalur Pendengaran'}
              </span>
              <h4 className="text-sm font-bold text-white">{selectedNode.label}</h4>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{selectedNode.explanation}</p>
            <p className="text-[11px] text-slate-400">
              <strong className="text-slate-300">Contoh sehari-hari:</strong>{' '}
              {selectedNode.dailyExample}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('nav');
              onJumpTo3D(
                selectedNode.targetMode,
                selectedNode.targetStepIndex,
                selectedNode.targetOrganId
              );
              onClose();
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              isEyeNode
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            <span>Lihat di Model 3D</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
