import React, { useState } from 'react';
import { 
  Radio, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Play,
  Users
} from 'lucide-react';
import { useTeamsBridge } from '../hooks/useTeamsBridge';
import { useDailyStore } from '../store/useDailyStore';

export const TeamsBridgeIndicator: React.FC = () => {
  const { isConnected, lastEvent, simulateSpeaker, autoAdvanceEnabled, setAutoAdvanceEnabled } = useTeamsBridge();
  const [showDrawer, setShowDrawer] = useState(false);
  const squad = useDailyStore((s) => s.getActiveSquad());
  const meetingStatus = useDailyStore((s) => s.meetingStatus);
  const setShowTeamsSyncModal = useDailyStore((s) => s.setShowTeamsSyncModal);

  return (
    <div className="relative">
      {/* Indicator Pill */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setShowDrawer((prev) => !prev)}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white hover:border-zinc-700 transition"
          title="Clique para abrir opções de simulação do Microsoft Teams"
        >
          <span className="relative flex h-2 w-2">
            {isConnected ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teams-blue"></span>
            )}
          </span>
          <span className="font-medium text-teams-light">Teams Bridge</span>
          {showDrawer ? (
            <ChevronDown className="w-3 h-3 text-zinc-500" />
          ) : (
            <ChevronUp className="w-3 h-3 text-zinc-500" />
          )}
        </button>
      </div>

      {/* Popover / Drawer for Testing Teams Integration */}
      {showDrawer && (
        <div className="absolute bottom-9 left-0 w-72 p-3 bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl text-xs z-50 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-800">
            <span className="font-bold text-zinc-200 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-teams-light" />
              Integração Microsoft Teams
            </span>
            <span className="text-[10px] text-zinc-400">
              {isConnected ? 'Daemon Conectado' : 'Aguardando Eventos'}
            </span>
          </div>

          <p className="text-[11px] text-zinc-400 mb-2 leading-relaxed">
            Arquitetura desacoplada via <code className="text-zinc-300">useTeamsBridge.ts</code>. Permite avançar o orador automaticamente ao detectar voz.
          </p>

          {/* Button to open native scanner */}
          <button
            onClick={() => {
              setShowDrawer(false);
              setShowTeamsSyncModal(true);
            }}
            className="w-full mb-2.5 py-1.5 px-2 rounded-lg bg-teams-blue hover:bg-teams-light text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition shadow"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Ler Participantes do Teams (macOS)</span>
          </button>

          {/* Auto advance toggle */}
          <label className="flex items-center justify-between p-1.5 mb-2 rounded bg-zinc-800/60 cursor-pointer">
            <span className="text-[11px] text-zinc-300">Auto-avançar por detecção de voz</span>
            <input
              type="checkbox"
              checked={autoAdvanceEnabled}
              onChange={(e) => setAutoAdvanceEnabled(e.target.checked)}
              className="rounded bg-zinc-700 border-zinc-600 text-indigo-500 focus:ring-0 cursor-pointer"
            />
          </label>

          {/* Simulate speech buttons */}
          <div className="mt-2">
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1">
              Simular voz ativa (Clique para testar):
            </span>
            <div className="grid grid-cols-2 gap-1 max-h-28 overflow-y-auto">
              {squad.participants.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    simulateSpeaker(p.name);
                    if (meetingStatus !== 'running') {
                      alert('Inicie a Daily para ver o auto-avanço em ação!');
                    }
                  }}
                  className="flex items-center gap-1 p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 truncate transition text-left"
                >
                  <Play className="w-2.5 h-2.5 text-emerald-400 shrink-0 fill-current" />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Last event received */}
          {lastEvent && (
            <div className="mt-2 pt-2 border-t border-zinc-800 text-[10px] text-zinc-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">
                Último: {lastEvent.type} {lastEvent.participantName ? `(${lastEvent.participantName})` : ''}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
