import React from 'react';
import { 
  Minimize2, 
  Maximize2, 
  Volume2, 
  VolumeX, 
  Users, 
  Sparkles,
  Radio
} from 'lucide-react';
import { useDailyStore } from '../store/useDailyStore';

export const Header: React.FC = () => {
  const {
    squads,
    selectedSquadId,
    selectSquad,
    meetingStatus,
    isCompactMode,
    toggleCompactMode,
    soundEnabled,
    toggleSound,
    setShowSquadModal,
    setShowTeamsSyncModal,
  } = useDailyStore();


  return (
    <header 
      data-tauri-drag-region
      className="flex items-center justify-between pl-[76px] pr-3 py-2 min-h-[38px] border-b border-zinc-800/80 bg-zinc-900/95 backdrop-blur select-none cursor-grab active:cursor-grabbing"
    >
      {/* Left: App Branding & Status */}
      <div className="flex items-center gap-2 pointer-events-none" data-tauri-drag-region>
        <div className="relative flex items-center justify-center w-6 h-6 rounded-md bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
          <Sparkles className="w-3.5 h-3.5" />
          {meetingStatus === 'running' && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-wide text-zinc-100 flex items-center gap-1.5">
            DailyHub
            {meetingStatus === 'running' && (
              <span className="text-[9px] font-semibold tracking-wider uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                LIVE
              </span>
            )}
            {meetingStatus === 'paused' && (
              <span className="text-[9px] font-semibold tracking-wider uppercase px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                PAUSADO
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Center: Squad quick selector (only in expanded mode) */}
      {!isCompactMode && (
        <div className="flex items-center gap-1" data-tauri-drag-region="false">
          <select
            value={selectedSquadId}
            onChange={(e) => selectSquad(e.target.value)}
            disabled={meetingStatus === 'running' || meetingStatus === 'paused'}
            className="text-xs bg-zinc-800/90 hover:bg-zinc-700/80 text-zinc-300 rounded px-2 py-1 border border-zinc-700/60 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 cursor-pointer max-w-[130px] truncate"
            title="Selecionar Squad"
          >
            {squads.map((sq) => (
              <option key={sq.id} value={sq.id}>
                {sq.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowSquadModal(true)}
            className="p-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
            title="Gerenciar Squads e Membros"
          >
            <Users className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowTeamsSyncModal(true)}
            className="p-1 rounded text-teams-light hover:text-white hover:bg-teams-blue/30 transition"
            title="Sincronizar Participantes do Teams (macOS Nativo)"
          >
            <Radio className="w-3.5 h-3.5 text-teams-light animate-pulse" />
          </button>
        </div>
      )}

      {/* Right: Window & UI Controls */}
      <div className="flex items-center gap-1" data-tauri-drag-region="false">
        {/* Sound toggle */}
        <button
          onClick={toggleSound}
          className={`p-1 rounded transition ${
            soundEnabled
              ? 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              : 'text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800'
          }`}
          title={soundEnabled ? 'Silenciar avisos sonoros' : 'Ativar avisos sonoros'}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Compact / Expand Toggle */}
        <button
          onClick={toggleCompactMode}
          className="p-1 rounded text-zinc-400 hover:text-indigo-300 hover:bg-zinc-800 transition"
          title={isCompactMode ? 'Modo Expandido (Gestor)' : 'Modo Compacto (Mini-Widget)'}
        >
          {isCompactMode ? (
            <Maximize2 className="w-3.5 h-3.5" />
          ) : (
            <Minimize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </header>
  );
};
