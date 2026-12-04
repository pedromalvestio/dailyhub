import React from 'react';
import { 
  Play, 
  Pause, 
  CheckCircle2, 
  Dices, 
  RotateCcw, 
  FileText,
  Clock,
  Sparkles,
  ChevronRight,
  UserX
} from 'lucide-react';
import { useDailyStore } from '../store/useDailyStore';
import { ParticipantCard } from './ParticipantCard';
import { formatTime } from '../utils/formatters';
import { TeamsBridgeIndicator } from './TeamsBridgeIndicator';

export const ExpandedManager: React.FC = () => {
  const {
    meetingStatus,
    startDaily,
    pauseDaily,
    resumeDaily,
    nextParticipant,
    finishDaily,
    resetDaily,
    spinRoulette,
    maxSpeakerSeconds,
    setMaxSpeakerSeconds,
    totalDurationSeconds,
    order,
    participantStates,
    getActiveSquad,
    setShowReportModal,
  } = useDailyStore();

  const squad = getActiveSquad();

  // Statistics
  const finishedCount = order.filter(
    (id) => participantStates[id]?.status === 'finished'
  ).length;
  const absentCount = order.filter(
    (id) => participantStates[id]?.status === 'absent'
  ).length;
  const pendingCount = order.filter(
    (id) => participantStates[id]?.status === 'pending'
  ).length;

  return (
    <div className="flex flex-col h-full bg-zinc-900/95 text-zinc-100 overflow-hidden select-none">
      {/* Top Controls Bar */}
      <div className="p-3 bg-zinc-850/90 border-b border-zinc-800 flex flex-col gap-2.5 shrink-0">
        <div className="flex items-center justify-between">
          {/* Left: Meeting Primary Action */}
          <div className="flex items-center gap-2">
            {meetingStatus === 'idle' && (
              <button
                onClick={startDaily}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950 transition active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Iniciar Daily
              </button>
            )}

            {meetingStatus === 'running' && (
              <>
                <button
                  onClick={pauseDaily}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white shadow transition active:scale-95"
                  title="Pausar reunião"
                >
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  Pausar
                </button>

                <button
                  onClick={nextParticipant}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950 transition active:scale-95"
                  title="Avançar para próximo participante (Espaço ou Enter)"
                >
                  <span>Próximo</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={spinRoulette}
                  disabled={pendingCount < 1}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-indigo-300 border border-indigo-500/20 disabled:opacity-40 transition active:scale-95"
                  title="Sortear próximo na roleta"
                >
                  <Dices className="w-3.5 h-3.5 text-indigo-400" />
                  Roleta
                </button>
              </>
            )}

            {meetingStatus === 'paused' && (
              <button
                onClick={resumeDaily}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow transition active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Retomar
              </button>
            )}

            {meetingStatus === 'finished' && (
              <button
                onClick={() => setShowReportModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teams-blue hover:bg-teams-light text-white shadow transition"
              >
                <FileText className="w-3.5 h-3.5" />
                Ver Relatório
              </button>
            )}
          </div>

          {/* Right: Total Meeting Time */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800/80 border border-zinc-700/60 font-mono text-xs">
              <Clock className="w-3 h-3 text-zinc-400" />
              <span className="text-zinc-200 font-semibold">{formatTime(totalDurationSeconds)}</span>
            </div>

            {meetingStatus !== 'idle' && (
              <button
                onClick={resetDaily}
                className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded transition"
                title="Reiniciar sessão da Daily"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sub-bar: Timer Config & Status Counters */}
        <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800/70">
          {/* Speaker Limit Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-400">Tempo/pessoa:</span>
            <div className="flex rounded bg-zinc-800 p-0.5 border border-zinc-700/60">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  onClick={() => setMaxSpeakerSeconds(sec)}
                  className={`px-1.5 py-0.5 text-[10px] font-semibold rounded transition ${
                    maxSpeakerSeconds === sec
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Mini counters */}
          <div className="flex items-center gap-2 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400" title="Falou">
              <CheckCircle2 className="w-3 h-3" /> {finishedCount}
            </span>
            <span className="flex items-center gap-1 text-amber-400" title="Pendente">
              <Sparkles className="w-3 h-3" /> {pendingCount}
            </span>
            {absentCount > 0 && (
              <span className="flex items-center gap-1 text-rose-400" title="Ausente">
                <UserX className="w-3 h-3" /> {absentCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Participants Scrollable List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <div className="text-[11px] font-semibold tracking-wider uppercase text-zinc-400 px-1 flex items-center justify-between">
          <span>Ordem de Fala ({squad.participants.length} participantes)</span>
          {meetingStatus === 'running' && (
            <span className="text-zinc-500 text-[10px] lowercase">
              atalho: [espaço] para próximo
            </span>
          )}
        </div>

        {squad.participants.map((participant, index) => {
          const session = participantStates[participant.id] || {
            status: 'pending',
            timeSpentSeconds: 0,
          };
          return (
            <ParticipantCard
              key={participant.id}
              participant={participant}
              session={session}
              index={index + 1}
            />
          );
        })}
      </div>

      {/* Bottom Footer: Teams Bridge Integration & Finalize */}
      <div className="p-2.5 bg-zinc-950/80 border-t border-zinc-800/80 flex items-center justify-between gap-2 shrink-0">
        <TeamsBridgeIndicator />

        {meetingStatus === 'running' && (
          <button
            onClick={finishDaily}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700/60 transition"
          >
            Finalizar Daily
          </button>
        )}
      </div>
    </div>
  );
};
