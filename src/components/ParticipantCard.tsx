import React from 'react';
import { 
  Mic, 
  Check, 
  UserX, 
  Clock, 
  Play
} from 'lucide-react';
import { Participant, ParticipantSessionState } from '../types';
import { useDailyStore } from '../store/useDailyStore';
import { formatHumanTime, formatTime } from '../utils/formatters';

interface ParticipantCardProps {
  participant: Participant;
  session: ParticipantSessionState;
  index: number;
}

export const ParticipantCard: React.FC<ParticipantCardProps> = ({
  participant,
  session,
  index,
}) => {
  const {
    meetingStatus,
    jumpToSpeaker,
    markAbsent,
    remainingSpeakerSeconds,
    currentSpeakerId,
  } = useDailyStore();

  const isCurrentSpeaker = currentSpeakerId === participant.id;

  const isTimeCritical = isCurrentSpeaker && remainingSpeakerSeconds <= 15 && remainingSpeakerSeconds > 0;
  const isTimeOver = isCurrentSpeaker && remainingSpeakerSeconds <= 0;

  return (
    <div
      className={`group relative flex items-center justify-between p-2.5 rounded-xl border transition-all ${
        isCurrentSpeaker
          ? 'bg-zinc-800/90 border-emerald-500/50 shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-500/30'
          : session.status === 'finished'
          ? 'bg-zinc-900/60 border-zinc-800/60 opacity-80'
          : session.status === 'absent'
          ? 'bg-rose-950/10 border-rose-900/30 opacity-60'
          : 'bg-zinc-850/60 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-800/50'
      }`}
    >
      {/* Left: Index, Avatar & Info */}
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Order index */}
        <span className="text-[10px] font-mono text-zinc-500 w-3 text-center">
          {index}
        </span>

        {/* Avatar */}
        <div
          className={`relative w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 ${
            isCurrentSpeaker ? 'ring-2 ring-emerald-400' : ''
          }`}
          style={{ backgroundColor: participant.avatarColor }}
        >
          {participant.initials}
          {isCurrentSpeaker && (
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-zinc-900 flex items-center justify-center">
              <Mic className="w-2 h-2 text-white" />
            </span>
          )}
        </div>

        {/* Name and Role */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-semibold text-xs truncate ${
                isCurrentSpeaker ? 'text-emerald-300' : 'text-zinc-200'
              }`}
            >
              {participant.name}
            </span>
            {participant.isMandatory && (
              <span
                title="Presença Obrigatória"
                className="px-1 py-0.2 text-[8px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30"
              >
                OBR
              </span>
            )}
          </div>
          <span className="text-[10px] text-zinc-400 truncate">
            {participant.role}
          </span>
        </div>
      </div>

      {/* Right: Status badge & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Live speaker countdown */}
        {isCurrentSpeaker && (
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold ${
              isTimeOver
                ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                : isTimeCritical
                ? 'bg-amber-500/20 text-amber-300 animate-pulse'
                : 'bg-emerald-500/20 text-emerald-400'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>
              {isTimeOver
                ? `-${formatTime(Math.abs(remainingSpeakerSeconds))}`
                : formatTime(remainingSpeakerSeconds)}
            </span>
          </div>
        )}

        {/* Finished status with actual time spent */}
        {session.status === 'finished' && !isCurrentSpeaker && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-300 font-mono">
            <Check className="w-3 h-3 text-emerald-400" />
            <span>{formatHumanTime(session.timeSpentSeconds)}</span>
          </div>
        )}

        {/* Absent status */}
        {session.status === 'absent' && (
          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[10px] font-medium border border-rose-500/30">
            Ausente
          </span>
        )}

        {/* Pending status badge */}
        {session.status === 'pending' && !isCurrentSpeaker && (
          <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px]">
            Na fila
          </span>
        )}

        {/* Action Controls on hover / meeting active */}
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
          {session.status !== 'speaking' && meetingStatus === 'running' && (
            <button
              onClick={() => jumpToSpeaker(participant.id)}
              className="p-1 rounded text-zinc-400 hover:text-emerald-400 hover:bg-emerald-950/30 transition"
              title="Passar a palavra para este participante"
            >
              <Play className="w-3 h-3 fill-current" />
            </button>
          )}

          {session.status !== 'absent' && session.status !== 'finished' && (
            <button
              onClick={() => markAbsent(participant.id)}
              className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 transition"
              title="Marcar como Ausente"
            >
              <UserX className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
