import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Volume2,
  VolumeX,
  RotateCcw,
  BookOpen,
  HelpCircle,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Sparkles,
  Languages,
  ArrowRight,
  Check,
  Award,
  Layers,
  ChevronDown,
  ChevronUp,
  Flame,
  Clock,
  Eye,
  EyeOff,
  Menu,
  X
} from 'lucide-react';
import {
  GRAMMAR_QUESTIONS,
  PRACTICAL_SITUATIONS,
  ALL_QUESTIONS,
  MONEY_LADDER_30,
  GRAMMAR_THEORY,
} from './questionsData.ts';
import { Question, GameMode, UserAnswer, LifelineState } from './types.ts';
import { soundPlayer } from './audioEffects.ts';

export default function App() {
  // Game Setup State
  const [gameMode, setGameMode] = useState<GameMode>('grammar30');
  const [isGameStarted, setIsGameStarted] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showLadderDrawer, setShowLadderDrawer] = useState<boolean>(false);

  // Active Question State
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isAnswerConfirmed, setIsAnswerConfirmed] = useState<boolean>(false);
  
  // Translation reveal states
  const [showArmenianTranslation, setShowArmenianTranslation] = useState<boolean>(false);
  const [alwaysShowArmenian, setAlwaysShowArmenian] = useState<boolean>(false);
  const [revealedOptionsHy, setRevealedOptionsHy] = useState<Record<number, boolean>>({});

  // Lifelines
  const [lifelines, setLifelines] = useState<LifelineState>({
    fiftyFifty: true,
    audiencePoll: true,
    grammarHint: true,
    showTranslation: true,
  });
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [audienceVotes, setAudienceVotes] = useState<{ [key: number]: number } | null>(null);

  // History & Scoring
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [reviewFilter, setReviewFilter] = useState<'all' | 'mistakes' | 'perfecto' | 'indefinido' | 'imperfecto'>('all');
  const [showTheoryModal, setShowTheoryModal] = useState<boolean>(false);

  // Active question list according to selected mode
  const currentQuestions: Question[] = useMemo(() => {
    switch (gameMode) {
      case 'grammar30':
        return GRAMMAR_QUESTIONS;
      case 'practice10':
        return PRACTICAL_SITUATIONS;
      case 'all40':
        return ALL_QUESTIONS;
      case 'study':
      default:
        return GRAMMAR_QUESTIONS;
    }
  }, [gameMode]);

  const currentQ: Question | undefined = currentQuestions[currentIndex];

  // Sound toggle sync
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundPlayer.enabled = next;
  };

  // Start / Reset Game
  const startGame = (mode: GameMode = 'grammar30') => {
    soundPlayer.playClick();
    setGameMode(mode);
    setCurrentIndex(0);
    setSelectedOptionIndex(null);
    setIsAnswerConfirmed(false);
    setShowArmenianTranslation(false);
    setRevealedOptionsHy({});
    setHiddenOptions([]);
    setActiveHint(null);
    setAudienceVotes(null);
    setUserAnswers([]);
    setLifelines({
      fiftyFifty: true,
      audiencePoll: true,
      grammarHint: true,
      showTranslation: true,
    });
    setIsGameStarted(true);
    setIsGameOver(false);
    setStartTime(Date.now());
  };

  // Select Option
  const handleSelectOption = (idx: number) => {
    if (isAnswerConfirmed || hiddenOptions.includes(idx)) return;
    soundPlayer.playSelect();
    setSelectedOptionIndex(idx);
  };

  // Confirm Answer
  const handleConfirmAnswer = () => {
    if (selectedOptionIndex === null || !currentQ || isAnswerConfirmed) return;

    const isCorrect = selectedOptionIndex === currentQ.correctIndex;
    setIsAnswerConfirmed(true);

    const timeSpent = Math.round((Date.now() - startTime) / 1000);
    const newAnswer: UserAnswer = {
      questionId: currentQ.id,
      selectedOptionIndex,
      isCorrect,
      timeSpentSeconds: timeSpent,
    };
    setUserAnswers((prev) => [...prev, newAnswer]);

    if (isCorrect) {
      soundPlayer.playCorrect();
      // Milestone celebrations at question 5, 10, 15, 20, 25, 30
      if ((currentIndex + 1) % 5 === 0 || currentIndex === currentQuestions.length - 1) {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
        });
      }
    } else {
      soundPlayer.playWrong();
    }
  };

  // Move to next question (Continuous play regardless of correct / incorrect)
  const handleNextQuestion = () => {
    soundPlayer.playClick();
    if (currentIndex + 1 < currentQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswerConfirmed(false);
      setShowArmenianTranslation(alwaysShowArmenian);
      setRevealedOptionsHy({});
      setHiddenOptions([]);
      setActiveHint(null);
      setAudienceVotes(null);
      setStartTime(Date.now());
    } else {
      // Game Finished
      setIsGameOver(true);
      soundPlayer.playWinFanfare();
      confetti({
        particleCount: 150,
        spread: 90,
        origin: { y: 0.5 },
      });
    }
  };

  // Lifeline: 50:50
  const useFiftyFifty = () => {
    if (!lifelines.fiftyFifty || isAnswerConfirmed || !currentQ) return;
    soundPlayer.playLifeline();
    const wrongIndices = currentQ.options
      .map((_, i) => i)
      .filter((i) => i !== currentQ.correctIndex);
    // Shuffle and pick 2 to eliminate
    const toEliminate = wrongIndices.sort(() => 0.5 - Math.random()).slice(0, 2);
    setHiddenOptions(toEliminate);
    setLifelines((prev) => ({ ...prev, fiftyFifty: false }));
  };

  // Lifeline: Grammar Hint
  const useGrammarHint = () => {
    if (!lifelines.grammarHint || !currentQ) return;
    soundPlayer.playLifeline();
    setActiveHint(`${currentQ.marker} ➔ ${currentQ.ruleSummary}`);
    setLifelines((prev) => ({ ...prev, grammarHint: false }));
  };

  // Lifeline: Audience Poll
  const useAudiencePoll = () => {
    if (!lifelines.audiencePoll || !currentQ) return;
    soundPlayer.playLifeline();
    // Simulate smart audience favoring the correct option
    const votes: { [key: number]: number } = {};
    const correctIdx = currentQ.correctIndex;
    const correctPercent = Math.floor(Math.random() * 26) + 60; // 60-85%
    let remaining = 100 - correctPercent;

    currentQ.options.forEach((_, idx) => {
      if (idx === correctIdx) {
        votes[idx] = correctPercent;
      } else {
        const share = Math.floor(Math.random() * remaining);
        votes[idx] = share;
        remaining -= share;
      }
    });
    // Add leftover to first non-correct
    const firstOther = [0, 1, 2, 3].find((i) => i !== correctIdx)!;
    votes[firstOther] += remaining;

    setAudienceVotes(votes);
    setLifelines((prev) => ({ ...prev, audiencePoll: false }));
  };

  // Toggle single option Armenian translation
  const toggleOptionTranslation = (optIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    soundPlayer.playClick();
    setRevealedOptionsHy((prev) => ({
      ...prev,
      [optIndex]: !prev[optIndex],
    }));
  };

  // Stats calculation
  const totalCorrect = userAnswers.filter((a) => a.isCorrect).length;
  const accuracyPercentage =
    userAnswers.length > 0 ? Math.round((totalCorrect / userAnswers.length) * 100) : 0;

  const currentMoney = useMemo(() => {
    if (gameMode !== 'grammar30') return `$${totalCorrect * 10000}`;
    const answeredCount = userAnswers.length;
    if (answeredCount === 0) return '$0';
    return MONEY_LADDER_30[Math.min(answeredCount - 1, MONEY_LADDER_30.length - 1)].amount;
  }, [userAnswers.length, totalCorrect, gameMode]);

  // Breakdown by tense
  const tenseStats = useMemo(() => {
    const stats = {
      perfecto: { total: 0, correct: 0 },
      indefinido: { total: 0, correct: 0 },
      imperfecto: { total: 0, correct: 0 },
    };

    userAnswers.forEach((ans) => {
      const q = ALL_QUESTIONS.find((item) => item.id === ans.questionId);
      if (q && q.tense in stats) {
        stats[q.tense as 'perfecto' | 'indefinido' | 'imperfecto'].total++;
        if (ans.isCorrect) {
          stats[q.tense as 'perfecto' | 'indefinido' | 'imperfecto'].correct++;
        }
      }
    });
    return stats;
  }, [userAnswers]);

  // Filtered review list
  const filteredReviewList = useMemo(() => {
    return userAnswers.filter((ans) => {
      const q = ALL_QUESTIONS.find((item) => item.id === ans.questionId);
      if (!q) return false;
      if (reviewFilter === 'mistakes') return !ans.isCorrect;
      if (reviewFilter === 'perfecto') return q.tense === 'perfecto';
      if (reviewFilter === 'indefinido') return q.tense === 'indefinido';
      if (reviewFilter === 'imperfecto') return q.tense === 'imperfecto';
      return true;
    });
  }, [userAnswers, reviewFilter]);

  // ==========================================
  // VIEW: INTRO SCREEN
  // ==========================================
  if (!isGameStarted) {
    return (
      <div id="intro-screen" className="min-h-screen bg-[#0c0032] vibrant-bg text-white flex flex-col justify-between p-4 md:p-8 select-none">
        {/* Top Navbar */}
        <header className="max-w-6xl w-full mx-auto flex items-center justify-between py-4 border-b border-[#5d3fd3]/40">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#190061] border-2 border-[#f2a900] flex items-center justify-center shadow-[0_0_15px_rgba(93,63,211,0.5)]">
              <Trophy className="w-6 h-6 text-[#f2a900]" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-cinzel font-black text-[#f2a900] tracking-wider drop-shadow-sm">
                QUIÉN QUIERE SER MILLONARIO
              </h1>
              <p className="text-xs md:text-sm text-purple-200 font-armenian">
                Իսպաներենի անցյալ ժամանակներ • Ո՞վ է ուզում դառնալ միլիոնատեր
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="theory-open-btn"
              onClick={() => setShowTheoryModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#190061] hover:bg-[#25008f] text-[#f2a900] border-2 border-[#5d3fd3] text-sm font-bold transition shadow-[0_0_10px_rgba(93,63,211,0.4)] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Կանոններ & Տեսություն</span>
            </button>
            <button
              id="sound-toggle-intro"
              onClick={toggleSound}
              className="w-10 h-10 rounded-full bg-[#190061] hover:bg-[#25008f] text-white border-2 border-[#5d3fd3] flex items-center justify-center transition shadow-[0_0_10px_rgba(93,63,211,0.4)] cursor-pointer"
              title="Ձայն"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#f2a900]" /> : <VolumeX className="w-4 h-4 text-purple-300" />}
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <main className="max-w-4xl w-full mx-auto my-auto py-8 text-center flex flex-col items-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#190061] border-2 border-[#5d3fd3] text-[#f2a900] font-bold text-sm mb-6 shadow-[0_0_15px_rgba(93,63,211,0.5)]">
            <Sparkles className="w-4 h-4 text-[#f2a900]" />
            <span className="tracking-wide">Pretérito Perfecto • Indefinido • Imperfecto</span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-cinzel font-black tracking-tight text-[#f2a900] drop-shadow-[0_0_25px_rgba(242,169,0,0.35)] mb-4 uppercase">
            ¿QUIÉN QUIERE SER MILLONARIO?
          </h2>

          <p className="text-base sm:text-lg text-purple-100 font-armenian max-w-2xl mx-auto mb-8 leading-relaxed">
            Խաղացեք իսպաներենի անցյալ ժամանակների 30 թեստային հարցերը և 10 գործնական իրավիճակները։
            Սեղմեք յուրաքանչյուր հարցի վրա՝ հայերեն թարգմանությունը տեսնելու համար։
            <span className="block mt-2 text-[#f2a900] font-semibold">
              ✨ Սխալ պատասխանի դեպքում խաղը շարունակվում է և տրվում է մանրամասն քերականական բացատրություն։
            </span>
          </p>

          {/* Mode Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full mb-8">
            {/* Mode 1: 30 Questions */}
            <div
              id="mode-grammar30-card"
              onClick={() => startGame('grammar30')}
              className="p-6 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] hover:border-[#f2a900] hover:bg-[#25008f] transition-all duration-300 cursor-pointer flex flex-col text-left group relative overflow-hidden shadow-[0_0_20px_rgba(93,63,211,0.35)]"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">🏆</span>
                <span className="px-3 py-1 rounded-full text-xs font-black bg-[#0c0032] text-[#f2a900] border border-[#f2a900]">
                  30 Հարց
                </span>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-[#f2a900] mb-1 font-cinzel tracking-wide">
                Հիմնական Խաղ (30 Հարց)
              </h3>
              <p className="text-xs text-purple-200 font-armenian mb-4 flex-1">
                20 ստանդարտ + 10 բարդացված հարցեր լիարժեք միլիոնատեր սանդուղքով ($100 - $100,000,000)։
              </p>
              <button className="w-full py-3 px-4 rounded-full bg-[#f2a900] text-[#0c0032] font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_12px_#f2a900] transition group-hover:scale-105">
                <span>Սկսել 30 Հարցը</span>
                <ChevronRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            {/* Mode 2: 10 Situations */}
            <div
              id="mode-practice10-card"
              onClick={() => startGame('practice10')}
              className="p-6 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] hover:border-[#f2a900] hover:bg-[#25008f] transition-all duration-300 cursor-pointer flex flex-col text-left group relative overflow-hidden shadow-[0_0_20px_rgba(93,63,211,0.35)]"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">💬</span>
                <span className="px-3 py-1 rounded-full text-xs font-black bg-[#0c0032] text-[#f2a900] border border-[#f2a900]">
                  10 Իրավիճակ
                </span>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-[#f2a900] mb-1 font-cinzel tracking-wide">
                Գործնական Իրավիճակներ
              </h3>
              <p className="text-xs text-purple-200 font-armenian mb-4 flex-1">
                10 իրական երկխոսություններ և համատեքստեր՝ ճիշտ անցյալ ժամանակի ընտրությամբ։
              </p>
              <button className="w-full py-3 px-4 rounded-full bg-[#f2a900] text-[#0c0032] font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_12px_#f2a900] transition group-hover:scale-105">
                <span>Սկսել Իրավիճակները</span>
                <ChevronRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            {/* Mode 3: All 40 Questions */}
            <div
              id="mode-all40-card"
              onClick={() => startGame('all40')}
              className="p-6 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] hover:border-[#f2a900] hover:bg-[#25008f] transition-all duration-300 cursor-pointer flex flex-col text-left group relative overflow-hidden shadow-[0_0_20px_rgba(93,63,211,0.35)]"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">⚡</span>
                <span className="px-3 py-1 rounded-full text-xs font-black bg-[#0c0032] text-[#f2a900] border border-[#f2a900]">
                  40 Հարց Ընդհանուր
                </span>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-[#f2a900] mb-1 font-cinzel tracking-wide">
                Մեծ Մարաթոն (Բոլոր 40-ը)
              </h3>
              <p className="text-xs text-purple-200 font-armenian mb-4 flex-1">
                Անցեք բոլոր 30 թեստային հարցերը և 10 իրավիճակները մեկ խաղային սեսիայում։
              </p>
              <button className="w-full py-3 px-4 rounded-full bg-[#f2a900] text-[#0c0032] font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_12px_#f2a900] transition group-hover:scale-105">
                <span>Սկսել Մարաթոնը</span>
                <ChevronRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>

          {/* Quick rules banner */}
          <div className="w-full max-w-2xl bg-[#190061]/80 backdrop-blur border-2 border-[#5d3fd3] rounded-2xl p-5 text-xs sm:text-sm text-purple-100 text-left flex items-start gap-4 shadow-[0_0_15px_rgba(93,63,211,0.3)]">
            <div className="w-10 h-10 rounded-full border-2 border-[#f2a900] bg-[#0c0032] text-[#f2a900] flex items-center justify-center shrink-0 shadow-md">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-[#f2a900] text-sm">Հարմարավետ ֆունկցիաներ՝</span>
              <ul className="mt-1.5 space-y-1 text-purple-200">
                <li>• Սեղմեք հարցի կամ տարբերակների վրա՝ ակնթարթային հայերեն թարգմանության համար։</li>
                <li>• Սխալ պատասխանի դեպքում ավտոմատ բացվում է քերականական բացատրությունը և ժամանակային ցուցիչը։</li>
                <li>• Օգտագործեք 50:50, 👥 Լսարանի կարծիք և 💡 Քերականական հուշում օգնությունները։</li>
              </ul>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="max-w-6xl w-full mx-auto text-center py-4 border-t border-[#5d3fd3]/30 text-xs text-purple-300 font-medium">
          Իսպաներենի քերականություն • Pretérito Perfecto / Indefinido / Imperfecto • 30+10 հարցերի ամբողջական հավաքածու
        </footer>

        {/* Theory Modal */}
        {showTheoryModal && (
          <TheoryModal onClose={() => setShowTheoryModal(false)} />
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: GAME OVER / RESULT SCREEN
  // ==========================================
  if (isGameOver) {
    return (
      <div id="gameover-screen" className="min-h-screen bg-[#0c0032] vibrant-bg text-white p-4 md:p-8 select-none">
        <div className="max-w-4xl mx-auto">
          {/* Header Card */}
          <div className="text-center py-8 px-6 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] shadow-[0_0_25px_rgba(93,63,211,0.5)] mb-8">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full border-2 border-[#f2a900] bg-[#0c0032] flex items-center justify-center shadow-[0_0_15px_#f2a900]">
              <Trophy className="w-10 h-10 text-[#f2a900]" />
            </div>

            <h2 className="text-3xl md:text-4xl font-cinzel font-black text-[#f2a900] mb-2 uppercase tracking-wide">
              ԽԱՂՆ ԱՎԱՐՏՎԵՑ! ¡JUEGO TERMINADO!
            </h2>
            <p className="text-purple-100 font-armenian text-base mb-6">
              Դուք անցաք բոլոր {currentQuestions.length} հարցերը և վաստակեցիք{' '}
              <span className="text-[#f2a900] font-bold font-cinzel text-2xl">{currentMoney}</span>!
            </p>

            {/* Score Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto mb-6">
              <div className="p-3.5 rounded-2xl bg-[#0c0032] border-2 border-[#5d3fd3] text-center">
                <div className="text-xs text-purple-200 font-armenian">Ճիշտ պատասխան</div>
                <div className="text-2xl font-black text-emerald-400 font-cinzel mt-1">
                  {totalCorrect} / {userAnswers.length}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0c0032] border-2 border-[#5d3fd3] text-center">
                <div className="text-xs text-purple-200 font-armenian">Ճշգրտություն</div>
                <div className="text-2xl font-black text-[#f2a900] font-cinzel mt-1">
                  {accuracyPercentage}%
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0c0032] border-2 border-[#5d3fd3] text-center">
                <div className="text-xs text-purple-200 font-armenian">Սխալներ</div>
                <div className="text-2xl font-black text-rose-400 font-cinzel mt-1">
                  {userAnswers.length - totalCorrect}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0c0032] border-2 border-[#5d3fd3] text-center">
                <div className="text-xs text-purple-200 font-armenian">Մրցանակ</div>
                <div className="text-xl font-black text-[#f2a900] font-cinzel mt-1 truncate">
                  {currentMoney}
                </div>
              </div>
            </div>

            {/* Tenses Performance Breakdown */}
            <div className="p-4 rounded-2xl bg-[#0c0032]/80 border-2 border-[#5d3fd3] max-w-2xl mx-auto mb-6 text-left">
              <h3 className="text-xs font-bold text-[#f2a900] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#f2a900]" />
                <span>Արդյունքներն ըստ ժամանակների</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#190061] border border-[#5d3fd3]">
                  <div className="font-bold text-[#f2a900]">Perfecto (Վաղակատար)</div>
                  <div className="text-purple-200 mt-1 font-semibold">
                    Ճիշտ՝ {tenseStats.perfecto.correct} / {tenseStats.perfecto.total || 0}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#190061] border border-[#5d3fd3]">
                  <div className="font-bold text-cyan-300">Indefinido (Պարզ կատարյալ)</div>
                  <div className="text-purple-200 mt-1 font-semibold">
                    Ճիշտ՝ {tenseStats.indefinido.correct} / {tenseStats.indefinido.total || 0}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#190061] border border-[#5d3fd3]">
                  <div className="font-bold text-emerald-300">Imperfecto (Անկատար)</div>
                  <div className="text-purple-200 mt-1 font-semibold">
                    Ճիշտ՝ {tenseStats.imperfecto.correct} / {tenseStats.imperfecto.total || 0}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                id="replay-btn"
                onClick={() => startGame(gameMode)}
                className="px-6 py-3 rounded-full bg-[#f2a900] hover:bg-amber-400 text-[#0c0032] font-black font-cinzel flex items-center gap-2 shadow-[0_0_15px_#f2a900] transition cursor-pointer hover:scale-105 uppercase text-sm"
              >
                <RotateCcw className="w-4 h-4 stroke-[3]" />
                <span>Խաղալ Կրկին (Reintentar)</span>
              </button>
              <button
                id="home-btn"
                onClick={() => setIsGameStarted(false)}
                className="px-6 py-3 rounded-full bg-[#190061] hover:bg-[#25008f] text-white font-bold border-2 border-[#5d3fd3] transition cursor-pointer text-sm shadow-md"
              >
                Գլխավոր Մենյու
              </button>
              <button
                id="view-theory-btn"
                onClick={() => setShowTheoryModal(true)}
                className="px-6 py-3 rounded-full bg-[#190061] hover:bg-[#25008f] text-[#f2a900] border-2 border-[#5d3fd3] transition cursor-pointer flex items-center gap-2 text-sm shadow-md font-bold"
              >
                <BookOpen className="w-4 h-4" />
                <span>Տեսություն & Կանոններ</span>
              </button>
            </div>
          </div>

          {/* Detailed Question Review List */}
          <div className="rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] p-6 shadow-[0_0_20px_rgba(93,63,211,0.35)]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#5d3fd3]/40">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2 font-cinzel">
                  <BookOpen className="w-5 h-5 text-[#f2a900]" />
                  <span>Հարցերի և Բացատրությունների Վերլուծություն</span>
                </h3>
                <p className="text-xs text-purple-200 font-armenian">
                  Կարդացեք յուրաքանչյուր հարցի քերականական կանոնը և հայերեն թարգմանությունը
                </p>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1.5 rounded-full font-bold transition cursor-pointer ${
                    reviewFilter === 'all'
                      ? 'bg-[#f2a900] text-[#0c0032] shadow-md'
                      : 'bg-[#0c0032] text-purple-200 hover:bg-[#25008f] border border-[#5d3fd3]'
                  }`}
                >
                  Բոլորը ({userAnswers.length})
                </button>
                <button
                  onClick={() => setReviewFilter('mistakes')}
                  className={`px-3 py-1.5 rounded-full font-bold transition cursor-pointer ${
                    reviewFilter === 'mistakes'
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'bg-[#0c0032] text-purple-200 hover:bg-[#25008f] border border-[#5d3fd3]'
                  }`}
                >
                  Միայն սխալները ({userAnswers.length - totalCorrect})
                </button>
                <button
                  onClick={() => setReviewFilter('perfecto')}
                  className={`px-3 py-1.5 rounded-full font-bold transition cursor-pointer ${
                    reviewFilter === 'perfecto'
                      ? 'bg-[#f2a900]/25 text-[#f2a900] border-2 border-[#f2a900]'
                      : 'bg-[#0c0032] text-purple-200 border border-[#5d3fd3]'
                  }`}
                >
                  Perfecto
                </button>
                <button
                  onClick={() => setReviewFilter('indefinido')}
                  className={`px-3 py-1.5 rounded-full font-bold transition cursor-pointer ${
                    reviewFilter === 'indefinido'
                      ? 'bg-cyan-500/25 text-cyan-300 border-2 border-cyan-400'
                      : 'bg-[#0c0032] text-purple-200 border border-[#5d3fd3]'
                  }`}
                >
                  Indefinido
                </button>
                <button
                  onClick={() => setReviewFilter('imperfecto')}
                  className={`px-3 py-1.5 rounded-full font-bold transition cursor-pointer ${
                    reviewFilter === 'imperfecto'
                      ? 'bg-emerald-500/25 text-emerald-300 border-2 border-emerald-400'
                      : 'bg-[#0c0032] text-purple-200 border border-[#5d3fd3]'
                  }`}
                >
                  Imperfecto
                </button>
              </div>
            </div>

            {/* Questions Accordion / List */}
            <div className="space-y-4">
              {filteredReviewList.map((ans, idx) => {
                const q = ALL_QUESTIONS.find((item) => item.id === ans.questionId);
                if (!q) return null;
                const userOpt = q.options[ans.selectedOptionIndex];
                const correctOpt = q.options[q.correctIndex];

                return (
                  <div
                    key={ans.questionId}
                    className={`p-5 rounded-2xl border-2 transition ${
                      ans.isCorrect
                        ? 'bg-[#0c0032]/90 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-[#0c0032]/90 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                            ans.isCorrect
                              ? 'bg-emerald-500 text-[#0c0032]'
                              : 'bg-rose-500 text-white'
                          }`}
                        >
                          {ans.isCorrect ? <Check className="w-4 h-4 stroke-[3]" /> : <X className="w-4 h-4 stroke-[3]" />}
                        </span>
                        <span className="text-xs font-bold text-white font-cinzel">Հարց #{q.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#190061] text-[#f2a900] border border-[#5d3fd3]">
                          {q.tense}
                        </span>
                      </div>

                      <span className="text-xs text-purple-200 font-mono">
                        Ցուցիչ՝ <strong className="text-[#f2a900]">{q.marker}</strong>
                      </span>
                    </div>

                    {/* Situation (if present) */}
                    {q.situationEs && (
                      <div className="mb-2 p-3 rounded-xl bg-[#190061] text-xs text-purple-100 border border-[#5d3fd3]">
                        <div className="font-semibold text-cyan-300 whitespace-pre-line">{q.situationEs}</div>
                        <div className="text-purple-200 font-armenian mt-1 whitespace-pre-line">{q.situationHy}</div>
                      </div>
                    )}

                    {/* Question text */}
                    <div className="text-base font-bold text-white mb-1">{q.questionEs}</div>
                    <div className="text-sm text-[#f2a900] font-armenian mb-3 font-medium">{q.questionHy}</div>

                    {/* Answers Comparison */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-3">
                      <div
                        className={`p-3 rounded-xl border-2 ${
                          ans.isCorrect
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <span className="text-purple-300 block text-[10px] uppercase font-bold">Ձեր պատասխանը՝</span>
                        <span className="font-bold text-sm">
                          {userOpt.id.toUpperCase()}) {userOpt.textEs}
                        </span>
                        <span className="block text-xs text-purple-200 font-armenian mt-0.5">
                          {userOpt.textHy}
                        </span>
                      </div>

                      {!ans.isCorrect && (
                        <div className="p-3 rounded-xl bg-emerald-950/50 border-2 border-emerald-500/40 text-emerald-200">
                          <span className="text-emerald-400 block text-[10px] uppercase font-bold">Ճիշտ պատասխանը՝</span>
                          <span className="font-bold text-sm">
                            {correctOpt.id.toUpperCase()}) {correctOpt.textEs}
                          </span>
                          <span className="block text-xs text-emerald-300/90 font-armenian mt-0.5">
                            {correctOpt.textHy}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Grammar Explanation */}
                    <div className="p-3.5 rounded-xl bg-[#190061] border-2 border-[#5d3fd3] text-xs">
                      <div className="flex items-center gap-1.5 text-[#f2a900] font-bold mb-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Քերականական Բացատրություն (Ինչո՞ւ է այսպես)</span>
                      </div>
                      <p className="text-purple-100 font-armenian leading-relaxed mb-1 text-xs sm:text-sm">
                        {q.explanationHy}
                      </p>
                      <p className="text-purple-300 text-[11px] leading-relaxed">
                        {q.explanationRu}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Theory Modal */}
        {showTheoryModal && (
          <TheoryModal onClose={() => setShowTheoryModal(false)} />
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: ACTIVE MILLIONAIRE GAMEPLAY SCREEN
  // ==========================================
  return (
    <div id="gameplay-screen" className="min-h-screen bg-[#0c0032] vibrant-bg text-white flex flex-col justify-between overflow-x-hidden select-none">
      {/* Top Studio HUD */}
      <header className="w-full bg-[#0c0032]/90 backdrop-blur-md border-b-2 border-[#5d3fd3] px-4 py-3 z-30 shadow-[0_0_15px_rgba(93,63,211,0.4)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Logo & Current Status */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsGameStarted(false)}
              className="w-10 h-10 rounded-full bg-[#190061] hover:bg-[#25008f] flex items-center justify-center text-[#f2a900] border-2 border-[#5d3fd3] transition cursor-pointer shadow-md"
              title="Գլխավոր Մենյու"
            >
              <Trophy className="w-5 h-5 text-[#f2a900]" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <div className="bg-[#190061] border border-[#5d3fd3] px-3 py-0.5 rounded-full shadow-[0_0_10px_rgba(93,63,211,0.4)]">
                  <span className="text-xs font-cinzel font-black text-[#f2a900] tracking-widest uppercase">
                    PREGUNTA {currentIndex + 1} / {currentQuestions.length}
                  </span>
                </div>
                {currentQ?.difficulty === 'advanced' && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    Բարդացված
                  </span>
                )}
                {currentQ?.category === 'practice' && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    Իրավիճակ
                  </span>
                )}
              </div>
              <div className="text-xs text-purple-200 font-armenian hidden sm:block mt-1">
                Ճիշտ: <strong className="text-emerald-400">{totalCorrect}</strong> | Մրցանակ՝ <strong className="text-[#f2a900] font-cinzel font-bold">{currentMoney}</strong>
              </div>
            </div>
          </div>

          {/* Lifelines Toolbar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* 50:50 Lifeline */}
            <button
              id="lifeline-5050"
              onClick={useFiftyFifty}
              disabled={!lifelines.fiftyFifty || isAnswerConfirmed}
              className={`h-10 px-3.5 rounded-full text-xs font-black font-cinzel transition flex items-center gap-1 cursor-pointer ${
                lifelines.fiftyFifty && !isAnswerConfirmed
                  ? 'bg-[#190061] hover:bg-[#f2a900] hover:text-[#0c0032] text-[#f2a900] border-2 border-[#f2a900] shadow-[0_0_12px_rgba(93,63,211,0.5)] hover:scale-105'
                  : 'bg-[#0c0032]/60 text-purple-400/40 border border-[#5d3fd3]/30 cursor-not-allowed opacity-40'
              }`}
              title="50:50 (Հեռացնում է 2 սխալ տարբերակ)"
            >
              <span>50:50</span>
            </button>

            {/* Audience Poll */}
            <button
              id="lifeline-audience"
              onClick={useAudiencePoll}
              disabled={!lifelines.audiencePoll || isAnswerConfirmed}
              className={`h-10 px-3.5 rounded-full text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                lifelines.audiencePoll && !isAnswerConfirmed
                  ? 'bg-[#190061] hover:bg-[#f2a900] hover:text-[#0c0032] text-[#f2a900] border-2 border-[#f2a900] shadow-[0_0_12px_rgba(93,63,211,0.5)] hover:scale-105'
                  : 'bg-[#0c0032]/60 text-purple-400/40 border border-[#5d3fd3]/30 cursor-not-allowed opacity-40'
              }`}
              title="👥 Լսարանի Կարծիք"
            >
              <span>👥</span>
              <span className="hidden md:inline font-bold">Լսարան</span>
            </button>

            {/* Grammar Hint */}
            <button
              id="lifeline-hint"
              onClick={useGrammarHint}
              disabled={!lifelines.grammarHint || isAnswerConfirmed}
              className={`h-10 px-3.5 rounded-full text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                lifelines.grammarHint && !isAnswerConfirmed
                  ? 'bg-[#190061] hover:bg-[#f2a900] hover:text-[#0c0032] text-[#f2a900] border-2 border-[#f2a900] shadow-[0_0_12px_rgba(93,63,211,0.5)] hover:scale-105'
                  : 'bg-[#0c0032]/60 text-purple-400/40 border border-[#5d3fd3]/30 cursor-not-allowed opacity-40'
              }`}
              title="💡 Քերականական Հուշում"
            >
              <span>💡</span>
              <span className="hidden md:inline font-bold">Հուշում</span>
            </button>

            {/* Instant Armenian Translation toggle */}
            <button
              id="toggle-translation-btn"
              onClick={() => setShowArmenianTranslation((prev) => !prev)}
              className={`h-10 px-3.5 rounded-full text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                showArmenianTranslation
                  ? 'bg-[#f2a900] text-[#0c0032] border-2 border-[#f2a900] shadow-[0_0_12px_#f2a900]'
                  : 'bg-[#190061] hover:bg-[#25008f] text-[#f2a900] border-2 border-[#5d3fd3] shadow-md'
              }`}
              title="🇦🇲 Ցույց տալ / Թաքցնել հայերեն թարգմանությունը"
            >
              <Languages className="w-4 h-4" />
              <span className="hidden sm:inline">🇦🇲 Թարգմանություն</span>
            </button>

            {/* Toggle Ladder (Sidebar on Mobile / Desktop) */}
            <button
              id="ladder-drawer-toggle"
              onClick={() => setShowLadderDrawer((prev) => !prev)}
              className="w-10 h-10 rounded-full bg-[#190061] hover:bg-[#25008f] text-[#f2a900] border-2 border-[#5d3fd3] flex items-center justify-center transition cursor-pointer lg:hidden shadow-md"
              title="Միլիոնատիրոջ սանդուղք"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Sound Toggle */}
            <button
              id="sound-toggle-game"
              onClick={toggleSound}
              className="w-10 h-10 rounded-full bg-[#190061] hover:bg-[#25008f] text-white border-2 border-[#5d3fd3] flex items-center justify-center transition cursor-pointer shadow-md"
              title="Ձայն"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#f2a900]" /> : <VolumeX className="w-4 h-4 text-purple-300" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Arena Layout */}
      <div className="max-w-7xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 p-4 md:p-6 items-center">
        {/* Left / Center: Question & Options Stage (Span 3 on desktop) */}
        <main className="lg:col-span-3 flex flex-col justify-center gap-5 max-w-3xl mx-auto w-full">
          {/* Active Hint Banner if used */}
          {activeHint && (
            <div className="p-3.5 rounded-2xl bg-[#190061] border-2 border-[#5d3fd3] text-purple-100 text-xs flex items-center justify-between gap-3 animate-fade-in shadow-[0_0_15px_rgba(93,63,211,0.4)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#f2a900] shrink-0" />
                <span><strong className="text-[#f2a900]">Քերականական Հուշում՝</strong> {activeHint}</span>
              </div>
              <button
                onClick={() => setActiveHint(null)}
                className="w-6 h-6 rounded-full bg-[#0c0032] border border-[#5d3fd3] text-purple-200 hover:text-white flex items-center justify-center text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Audience Poll Results if active */}
          {audienceVotes && (
            <div className="p-4 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] text-xs shadow-[0_0_20px_rgba(93,63,211,0.5)] animate-fade-in">
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-[#f2a900] flex items-center gap-2 font-cinzel">
                  👥 ԼՍԱՐԱՆԻ ՔՎԵԱՐԿՈՒԹՅԱՆ ԱՐԴՅՈՒՆՔՆԵՐԸ (AUDIENCE POLL)
                </span>
                <button
                  onClick={() => setAudienceVotes(null)}
                  className="w-6 h-6 rounded-full bg-[#0c0032] border border-[#5d3fd3] text-purple-200 hover:text-white flex items-center justify-center text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {currentQ?.options.map((opt, i) => (
                  <div key={i} className="text-center bg-[#0c0032] p-2.5 rounded-xl border border-[#5d3fd3]">
                    <div className="font-cinzel font-bold text-[#f2a900] text-sm">
                      {opt.id.toUpperCase()}: {audienceVotes[i] || 0}%
                    </div>
                    <div className="w-full bg-[#190061] h-2 rounded-full mt-1.5 overflow-hidden border border-[#5d3fd3]/40">
                      <div
                        className="bg-[#f2a900] h-full rounded-full transition-all duration-500"
                        style={{ width: `${audienceVotes[i] || 0}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Practical Situation Box (if practical category) */}
          {currentQ?.situationEs && (
            <div
              id="practical-situation-box"
              onClick={() => setShowArmenianTranslation((prev) => !prev)}
              className="p-4 rounded-3xl bg-[#190061] border-2 border-[#5d3fd3] cursor-pointer group hover:bg-[#25008f] transition shadow-[0_0_15px_rgba(93,63,211,0.35)]"
            >
              <div className="flex items-center justify-between text-xs text-[#f2a900] font-bold mb-1.5">
                <span className="tracking-wide">💬 ԳՈՐԾՆԱԿԱՆ ԻՐԱՎԻՃԱԿ (SITUACIÓN PRÁCTICA)</span>
                <span className="text-[11px] text-purple-200 flex items-center gap-1 group-hover:text-white">
                  <Languages className="w-3.5 h-3.5" />
                  <span>Սեղմեք թարգմանության համար</span>
                </span>
              </div>
              <div className="text-white font-medium text-sm sm:text-base whitespace-pre-line leading-relaxed">
                {currentQ.situationEs}
              </div>
              {(showArmenianTranslation || alwaysShowArmenian) && currentQ.situationHy && (
                <div className="mt-2.5 pt-2.5 border-t border-[#5d3fd3]/40 text-[#f2a900] font-armenian text-xs sm:text-sm whitespace-pre-line animate-fade-in font-medium">
                  {currentQ.situationHy}
                </div>
              )}
            </div>
          )}

          {/* QUESTION CARD (Vibrant Palette Studio Display) */}
          <div
            id="question-card"
            onClick={() => setShowArmenianTranslation((prev) => !prev)}
            className="w-full bg-[#190061] border-y-4 border-x-2 border-[#5d3fd3] p-6 sm:p-10 text-center relative rounded-3xl cursor-pointer hover:bg-[#25008f] transition-all duration-300 shadow-[0_0_25px_rgba(93,63,211,0.45)] group"
          >
            {/* Top pill badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#5d3fd3] text-white border border-purple-300/30 px-4 py-1 text-xs uppercase font-bold rounded-full shadow-md">
              {showArmenianTranslation ? '🇦🇲 Թարգմանությունը բաց է' : 'Haz clic para traducir / Սեղմեք թարգմանելու'}
            </div>

            {/* Question Text in Spanish */}
            <div className="my-2">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-wide leading-relaxed">
                {currentQ?.questionEs}
              </h2>

              {/* Armenian Translation Reveal */}
              {(showArmenianTranslation || alwaysShowArmenian) && (
                <div
                  id="armenian-translation-box"
                  className="mt-4 pt-4 border-t border-[#5d3fd3]/50 text-[#f2a900] font-armenian text-lg sm:text-xl animate-fade-in font-semibold leading-relaxed"
                >
                  {currentQ?.questionHy}
                </div>
              )}
            </div>
          </div>

          {/* OPTIONS 4-GRID (A, B, C, D) */}
          <div id="options-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {currentQ?.options.map((opt, idx) => {
              const isHidden = hiddenOptions.includes(idx);
              const isSelected = selectedOptionIndex === idx;
              const isCorrect = idx === currentQ.correctIndex;
              const isRevealedHy = revealedOptionsHy[idx] || showArmenianTranslation || alwaysShowArmenian;

              if (isHidden) {
                return (
                  <div
                    key={opt.id}
                    className="p-4 rounded-2xl bg-[#0c0032]/40 border border-[#5d3fd3]/20 opacity-20 cursor-not-allowed select-none min-h-[72px]"
                  ></div>
                );
              }

              // Styling according to Vibrant Palette game state
              let cardStyle =
                'bg-[#190061] border-2 border-[#5d3fd3] text-white hover:bg-[#f2a900] hover:text-[#0c0032] group transition-colors rounded-2xl';
              let badgeStyle =
                'border border-[#f2a900] bg-[#0c0032] text-[#f2a900] group-hover:bg-[#0c0032] group-hover:text-[#f2a900]';

              if (isSelected && !isAnswerConfirmed) {
                cardStyle =
                  'bg-[#f2a900]/25 border-2 border-[#f2a900] text-[#f2a900] shadow-[0_0_15px_rgba(242,169,0,0.5)] scale-[1.02] rounded-2xl';
                badgeStyle = 'border border-[#f2a900] bg-[#f2a900] text-[#0c0032] font-black';
              }

              if (isAnswerConfirmed) {
                if (isCorrect) {
                  cardStyle =
                    'bg-emerald-950/90 border-2 border-emerald-400 text-emerald-100 vibrant-green-glow animate-pulse rounded-2xl';
                  badgeStyle = 'border border-emerald-400 bg-emerald-500 text-[#0c0032] font-black';
                } else if (isSelected && !isCorrect) {
                  cardStyle =
                    'bg-rose-950/90 border-2 border-rose-500 text-rose-100 vibrant-red-glow rounded-2xl';
                  badgeStyle = 'border border-rose-400 bg-rose-500 text-white font-black';
                } else {
                  cardStyle =
                    'bg-[#0c0032]/60 border-2 border-[#5d3fd3]/40 text-purple-400/50 opacity-50 rounded-2xl';
                  badgeStyle = 'border border-[#5d3fd3]/40 bg-[#0c0032] text-purple-400/50';
                }
              }

              return (
                <div
                  key={opt.id}
                  id={`option-${opt.id}`}
                  onClick={() => handleSelectOption(idx)}
                  className={`relative p-4 cursor-pointer flex flex-col justify-center min-h-[72px] shadow-lg ${cardStyle}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 flex-1">
                      {/* A, B, C, D Badge */}
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-cinzel font-black text-sm shrink-0 transition-colors shadow-sm ${badgeStyle}`}
                      >
                        {opt.id.toUpperCase()}
                      </span>

                      {/* Spanish Text */}
                      <div className="flex-1">
                        <span className="font-bold text-base sm:text-lg block tracking-wide">
                          {opt.textEs}
                        </span>

                        {/* Armenian Translation */}
                        {isRevealedHy && (
                          <span className="text-xs sm:text-sm text-[#f2a900] group-hover:text-[#0c0032] font-armenian block mt-0.5 animate-fade-in font-medium transition-colors">
                            {opt.textHy}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick eye toggle for Armenian translation per option */}
                    <button
                      type="button"
                      onClick={(e) => toggleOptionTranslation(idx, e)}
                      className="p-1.5 rounded-full hover:bg-black/20 text-purple-300 group-hover:text-[#0c0032] transition shrink-0"
                      title="Թարգմանել այս տարբերակը"
                    >
                      <Languages className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ACTION BUTTON & GRAMMAR EXPLANATION CARD */}
          <div className="mt-2 flex flex-col gap-3">
            {/* Confirm / Next Buttons */}
            {!isAnswerConfirmed ? (
              <button
                id="confirm-answer-btn"
                onClick={handleConfirmAnswer}
                disabled={selectedOptionIndex === null}
                className={`w-full py-4 rounded-full font-cinzel font-black text-lg tracking-wider transition-all duration-300 shadow-[0_0_20px_rgba(93,63,211,0.4)] flex items-center justify-center gap-2 uppercase ${
                  selectedOptionIndex !== null
                    ? 'bg-[#f2a900] hover:bg-amber-400 text-[#0c0032] shadow-[0_0_20px_#f2a900] cursor-pointer hover:scale-[1.02] active:scale-95'
                    : 'bg-[#190061]/50 text-purple-400/40 border-2 border-[#5d3fd3]/40 cursor-not-allowed'
                }`}
              >
                <span>ՀԱՍՏԱՏԵԼ ՊԱՏԱՍԽԱՆԸ / CONFIRMAR RESPUESTA</span>
                <Check className="w-5 h-5 stroke-[3]" />
              </button>
            ) : (
              <div className="space-y-3 animate-fade-in">
                {/* Detailed Grammar Explanation Card */}
                <div
                  id="explanation-card"
                  className={`p-6 rounded-3xl border-2 shadow-[0_0_25px_rgba(93,63,211,0.5)] ${
                    selectedOptionIndex === currentQ?.correctIndex
                      ? 'bg-[#190061] border-emerald-400 vibrant-green-glow'
                      : 'bg-[#190061] border-[#5d3fd3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#5d3fd3]/50">
                    <div className="flex items-center gap-2">
                      {selectedOptionIndex === currentQ?.correctIndex ? (
                        <div className="flex items-center gap-1.5 text-emerald-400 font-black text-base uppercase font-cinzel">
                          <CheckCircle2 className="w-6 h-6" />
                          <span>¡CORRECTO! ՃԻՇՏ Է!</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[#f2a900] font-black text-base uppercase font-cinzel">
                          <XCircle className="w-6 h-6 text-rose-400" />
                          <span>ՍԽԱԼ ԷՐ, ԲԱՅՑ ԽԱՂԸ ՇԱՐՈՒՆԱԿՎՈՒՄ Է!</span>
                        </div>
                      )}
                    </div>

                    <div className="text-xs px-3 py-1 rounded-full bg-[#0c0032] text-[#f2a900] border border-[#f2a900] font-bold font-mono">
                      Ցուցիչ՝ {currentQ?.marker}
                    </div>
                  </div>

                  {/* Grammar Explanations */}
                  <div className="space-y-2.5 text-xs sm:text-sm">
                    <div>
                      <span className="text-[#f2a900] font-bold font-armenian block mb-1">
                        💡 Ինչո՞ւ է այսպես (Քերականական բացատրություն)՝
                      </span>
                      <p className="text-white font-armenian leading-relaxed text-sm">
                        {currentQ?.explanationHy}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#5d3fd3]/40 text-purple-300 text-xs">
                      <span className="text-white font-semibold">Explicación: </span>
                      {currentQ?.explanationRu}
                    </div>

                    <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0c0032] text-[#f2a900] font-mono text-xs border border-[#5d3fd3]">
                      <span>Կանոն՝ {currentQ?.ruleSummary}</span>
                    </div>
                  </div>
                </div>

                {/* Continue to Next Question Button */}
                <button
                  id="next-question-btn"
                  onClick={handleNextQuestion}
                  className="w-full py-4 rounded-full bg-[#f2a900] hover:bg-amber-400 text-[#0c0032] font-cinzel font-black text-lg tracking-wider transition-all duration-300 shadow-[0_0_25px_#f2a900] flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95 uppercase"
                >
                  <span>
                    {currentIndex + 1 < currentQuestions.length
                      ? 'ՇԱՐՈՒՆԱԿԵԼ ԽԱՂԸ / SIGUIENTE PREGUNTA'
                      : 'ՏԵՍՆԵԼ ՎԵՐՋՆԱԿԱՆ ԱՐԴՅՈՒՆՔՆԵՐԸ 🏆'}
                  </span>
                  <ArrowRight className="w-5 h-5 stroke-[3]" />
                </button>
              </div>
            )}
          </div>
        </main>

        {/* Right Column: Millionaire Money Ladder (Desktop) */}
        <aside className="hidden lg:flex lg:col-span-1 bg-[#190061] rounded-3xl border-2 border-[#5d3fd3] shadow-[0_0_25px_rgba(93,63,211,0.35)] flex-col h-[580px] overflow-hidden">
          <div className="p-4 text-center border-b-2 border-[#5d3fd3] bg-[#0c0032]">
            <h4 className="text-[#f2a900] font-black font-cinzel uppercase text-xs tracking-wider flex items-center justify-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#f2a900]" />
              <span>PREMIOS ACUMULADOS</span>
            </h4>
          </div>

          <div className="flex flex-col-reverse flex-1 overflow-y-auto custom-scrollbar p-2 space-y-reverse space-y-1">
            {MONEY_LADDER_30.slice(0, currentQuestions.length)
              .map((step) => {
                const stepIdx = step.level - 1;
                const isCurrent = stepIdx === currentIndex;
                const isAnswered = stepIdx < currentIndex;
                const pastAnswer = userAnswers[stepIdx];

                let rowStyle = 'text-purple-300 hover:bg-[#25008f] opacity-60';
                if (step.safe) {
                  rowStyle = 'text-[#f2a900] font-bold opacity-90';
                }
                if (isAnswered) {
                  if (pastAnswer?.isCorrect) {
                    rowStyle = 'text-emerald-400 font-bold bg-[#0c0032] border border-emerald-500/30 opacity-100';
                  } else {
                    rowStyle = 'text-[#f2a900]/80 font-medium bg-[#0c0032] border border-amber-500/20 opacity-80';
                  }
                }
                if (isCurrent) {
                  rowStyle = 'bg-[#f2a900] text-[#0c0032] font-black shadow-[0_0_12px_#f2a900] rounded-xl scale-[1.02] opacity-100';
                }

                return (
                  <div
                    key={step.level}
                    className={`flex items-center justify-between px-3.5 py-1.5 rounded-lg text-xs font-mono transition ${rowStyle}`}
                  >
                    <span className="w-6 font-bold">{step.level}</span>
                    <span className="flex-1 text-right tracking-wider font-bold">
                      {step.amount}
                    </span>
                    {step.safe && !isCurrent && (
                      <span className="ml-1.5 text-[10px]">🔒</span>
                    )}
                    {isAnswered && pastAnswer?.isCorrect && (
                      <span className="ml-1 text-emerald-400 font-bold">✓</span>
                    )}
                    {isAnswered && !pastAnswer?.isCorrect && (
                      <span className="ml-1 text-rose-400 font-bold">✗</span>
                    )}
                  </div>
                );
              })}
          </div>
        </aside>
      </div>

      {/* Bottom Bar Controls */}
      <footer className="w-full bg-[#0c0032] border-t-2 border-[#5d3fd3] px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-purple-200">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input
                type="checkbox"
                checked={alwaysShowArmenian}
                onChange={(e) => {
                  setAlwaysShowArmenian(e.target.checked);
                  setShowArmenianTranslation(e.target.checked);
                }}
                className="w-4 h-4 rounded text-[#f2a900] bg-[#190061] border-[#5d3fd3] focus:ring-[#f2a900] cursor-pointer"
              />
              <span className="font-armenian font-semibold">Միշտ ցույց տալ հայերեն թարգմանությունը</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowTheoryModal(true)}
              className="text-[#f2a900] hover:text-amber-300 flex items-center gap-1 font-bold cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Անցյալ ժամանակների կանոններ</span>
            </button>
            <span className="text-[#5d3fd3]">|</span>
            <button
              onClick={() => setIsGameStarted(false)}
              className="text-purple-300 hover:text-white cursor-pointer"
            >
              Ելք գլխավոր մենյու
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Ladder Drawer Modal */}
      {showLadderDrawer && (
        <div className="fixed inset-0 z-50 bg-[#0c0032]/85 backdrop-blur-sm flex justify-end">
          <div className="w-80 max-w-full h-full bg-[#190061] border-l-4 border-[#5d3fd3] p-5 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 mb-3 border-b-2 border-[#5d3fd3]">
                <span className="font-cinzel font-black text-[#f2a900] flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#f2a900]" />
                  <span>ՍԱՆԴՈՒՂՔ (LADDER)</span>
                </span>
                <button
                  onClick={() => setShowLadderDrawer(false)}
                  className="w-8 h-8 rounded-full bg-[#0c0032] border border-[#5d3fd3] text-purple-200 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                {MONEY_LADDER_30.slice(0, currentQuestions.length)
                  .slice()
                  .reverse()
                  .map((step) => {
                    const stepIdx = step.level - 1;
                    const isCurrent = stepIdx === currentIndex;
                    const isAnswered = stepIdx < currentIndex;
                    const pastAnswer = userAnswers[stepIdx];

                    let rowStyle = 'text-purple-300';
                    if (step.safe) rowStyle = 'text-[#f2a900] font-bold';
                    if (isAnswered) {
                      rowStyle = pastAnswer?.isCorrect
                        ? 'text-emerald-400 font-bold bg-[#0c0032]'
                        : 'text-[#f2a900] font-medium bg-[#0c0032]';
                    }
                    if (isCurrent) {
                      rowStyle = 'bg-[#f2a900] text-[#0c0032] font-black shadow-[0_0_12px_#f2a900] rounded-lg';
                    }

                    return (
                      <div
                        key={step.level}
                        className={`flex items-center justify-between px-3 py-2 rounded-md text-xs font-mono ${rowStyle}`}
                      >
                        <span>Հարց {step.level}</span>
                        <span className="font-bold">{step.amount}</span>
                      </div>
                    );
                  })}
              </div>
            </div>

            <button
              onClick={() => setShowLadderDrawer(false)}
              className="w-full py-3 mt-4 rounded-full bg-[#0c0032] border-2 border-[#5d3fd3] text-white font-bold text-sm cursor-pointer hover:bg-[#25008f]"
            >
              Փակել
            </button>
          </div>
        </div>
      )}

      {/* Theory Modal */}
      {showTheoryModal && (
        <TheoryModal onClose={() => setShowTheoryModal(false)} />
      )}
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: GRAMMAR THEORY MODAL
// ==========================================
function TheoryModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#0c0032]/90 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#190061] border-2 border-[#5d3fd3] rounded-3xl p-6 shadow-[0_0_30px_rgba(93,63,211,0.6)] flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b-2 border-[#5d3fd3]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-[#f2a900] bg-[#0c0032] text-[#f2a900] flex items-center justify-center shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#f2a900] font-cinzel">
                ԻՍՊԱՆԵՐԵՆԻ ԱՆՑՅԱԼ ԺԱՄԱՆԱԿՆԵՐԻ ՈՒՂԵՑՈՒՅՑ
              </h2>
              <p className="text-xs text-purple-200 font-armenian">
                Pretérito Perfecto • Pretérito Indefinido • Pretérito Imperfecto
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#0c0032] border border-[#5d3fd3] text-purple-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 custom-scrollbar">
          {GRAMMAR_THEORY.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-[#0c0032] border-2 border-[#5d3fd3] text-xs sm:text-sm space-y-2.5 shadow-md"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#f2a900] font-cinzel">{item.titleEs}</h3>
                <span className="text-xs text-purple-200 font-armenian font-semibold">{item.titleHy}</span>
              </div>

              <div className="p-3 rounded-xl bg-[#190061] border border-[#5d3fd3] font-mono text-xs text-[#f2a900]">
                <strong>Կազմությունը՝</strong> {item.structure}
              </div>

              <div>
                <strong className="text-white font-armenian block mb-1">Գործածությունը՝</strong>
                <p className="text-purple-100 font-armenian leading-relaxed">{item.usageHy}</p>
                <p className="text-purple-300 text-xs mt-0.5">{item.usageRu}</p>
              </div>

              <div>
                <strong className="text-[#f2a900] font-armenian block mb-1">Ժամանակային ցուցիչներ (Marcadores)՝</strong>
                <div className="flex flex-wrap gap-1.5">
                  {item.markers.map((m, mIdx) => (
                    <span
                      key={mIdx}
                      className="px-2.5 py-0.5 rounded-full bg-[#190061] text-[#f2a900] border border-[#5d3fd3] text-xs font-semibold"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#190061] border border-[#5d3fd3] text-xs">
                <div className="text-white font-medium">🇪🇸 {item.exampleEs}</div>
                <div className="text-purple-200 font-armenian mt-0.5">🇦🇲 {item.exampleHy}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t-2 border-[#5d3fd3] flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 rounded-full bg-[#f2a900] hover:bg-amber-400 text-[#0c0032] font-black text-sm transition cursor-pointer shadow-[0_0_15px_#f2a900]"
          >
            Հասկացա (Cerrar)
          </button>
        </div>
      </div>
    </div>
  );
}
