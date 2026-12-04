import React, { useState, useEffect } from 'react';
import { Dices, Sparkles, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useDailyStore } from '../store/useDailyStore';
import { Participant } from '../types';

export const RouletteModal: React.FC = () => {
  const {
    isRouletteOpen,
    setIsRouletteOpen,
    applyRouletteWinner,
    getActiveSquad,
    participantStates,
  } = useDailyStore();

  const squad = getActiveSquad();
  const pendingParticipants = squad.participants.filter(
    (p) => participantStates[p.id]?.status === 'pending'
  );

  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winner, setWinner] = useState<Participant | null>(null);

  useEffect(() => {
    if (isRouletteOpen && pendingParticipants.length > 0) {
      startSpinAnimation();
    }
  }, [isRouletteOpen]);

  const startSpinAnimation = () => {
    if (pendingParticipants.length === 0) return;

    setIsSpinning(true);
    setWinner(null);

    let speed = 60; // ms
    let iterations = 0;
    const maxIterations = 25 + Math.floor(Math.random() * 10);
    const targetWinnerIndex = Math.floor(Math.random() * pendingParticipants.length);

    const spin = () => {
      iterations++;
      setHighlightedIndex((prev) => (prev + 1) % pendingParticipants.length);

      if (iterations < maxIterations) {
        speed = Math.floor(speed * 1.08); // gradually slow down
        setTimeout(spin, speed);
      } else {
        // Stop at winner
        setHighlightedIndex(targetWinnerIndex);
        const luckyParticipant = pendingParticipants[targetWinnerIndex];
        setWinner(luckyParticipant);
        setIsSpinning(false);

        // Trigger confetti!
        try {
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {
          // Fallback if canvas confetti isn't supported
        }
      }
    };

    setTimeout(spin, speed);
  };

  if (!isRouletteOpen) return null;

  const currentDisplay = winner || pendingParticipants[highlightedIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-700/80 p-5 shadow-2xl flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 mb-3 shadow-inner">
          <Dices className={`w-6 h-6 ${isSpinning ? 'animate-spin-slow' : ''}`} />
        </div>

        <h3 className="text-base font-bold text-zinc-100 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-400" />
          Roleta da Daily
        </h3>
        <p className="text-xs text-zinc-400 mt-1 mb-4">
          {isSpinning
            ? 'Sorteando o próximo a falar...'
            : 'Sorteado com sucesso! Ordem justa e aleatória.'}
        </p>

        {/* Highlighted Participant Box */}
        {currentDisplay && (
          <div
            className={`w-full py-4 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${
              winner
                ? 'bg-indigo-950/40 border-indigo-500/60 ring-2 ring-indigo-400/50 scale-105 shadow-xl'
                : 'bg-zinc-800/80 border-zinc-700'
            }`}
          >
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg text-white shadow-lg mb-2 ring-2 ring-white/20"
              style={{ backgroundColor: currentDisplay.avatarColor }}
            >
              {currentDisplay.initials}
            </div>
            <span className="text-base font-bold text-zinc-100">
              {currentDisplay.name}
            </span>
            <span className="text-xs text-zinc-400 mt-0.5">
              {currentDisplay.role}
            </span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center gap-2 mt-5 w-full">
          <button
            onClick={() => setIsRouletteOpen(false)}
            disabled={isSpinning}
            className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-50 transition"
          >
            Cancelar
          </button>

          {!isSpinning && winner ? (
            <button
              onClick={() => applyRouletteWinner(winner.id)}
              className="flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-950 flex items-center justify-center gap-1 transition"
            >
              <Check className="w-4 h-4" />
              Confirmar
            </button>
          ) : (
            <button
              onClick={startSpinAnimation}
              disabled={isSpinning}
              className="flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition"
            >
              {isSpinning ? 'Girando...' : 'Girar Novamente'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
