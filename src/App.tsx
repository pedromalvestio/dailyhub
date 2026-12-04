import React, { useEffect } from 'react';
import { useDailyStore } from './store/useDailyStore';
import { Header } from './components/Header';
import { CompactWidget } from './components/CompactWidget';
import { ExpandedManager } from './components/ExpandedManager';
import { RouletteModal } from './components/RouletteModal';
import { PostDailyModal } from './components/PostDailyModal';
import { SquadManagerModal } from './components/SquadManagerModal';
import { TeamsSyncModal } from './components/TeamsSyncModal';

export const App: React.FC = () => {
  const {
    meetingStatus,
    isCompactMode,
    tick,
    nextParticipant,
    showReportModal,
    showSquadModal,
    showTeamsSyncModal,
    setShowTeamsSyncModal,
    isRouletteOpen,
  } = useDailyStore();

  // Master Timer Tick: runs every 1 second when meeting is running
  useEffect(() => {
    if (meetingStatus !== 'running') return;

    const intervalId = setInterval(() => {
      tick();
    }, 1000);

    return () => clearInterval(intervalId);
  }, [meetingStatus, tick]);

  // Global Keyboard Shortcuts (Space / Enter to advance speaker)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input, textarea or select
      const activeEl = document.activeElement;
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;

      if (isInput) return;

      // Don't trigger if any modal is active
      if (showReportModal || showSquadModal || showTeamsSyncModal || isRouletteOpen) return;

      if ((e.code === 'Space' || e.key === 'Enter') && meetingStatus === 'running') {
        e.preventDefault();
        nextParticipant();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [meetingStatus, nextParticipant, showReportModal, showSquadModal, isRouletteOpen]);

  return (
    <div className="w-screen h-screen bg-zinc-900 flex flex-col justify-start">
      {/* Janela nativa do macOS (barra de título em modo Overlay) */}
      <main className="w-full h-full flex flex-col overflow-hidden overlay-surface">
        {/* Top Frameless Header & Drag Handle */}
        <Header />

        {/* Dynamic View: Compact Mini-Widget vs Expanded Manager */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {isCompactMode ? <CompactWidget /> : <ExpandedManager />}
        </div>
      </main>

      {/* Floating Modals */}
      <RouletteModal />
      <PostDailyModal />
      <SquadManagerModal />
      <TeamsSyncModal isOpen={showTeamsSyncModal} onClose={() => setShowTeamsSyncModal(false)} />
    </div>
  );
};

export default App;
