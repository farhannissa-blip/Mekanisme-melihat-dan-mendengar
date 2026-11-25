import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { AppMode } from '../data/anatomyContent';
import { IPAS_GRADE5_QUIZ, type QuizQuestion } from '../data/quizData';
import { triggerHaptic } from '../utils/haptics';

interface QuizOverlayProps {
  open: boolean;
  onClose: () => void;
  onInspectIn3D: (mode: AppMode, stepIndex?: number, organId?: string) => void;
}

function deterministicShuffle<T>(items: T[], seedOffset: number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + seedOffset * 3 + 5) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export const QuizOverlay: React.FC<QuizOverlayProps> = ({
  open,
  onClose,
  onInspectIn3D,
}) => {
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [answeredCorrectIds, setAnsweredCorrectIds] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [finished, setFinished] = useState<boolean>(false);
  const [minimizedFor3D, setMinimizedFor3D] = useState<boolean>(false);

  // Per-question interactive states
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedMap, setMatchedMap] = useState<Record<string, string>>({}); // organId -> funcId
  const [pickedOrder, setPickedOrder] = useState<string[]>([]);

  const question: QuizQuestion = IPAS_GRADE5_QUIZ[currentIdx] ?? IPAS_GRADE5_QUIZ[0];

  const shuffledFuncs = useMemo(() => {
    if (!question.matchPairs) return [];
    return deterministicShuffle(question.matchPairs, question.number);
  }, [question]);

  const shuffledOrderItems = useMemo(() => {
    if (!question.orderItems) return [];
    return deterministicShuffle(question.orderItems, question.number + 2);
  }, [question]);

  const resetQuestionInput = () => {
    setStatus('idle');
    setSelectedOption(null);
    setSelectedLeftId(null);
    setMatchedMap({});
    setPickedOrder([]);
  };

  useEffect(() => {
    if (!open) {
      setMinimizedFor3D(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !minimizedFor3D) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, minimizedFor3D, onClose]);

  if (!open) return null;

  const markCorrect = () => {
    triggerHaptic('step');
    setStatus('correct');
    if (!answeredCorrectIds[question.id]) {
      setAnsweredCorrectIds((prev) => ({ ...prev, [question.id]: true }));
      setScore((s) => s + 1);
    }
  };

  const markWrong = () => {
    triggerHaptic('toggle');
    setStatus('wrong');
  };

  const handleSelectMcqOption = (optIndex: number) => {
    if (status === 'correct') return;
    setSelectedOption(optIndex);
    if (optIndex === question.correctOptionIndex) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleTapRightMatch = (funcId: string) => {
    if (!selectedLeftId || status === 'correct') return;
    triggerHaptic('tap');
    setMatchedMap((prev) => {
      const next = { ...prev };
      // Remove any previous assignment to the same right-hand item
      for (const key of Object.keys(next)) {
        if (next[key] === funcId) delete next[key];
      }
      next[selectedLeftId] = funcId;
      return next;
    });
    setSelectedLeftId(null);
    setStatus('idle');
  };

  const handleCheckMatch = () => {
    if (!question.matchPairs) return;
    const allCorrect = question.matchPairs.every((pair) => matchedMap[pair.id] === pair.id);
    if (allCorrect) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleTapOrderItem = (item: string) => {
    if (status === 'correct') return;
    triggerHaptic('tap');
    if (pickedOrder.includes(item)) {
      setPickedOrder((prev) => prev.filter((x) => x !== item));
    } else {
      setPickedOrder((prev) => [...prev, item]);
    }
    setStatus('idle');
  };

  const handleCheckOrder = () => {
    if (!question.orderItems) return;
    const exactMatch =
      pickedOrder.length === question.orderItems.length &&
      pickedOrder.every((item, idx) => item === question.orderItems![idx]);
    if (exactMatch) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleNextQuestion = () => {
    triggerHaptic('nav');
    if (currentIdx + 1 >= IPAS_GRADE5_QUIZ.length) {
      setFinished(true);
    } else {
      setCurrentIdx((idx) => idx + 1);
      resetQuestionInput();
    }
  };

  const handleRestartQuiz = () => {
    triggerHaptic('nav');
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCorrectIds({});
    setFinished(false);
    setMinimizedFor3D(false);
    resetQuestionInput();
  };

  const handleInspect3D = () => {
    triggerHaptic('nav');
    onInspectIn3D(question.relatedMode, question.relatedStepIndex, question.relatedOrganId);
    setMinimizedFor3D(true);
  };

  // Compact floating top bar while student inspects the 3D organ!
  if (minimizedFor3D) {
    return (
      <div className="fixed top-[106px] sm:top-[112px] left-1/2 -translate-x-1/2 z-30 w-[min(620px,94vw)] rounded-xl border border-sky-400/70 bg-[#0b1324]/95 px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-sky-300">
            Mengamati Model 3D · Soal {question.number} / {IPAS_GRADE5_QUIZ.length}
          </div>
          <div className="text-xs text-slate-100 truncate">{question.question}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('tap');
            setMinimizedFor3D(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 shrink-0 cursor-pointer"
        >
          <span>Kembali ke Kuis</span>
        </button>
      </div>
    );
  }

  const totalQuestions = IPAS_GRADE5_QUIZ.length;
  const progressPercent = Math.round(((currentIdx + (finished ? 1 : 0)) / totalQuestions) * 100);
  const starCount = score >= 13 ? 3 : score >= 9 ? 2 : 1;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/85 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0b1324] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400 shrink-0" />
              <h2
                id="quiz-dialog-title"
                className="text-base sm:text-lg font-bold tracking-tight text-white"
              >
                Uji Pengetahuanmu · IPAS Kelas 5
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {finished
                ? 'Kamu telah menyelesaikan seluruh tantangan Petualangan Cahaya & Bunyi!'
                : `Soal ${question.number} dari ${totalQuestions} · Skor sementara: ${score} bintang`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onClose();
            }}
            aria-label="Tutup Kuis"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full bg-slate-900">
          <div
            className="h-full bg-sky-400 transition-all duration-300"
            style={{ width: `${Math.min(100, progressPercent)}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {finished ? (
            <div className="py-4 text-center space-y-4">
              <div className="inline-flex items-center justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-10 w-10 ${
                      n <= starCount
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">
                  {score >= 13
                    ? 'Luar Biasa! Penjelajah Sains Hebat!'
                    : score >= 9
                    ? 'Bagus Sekali! Kamu Sudah Paham Banyak!'
                    : 'Semangat Belajar! Ayo Jelajahi Lagi!'}
                </h3>
                <p className="mt-1 text-sm text-sky-300 font-bold">
                  Skor Akhir: {score} dari {totalQuestions} Soal
                </p>
                <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                  Kamu telah berlatih memahami bagaimana cahaya membantu mata melihat, bagaimana getaran bunyi diterima telinga, serta bagaimana otak mengolah keduanya.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleRestartQuiz}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Ulangi Kuis</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <span>Kembali ke Model 3D</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Question Type & 3D Inspection Button */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    question.topic === 'mata'
                      ? 'bg-sky-500/20 text-sky-300'
                      : question.topic === 'telinga'
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-violet-400/20 text-violet-300'
                  }`}
                >
                  {question.badgeLabel}
                </span>

                <button
                  type="button"
                  onClick={handleInspect3D}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-950/50 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Lihat Organ di 3D</span>
                </button>
              </div>

              {/* Question Stem */}
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                {question.question}
              </h3>

              {/* TYPE 1 & 2: MCQ / INSPECT 3D */}
              {(question.type === 'mcq' || question.type === 'inspect3d') && question.options && (
                <div className="space-y-2">
                  {question.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrectPick = status === 'correct' && isPicked;
                    const isWrongPick = status === 'wrong' && isPicked;
                    const letters = ['A', 'B', 'C', 'D'];

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectMcqOption(idx)}
                        className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                          isCorrectPick
                            ? 'border-emerald-400 bg-emerald-950/50 text-emerald-100'
                            : isWrongPick
                            ? 'border-amber-400 bg-amber-950/40 text-amber-100'
                            : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-sky-400/60 hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold shrink-0 ${
                            isCorrectPick
                              ? 'bg-emerald-400 text-slate-950'
                              : isWrongPick
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {letters[idx]}
                        </span>
                        <span className="leading-relaxed pt-0.5">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TYPE 3: MATCH ORGAN & FUNCTION */}
              {question.type === 'match' && question.matchPairs && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">
                    Caranya: ketuk 1 nama organ di kiri, lalu ketuk fungsi yang cocok di kanan.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      {question.matchPairs.map((pair, idx) => {
                        const isSelected = selectedLeftId === pair.id;
                        const assignedRightId = matchedMap[pair.id];
                        const rightNum = assignedRightId
                          ? shuffledFuncs.findIndex((f) => f.id === assignedRightId) + 1
                          : null;

                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('tap');
                              setSelectedLeftId(pair.id);
                            }}
                            className={`w-full flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold cursor-pointer ${
                              isSelected
                                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                : assignedRightId
                                ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
                                : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-600'
                            }`}
                          >
                            <span>
                              {idx + 1}. {pair.organ}
                            </span>
                            {rightNum && (
                              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-mono-tabular text-emerald-200">
                                → {String.fromCharCode(64 + rightNum)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      {shuffledFuncs.map((pair, idx) => {
                        const assignedLeftIdx = question.matchPairs!.findIndex(
                          (p) => matchedMap[p.id] === pair.id
                        );
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => handleTapRightMatch(pair.id)}
                            className={`w-full flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-xs cursor-pointer ${
                              assignedLeftIdx >= 0
                                ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-100'
                                : selectedLeftId
                                ? 'border-sky-500/50 bg-slate-900 text-slate-100 hover:bg-sky-950/40'
                                : 'border-slate-800 bg-slate-900 text-slate-300'
                            }`}
                          >
                            <span className="font-bold text-sky-300 shrink-0">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="leading-snug">{pair.func}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {status !== 'correct' && (
                    <button
                      type="button"
                      disabled={Object.keys(matchedMap).length < question.matchPairs.length}
                      onClick={handleCheckMatch}
                      className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-40 cursor-pointer"
                    >
                      Periksa Pasangan
                    </button>
                  )}
                </div>
              )}

              {/* TYPE 4: ORDER SEQUENCE */}
              {question.type === 'order' && question.orderItems && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">
                    Ketuk tahapan berikut secara berurutan dari langkah pertama sampai terakhir!
                  </p>

                  {/* Selected Order Preview */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Urutan Pilihanmu ({pickedOrder.length}/{question.orderItems.length}):</span>
                      {pickedOrder.length > 0 && status !== 'correct' && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('tap');
                            setPickedOrder([]);
                            setStatus('idle');
                          }}
                          className="text-sky-300 hover:underline cursor-pointer"
                        >
                          Ulangi Susunan
                        </button>
                      )}
                    </div>
                    {pickedOrder.length === 0 ? (
                      <div className="text-xs text-slate-500 italic py-1">
                        Belum ada langkah dipilih. Ketuk kartu di bawah ini!
                      </div>
                    ) : (
                      <ol className="space-y-1">
                        {pickedOrder.map((stepText, idx) => (
                          <li
                            key={stepText}
                            className="flex items-center gap-2 text-xs text-slate-100 bg-slate-900 rounded-lg px-2.5 py-1.5 border border-slate-800"
                          >
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-sky-500 text-[11px] font-bold text-slate-950 shrink-0">
                              {idx + 1}
                            </span>
                            <span>{stepText}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  {/* Available Shuffled Cards */}
                  <div className="grid grid-cols-1 gap-1.5">
                    {shuffledOrderItems.map((item) => {
                      const pickedIdx = pickedOrder.indexOf(item);
                      const isPicked = pickedIdx >= 0;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleTapOrderItem(item)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                            isPicked
                              ? 'border-sky-400/60 bg-sky-950/40 text-sky-200'
                              : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <span>{item}</span>
                          {isPicked && (
                            <span className="rounded bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                              #{pickedIdx + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {status !== 'correct' && (
                    <button
                      type="button"
                      disabled={pickedOrder.length < question.orderItems.length}
                      onClick={handleCheckOrder}
                      className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-40 cursor-pointer"
                    >
                      Periksa Urutan
                    </button>
                  )}
                </div>
              )}

              {/* FEEDBACK: CONSTRUCTIVE HINT ON WRONG ANSWER */}
              {status === 'wrong' && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-950/35 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <HelpCircle className="h-4 w-4 shrink-0" />
                    <span>Hampir tepat! Ayo coba lagi dengan petunjuk ini:</span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-100">{question.hint}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleInspect3D}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Lihat Organ di 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetQuestionInput}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Coba Lagi</span>
                    </button>
                  </div>
                </div>
              )}

              {/* FEEDBACK: CELEBRATION ON CORRECT ANSWER */}
              {status === 'correct' && (
                <div className="rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Hebat! Jawabanmu Tepat! +1 Bintang</span>
                    <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-100">{question.explanation}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300 cursor-pointer"
                    >
                      <span>
                        {currentIdx + 1 >= totalQuestions ? 'Lihat Hasil Akhir' : 'Soal Berikutnya'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
