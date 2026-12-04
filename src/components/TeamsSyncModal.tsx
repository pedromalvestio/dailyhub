import React, { useState, useEffect } from 'react';
import { 
  Radio, 
  RotateCw, 
  Users, 
  Plus, 
  Check, 
  X, 
  AlertCircle,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { useTeamsNativeReader } from '../hooks/useTeamsNativeReader';
import { useDailyStore } from '../store/useDailyStore';

interface TeamsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeamsSyncModal: React.FC<TeamsSyncModalProps> = ({ isOpen, onClose }) => {
  const {
    isScanning,
    lastScanResult,
    autoSyncInterval,
    setAutoSyncInterval,
    scanTeams,
    importIntoActiveSquad,
    createNewSquadFromTeams,
  } = useTeamsNativeReader();

  const getActiveSquad = useDailyStore((s) => s.getActiveSquad);
  const activeSquad = getActiveSquad();

  const [notification, setNotification] = useState<string | null>(null);
  const [newSquadTitle, setNewSquadTitle] = useState('');
  const [showNewSquadInput, setShowNewSquadInput] = useState(false);

  // Trigger scan upon opening modal
  useEffect(() => {
    if (isOpen) {
      scanTeams();
    }
  }, [isOpen, scanTeams]);

  if (!isOpen) return null;

  const detectedNames = lastScanResult?.rawNames || [];

  const handleImportCurrent = () => {
    if (detectedNames.length === 0) return;
    const added = importIntoActiveSquad(detectedNames);
    setNotification(`${added} novo(s) participante(s) adicionado(s) à squad "${activeSquad.name}"!`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSquadTitle.trim() || lastScanResult?.meetingTitle || 'Squad Teams Daily';
    createNewSquadFromTeams(name, detectedNames);
    setShowNewSquadInput(false);
    setNewSquadTitle('');
    setNotification(`Nova Squad "${name}" criada com sucesso!`);
    setTimeout(() => {
      setNotification(null);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md max-h-[88vh] rounded-2xl bg-zinc-900 border border-zinc-700/80 shadow-2xl flex flex-col overflow-hidden text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-850/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teams-blue/20 text-teams-light border border-teams-blue/40 shadow-sm">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
                Leitor Nativo Teams (macOS)
                <span className="text-[9px] font-semibold tracking-wider uppercase px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  NATIVO
                </span>
              </h2>
              <span className="text-[11px] text-zinc-400">
                Lê reuniões e participantes do app Desktop
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-950/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              {lastScanResult?.appFound ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              )}
            </span>
            <span className="text-zinc-300 font-medium">
              {lastScanResult?.appFound ? 'Teams detectado no Mac' : 'Teams não encontrado'}
            </span>
          </div>

          <button
            onClick={() => scanTeams()}
            disabled={isScanning}
            className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 transition active:scale-95 disabled:opacity-50"
            title="Escanear novamente"
          >
            <RotateCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Lendo...' : 'Atualizar'}</span>
          </button>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div className="m-3 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{notification}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Active Meeting Title Box */}
          {lastScanResult?.meetingTitle && (
            <div className="p-3 rounded-xl bg-zinc-850/60 border border-zinc-800 flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">
                  Reunião / Janela Ativa:
                </span>
                <span className="text-xs font-bold text-teams-light">
                  {lastScanResult.meetingTitle}
                </span>
              </div>
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
          )}

          {/* Participants Found */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                Participantes Detectados ({detectedNames.length})
              </span>

              {/* Auto sync switch */}
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncInterval}
                  onChange={(e) => setAutoSyncInterval(e.target.checked)}
                  className="rounded bg-zinc-800 border-zinc-700 text-indigo-600 focus:ring-0 cursor-pointer"
                />
                <span>Auto-sincronizar (10s)</span>
              </label>
            </div>

            {detectedNames.length === 0 ? (
              <div className="p-4 rounded-xl bg-zinc-850/40 border border-zinc-800 text-center space-y-2">
                <AlertCircle className="w-6 h-6 text-amber-400 mx-auto" />
                <p className="text-xs text-zinc-300 font-medium">
                  Nenhum participante lido no momento.
                </p>
                {lastScanResult?.message && (
                  <p className="text-[11px] text-amber-300 leading-relaxed max-w-xs mx-auto">
                    {lastScanResult.message}
                  </p>
                )}
                <p className="text-[11px] text-zinc-500 leading-relaxed max-w-xs mx-auto">
                  Para o Teams expor os nomes para a API nativa do macOS, certifique-se de estar com a <strong>chamada aberta</strong> ou com o painel de <strong>"Pessoas / Participantes"</strong> visível no Teams.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {detectedNames.map((name, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/50 border border-zinc-700/40 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-teams-blue flex items-center justify-center font-bold text-[10px] text-white">
                        {name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-medium text-zinc-200">{name}</span>
                    </div>

                    <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Pronto
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New Squad Input */}
          {showNewSquadInput && (
            <form onSubmit={handleCreateSquad} className="p-3 rounded-xl bg-zinc-850/80 border border-zinc-700 space-y-2">
              <span className="text-xs font-semibold text-zinc-200 block">
                Nome da Nova Squad:
              </span>
              <input
                type="text"
                value={newSquadTitle}
                onChange={(e) => setNewSquadTitle(e.target.value)}
                placeholder="ex: Daily Scrum - Time Core"
                className="w-full text-xs px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                required
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewSquadInput(false)}
                  className="px-2.5 py-1 text-xs rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Salvar e Usar Squad
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-zinc-850/90 border-t border-zinc-800 flex items-center justify-between gap-2">
          <button
            onClick={() => setShowNewSquadInput(true)}
            disabled={detectedNames.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-50 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Criar Nova Squad
          </button>

          <button
            onClick={handleImportCurrent}
            disabled={detectedNames.length === 0}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-teams-blue hover:bg-teams-light text-white shadow-md shadow-indigo-950 disabled:opacity-50 transition active:scale-95"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Adicionar à Squad Atual ({activeSquad.name})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
