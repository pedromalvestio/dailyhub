import React, { useState } from 'react';
import { 
  Check, 
  Copy, 
  FileText, 
  RotateCcw, 
  X, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  MessageSquare
} from 'lucide-react';
import { useDailyStore } from '../store/useDailyStore';
import { 
  formatHumanTime, 
  generateTeamsMarkdown, 
  getFormattedCurrentDate 
} from '../utils/formatters';

export const PostDailyModal: React.FC = () => {
  const {
    showReportModal,
    setShowReportModal,
    resetDaily,
    totalDurationSeconds,
    participantStates,
    getActiveSquad,
  } = useDailyStore();

  const [copied, setCopied] = useState(false);

  if (!showReportModal) return null;

  const squad = getActiveSquad();

  // Spoken participants
  const spokenParticipants = squad.participants
    .filter((p) => participantStates[p.id]?.status === 'finished')
    .map((p) => ({
      name: p.name,
      role: p.role,
      isMandatory: p.isMandatory,
      timeSpentSeconds: participantStates[p.id]?.timeSpentSeconds || 0,
      avatarColor: p.avatarColor,
      initials: p.initials,
    }));

  // Absent participants
  const absentParticipants = squad.participants
    .filter(
      (p) =>
        participantStates[p.id]?.status === 'absent' ||
        participantStates[p.id]?.status === 'pending'
    )
    .map((p) => ({
      name: p.name,
      role: p.role,
      isMandatory: p.isMandatory,
    }));

  // Generate Teams markdown string
  const markdownReport = generateTeamsMarkdown({
    squadName: squad.name,
    totalDurationSeconds,
    spokenParticipants,
    absentParticipants,
  });

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const handleNewDaily = () => {
    setShowReportModal(false);
    resetDaily();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md max-h-[90vh] rounded-2xl bg-zinc-900 border border-zinc-700/80 shadow-2xl flex flex-col overflow-hidden text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-850/80">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-teams-blue/20 text-teams-light border border-teams-blue/40">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                Relatório da Daily Scrum
              </h2>
              <span className="text-[11px] text-zinc-400">
                {squad.name} • {getFormattedCurrentDate()}
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowReportModal(false)}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Key Metrics Pill */}
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-zinc-800/60 border border-zinc-700/60">
              <Clock className="w-4 h-4 text-zinc-400 mb-1" />
              <span className="text-[10px] text-zinc-400">Duração Total</span>
              <span className="text-sm font-bold font-mono text-zinc-100">
                {formatHumanTime(totalDurationSeconds)}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mb-1" />
              <span className="text-[10px] text-emerald-300">Presentes</span>
              <span className="text-sm font-bold font-mono text-emerald-400">
                {spokenParticipants.length}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-rose-950/20 border border-rose-500/30">
              <AlertTriangle className="w-4 h-4 text-rose-400 mb-1" />
              <span className="text-[10px] text-rose-300">Ausentes</span>
              <span className="text-sm font-bold font-mono text-rose-400">
                {absentParticipants.length}
              </span>
            </div>
          </div>

          {/* Spoken List */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-300 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Updates Realizados ({spokenParticipants.length})
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {spokenParticipants.length === 0 ? (
                <div className="text-xs text-zinc-500 italic p-2 bg-zinc-800/30 rounded-lg">
                  Nenhum participante concluiu a fala.
                </div>
              ) : (
                spokenParticipants.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/50 border border-zinc-700/40 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[9px] text-white"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.initials}
                      </div>
                      <span className="font-medium text-zinc-200">{p.name}</span>
                    </div>
                    <span className="font-mono text-zinc-400 font-medium">
                      {formatHumanTime(p.timeSpentSeconds)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Absent List */}
          {absentParticipants.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-zinc-300 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                Ausências Registradas ({absentParticipants.length})
              </h4>
              <div className="space-y-1.5">
                {absentParticipants.map((a, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-rose-950/20 border border-rose-500/30 text-xs"
                  >
                    <span className="text-zinc-200">{a.name}</span>
                    {a.isMandatory ? (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-rose-500/30 text-rose-300 border border-rose-500/40">
                        Obrigatório ⚠️
                      </span>
                    ) : (
                      <span className="text-[10px] text-zinc-400">Opcional</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Markdown Preview Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-teams-light" />
                Pré-visualização para o Teams
              </span>
            </div>
            <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">
              {markdownReport}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-zinc-850/90 border-t border-zinc-800 flex items-center justify-between gap-2">
          <button
            onClick={handleNewDaily}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nova Daily
          </button>

          <button
            onClick={handleCopyMarkdown}
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-teams-blue hover:bg-teams-light text-white shadow-lg shadow-indigo-950 transition active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Copiado para a área de transferência!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copiar para o Teams (Markdown)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
