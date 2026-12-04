import React from 'react';
import { 
  ChevronRight, 
  UserX, 
  Maximize2, 
  Play, 
  Dices,
  AlertCircle
} from 'lucide-react';
import { useDailyStore } from '../store/useDailyStore';
import { formatTime } from '../utils/formatters';

export const CompactWidget: React.FC = () => {
  const {
    meetingStatus,
    startDaily,
    nextParticipant,
    markAbsent,
    currentSpeakerId,
    remainingSpeakerSeconds,
    maxSpeakerSeconds,
    order,
    participantStates,
    getActiveSquad,
    setCompactMode,
    spinRoulette,
  } = useDailyStore();

  const squad = getActiveSquad();
  const currentSpeaker = squad.participants.find((p) => p.id === currentSpeakerId);

  // Remaining participants count
  const remainingCount = order.filter(
    (id) => participantStates[id]?.status === 'pending'
  ).length;

  const totalCount = squad.participants.length;

  // Visual status calculation for timer ring/bar
  const isTimeCritical = remainingSpeakerSeconds <= 15 && remainingSpeakerSeconds > 0;
  const isTimeOver = remainingSpeakerSeconds <= 0;
  const timerPercentage = Math.max(
    0,
    Math.min(100, (remainingSpeakerSeconds / maxSpeakerSeconds) * 100)
  );

  return (
    <div className="flex flex-col p-3 bg-zinc-900/95 text-zinc-100 select-none">
      {/* If meeting not running */}
      {meetingStatus !== 'running' && meetingStatus !== 'paused' ? (
        <div className="flex flex-col items-center justify-center py-2 text-center">
          <div className="text-xs text-zinc-400 mb-2">
            Squad: <span className="font-semibold text-zinc-200">{squad.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={startDaily}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950 transition active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Iniciar Daily
            </button>
            <button
              onClick={() => setCompactMode(false)}
              className="p-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
              title="Expandir Gestor"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : currentSpeaker ? (
        /* Active Speaker Card */
        <div className="flex flex-col gap-2">
          {/* Top Row: Speaker Info & Countdown Timer */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Speaker Avatar */}
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-md shrink-0 ring-2 ring-emerald-500/50"
                style={{ backgroundColor: currentSpeaker.avatarColor }}
              >
                {currentSpeaker.initials}
              </div>

              {/* Name & Role */}
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm text-zinc-100 truncate">
                    {currentSpeaker.name}
                  </span>
                  {currentSpeaker.isMandatory && (
                    <span
                      title="Presença Obrigatória"
                      className="px-1 py-0.2 text-[9px] font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30"
                    >
                      Obrigatorio
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-zinc-400 truncate">
                  {currentSpeaker.role}
                </span>
              </div>
            </div>

            {/* Countdown Badge */}
            <div
              className={`flex flex-col items-end shrink-0 px-2.5 py-1 rounded-lg border font-mono ${
                isTimeOver
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse'
                  : isTimeCritical
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                  : 'bg-zinc-800/90 text-emerald-400 border-zinc-700/60'
              }`}
            >
              <span className="text-base font-extrabold tracking-tight leading-none">
                {isTimeOver ? `-${formatTime(Math.abs(remainingSpeakerSeconds))}` : formatTime(remainingSpeakerSeconds)}
              </span>
              <span className="text-[9px] text-zinc-400 font-sans uppercase font-medium">
                {isTimeOver ? 'Tempo esgotado' : 'Restante'}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isTimeOver
                  ? 'bg-rose-500 w-full'
                  : isTimeCritical
                  ? 'bg-amber-400'
                  : 'bg-emerald-500'
              }`}
              style={{ width: isTimeOver ? '100%' : `${timerPercentage}%` }}
            />
          </div>

          {/* Bottom Action Row */}
          <div className="flex items-center justify-between pt-1">
            {/* Status indicator: X/Y restantes */}
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span className="font-medium text-zinc-300">
                {remainingCount} / {totalCount} restantes
              </span>
            </div>

            {/* Actions: Ausente, Roleta, Próximo */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => markAbsent(currentSpeaker.id)}
                className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-md transition"
                title="Marcar como Ausente"
              >
                <UserX className="w-4 h-4" />
              </button>

              {remainingCount > 1 && (
                <button
                  onClick={spinRoulette}
                  className="p-1.5 text-zinc-400 hover:text-indigo-300 hover:bg-indigo-950/30 rounded-md transition"
                  title="Sortear Próximo (Roleta)"
                >
                  <Dices className="w-4 h-4 text-indigo-400" />
                </button>
              )}

              <button
                onClick={nextParticipant}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950 transition active:scale-95"
                title="Avançar para o próximo participante (Espaço / Enter)"
              >
                <span>Próximo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Daily finished or empty */
        <div className="flex items-center justify-between py-2 text-xs text-zinc-300">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <AlertCircle className="w-4 h-4" />
            <span>Todos os participantes falaram!</span>
          </div>
          <button
            onClick={() => setCompactMode(false)}
            className="text-xs px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
          >
            Ver Relatório
          </button>
        </div>
      )}
    </div>
  );
};
