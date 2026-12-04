import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Participant, Squad, MeetingStatus, ParticipantSessionState } from '../types';
import { INITIAL_SQUADS } from '../data/mockSquads';
import { playNextChime, playTimesUpSound, playWarningBeep } from '../utils/audio';

interface DailyState {
  // Squads & Config
  squads: Squad[];
  selectedSquadId: string;
  maxSpeakerSeconds: number; // 60, 90, 120

  // UI State
  isCompactMode: boolean;
  soundEnabled: boolean;
  isAlwaysOnTop: boolean;
  showReportModal: boolean;
  showSquadModal: boolean;
  showTeamsSyncModal: boolean;
  isRouletteOpen: boolean;
  rouletteWinnerId: string | null;

  // Live Session State
  meetingStatus: MeetingStatus;
  startTime: number | null;
  totalDurationSeconds: number;
  currentSpeakerId: string | null;
  remainingSpeakerSeconds: number;
  speakerElapsedSeconds: number;
  order: string[]; // participant IDs
  participantStates: Record<string, ParticipantSessionState>;

  // Actions
  selectSquad: (squadId: string) => void;
  setMaxSpeakerSeconds: (seconds: number) => void;
  toggleCompactMode: () => void;
  setCompactMode: (compact: boolean) => void;
  toggleSound: () => void;
  setShowReportModal: (show: boolean) => void;
  setShowSquadModal: (show: boolean) => void;
  setShowTeamsSyncModal: (show: boolean) => void;
  setIsRouletteOpen: (open: boolean) => void;

  startDaily: () => void;
  pauseDaily: () => void;
  resumeDaily: () => void;
  nextParticipant: () => void;
  markAbsent: (participantId: string) => void;
  jumpToSpeaker: (participantId: string) => void;
  spinRoulette: () => void;
  applyRouletteWinner: (participantId: string) => void;
  finishDaily: () => void;
  resetDaily: () => void;
  tick: () => void;

  // Squad / Participant Management
  addParticipant: (squadId: string, participant: Omit<Participant, 'id'>) => void;
  updateParticipant: (squadId: string, participant: Participant) => void;
  removeParticipant: (squadId: string, participantId: string) => void;
  createSquad: (name: string, description?: string) => void;
  updateSquad: (squadId: string, changes: Partial<Pick<Squad, 'name' | 'description'>>) => void;
  getActiveSquad: () => Squad;
}

export const useDailyStore = create<DailyState>()(
  persist(
    (set, get) => ({
      squads: INITIAL_SQUADS,
      selectedSquadId: INITIAL_SQUADS[0].id,
      maxSpeakerSeconds: 90,

      isCompactMode: false,
      soundEnabled: true,
      isAlwaysOnTop: true,
      showReportModal: false,
      showSquadModal: false,
      showTeamsSyncModal: false,
      isRouletteOpen: false,
      rouletteWinnerId: null,

      meetingStatus: 'idle',
      startTime: null,
      totalDurationSeconds: 0,
      currentSpeakerId: null,
      remainingSpeakerSeconds: 90,
      speakerElapsedSeconds: 0,
      order: [],
      participantStates: {},

      getActiveSquad: () => {
        const { squads, selectedSquadId } = get();
        return squads.find((s) => s.id === selectedSquadId) || squads[0] || INITIAL_SQUADS[0];
      },

      selectSquad: (squadId) => {
        const current = get();
        if (current.meetingStatus === 'running' || current.meetingStatus === 'paused') {
          // don't switch squad mid-meeting without confirmation
          return;
        }
        set({ selectedSquadId: squadId });
        get().resetDaily();
      },

      setMaxSpeakerSeconds: (seconds) => {
        set({ maxSpeakerSeconds: seconds });
        if (get().meetingStatus === 'idle') {
          set({ remainingSpeakerSeconds: seconds });
        }
      },

      toggleCompactMode: () => {
        const nextMode = !get().isCompactMode;
        set({ isCompactMode: nextMode });
        // Attempt Tauri window resize if in Tauri environment
        tryResizeWindow(nextMode);
      },

      setCompactMode: (compact) => {
        set({ isCompactMode: compact });
        tryResizeWindow(compact);
      },

      toggleSound: () => {
        set((state) => ({ soundEnabled: !state.soundEnabled }));
      },

      setShowReportModal: (show) => set({ showReportModal: show }),
      setShowSquadModal: (show) => set({ showSquadModal: show }),
      setShowTeamsSyncModal: (show) => set({ showTeamsSyncModal: show }),
      setIsRouletteOpen: (open) => set({ isRouletteOpen: open }),

      startDaily: () => {
        const squad = get().getActiveSquad();
        if (!squad.participants.length) return;

        const initialStates: Record<string, ParticipantSessionState> = {};
        squad.participants.forEach((p) => {
          initialStates[p.id] = {
            status: 'pending',
            timeSpentSeconds: 0,
          };
        });

        const initialOrder = squad.participants.map((p) => p.id);
        const firstSpeakerId = initialOrder[0];
        const maxSec = get().maxSpeakerSeconds;

        if (firstSpeakerId) {
          initialStates[firstSpeakerId] = {
            status: 'speaking',
            timeSpentSeconds: 0,
          };
        }

        if (get().soundEnabled) {
          playNextChime();
        }

        set({
          meetingStatus: 'running',
          startTime: Date.now(),
          totalDurationSeconds: 0,
          order: initialOrder,
          participantStates: initialStates,
          currentSpeakerId: firstSpeakerId || null,
          remainingSpeakerSeconds: maxSec,
          speakerElapsedSeconds: 0,
          showReportModal: false,
        });
      },

      pauseDaily: () => {
        if (get().meetingStatus === 'running') {
          set({ meetingStatus: 'paused' });
        }
      },

      resumeDaily: () => {
        if (get().meetingStatus === 'paused') {
          set({ meetingStatus: 'running' });
        }
      },

      nextParticipant: () => {
        const {
          currentSpeakerId,
          speakerElapsedSeconds,
          participantStates,
          order,
          maxSpeakerSeconds,
          soundEnabled,
        } = get();

        const updatedStates = { ...participantStates };

        // Save current speaker's progress
        if (currentSpeakerId && updatedStates[currentSpeakerId]) {
          updatedStates[currentSpeakerId] = {
            status: 'finished',
            timeSpentSeconds: speakerElapsedSeconds,
          };
        }

        // Find next pending participant in order
        const pendingIds = order.filter(
          (id) => updatedStates[id]?.status === 'pending'
        );

        if (pendingIds.length > 0) {
          const nextSpeakerId = pendingIds[0];
          updatedStates[nextSpeakerId] = {
            status: 'speaking',
            timeSpentSeconds: 0,
          };

          if (soundEnabled) {
            playNextChime();
          }

          set({
            participantStates: updatedStates,
            currentSpeakerId: nextSpeakerId,
            remainingSpeakerSeconds: maxSpeakerSeconds,
            speakerElapsedSeconds: 0,
          });
        } else {
          // All done!
          set({
            participantStates: updatedStates,
            currentSpeakerId: null,
          });
          get().finishDaily();
        }
      },

      markAbsent: (participantId) => {
        const { currentSpeakerId, participantStates } = get();
        const updatedStates = { ...participantStates };

        updatedStates[participantId] = {
          status: 'absent',
          timeSpentSeconds: 0,
        };

        set({ participantStates: updatedStates });

        // If the absent person is the current speaker, advance to next
        if (currentSpeakerId === participantId) {
          get().nextParticipant();
        }
      },

      jumpToSpeaker: (participantId) => {
        const {
          currentSpeakerId,
          speakerElapsedSeconds,
          participantStates,
          maxSpeakerSeconds,
          soundEnabled,
        } = get();

        const updatedStates = { ...participantStates };

        // Save previous speaker if any
        if (currentSpeakerId && currentSpeakerId !== participantId) {
          if (updatedStates[currentSpeakerId]?.status === 'speaking') {
            updatedStates[currentSpeakerId] = {
              status: 'finished',
              timeSpentSeconds: speakerElapsedSeconds,
            };
          }
        }

        updatedStates[participantId] = {
          status: 'speaking',
          timeSpentSeconds: updatedStates[participantId]?.timeSpentSeconds || 0,
        };

        if (soundEnabled) {
          playNextChime();
        }

        set({
          meetingStatus: 'running',
          participantStates: updatedStates,
          currentSpeakerId: participantId,
          remainingSpeakerSeconds: maxSpeakerSeconds,
          speakerElapsedSeconds: updatedStates[participantId]?.timeSpentSeconds || 0,
        });
      },

      spinRoulette: () => {
        const { participantStates, order } = get();
        const pendingIds = order.filter(
          (id) => participantStates[id]?.status === 'pending'
        );

        if (pendingIds.length === 0) return;

        set({
          isRouletteOpen: true,
          rouletteWinnerId: null,
        });
      },

      applyRouletteWinner: (participantId) => {
        set({ isRouletteOpen: false, rouletteWinnerId: null });
        get().jumpToSpeaker(participantId);
      },

      finishDaily: () => {
        const { currentSpeakerId, speakerElapsedSeconds, participantStates } = get();
        const updatedStates = { ...participantStates };

        if (currentSpeakerId && updatedStates[currentSpeakerId]?.status === 'speaking') {
          updatedStates[currentSpeakerId] = {
            status: 'finished',
            timeSpentSeconds: speakerElapsedSeconds,
          };
        }

        set({
          meetingStatus: 'finished',
          participantStates: updatedStates,
          currentSpeakerId: null,
          showReportModal: true,
        });
      },

      resetDaily: () => {
        const squad = get().getActiveSquad();
        const resetStates: Record<string, ParticipantSessionState> = {};
        squad.participants.forEach((p) => {
          resetStates[p.id] = {
            status: 'pending',
            timeSpentSeconds: 0,
          };
        });

        set({
          meetingStatus: 'idle',
          startTime: null,
          totalDurationSeconds: 0,
          currentSpeakerId: null,
          remainingSpeakerSeconds: get().maxSpeakerSeconds,
          speakerElapsedSeconds: 0,
          order: squad.participants.map((p) => p.id),
          participantStates: resetStates,
          showReportModal: false,
          isRouletteOpen: false,
        });
      },

      tick: () => {
        const {
          meetingStatus,
          remainingSpeakerSeconds,
          speakerElapsedSeconds,
          totalDurationSeconds,
          soundEnabled,
        } = get();

        if (meetingStatus !== 'running') return;

        const nextRemaining = remainingSpeakerSeconds - 1;
        const nextElapsed = speakerElapsedSeconds + 1;
        const nextTotal = totalDurationSeconds + 1;

        if (soundEnabled) {
          // Warning at 10 seconds remaining
          if (nextRemaining === 10) {
            playWarningBeep();
          }
          // Chime at 0 seconds
          if (nextRemaining === 0) {
            playTimesUpSound();
          }
        }

        set({
          remainingSpeakerSeconds: nextRemaining,
          speakerElapsedSeconds: nextElapsed,
          totalDurationSeconds: nextTotal,
        });
      },

      addParticipant: (squadId, participantData) => {
        const newId = `user-${Date.now()}`;
        const newParticipant: Participant = {
          ...participantData,
          id: newId,
        };

        set((state) => ({
          squads: state.squads.map((sq) => {
            if (sq.id === squadId) {
              return {
                ...sq,
                participants: [...sq.participants, newParticipant],
              };
            }
            return sq;
          }),
        }));

        if (get().selectedSquadId === squadId) {
          get().resetDaily();
        }
      },

      updateParticipant: (squadId, participant) => {
        set((state) => ({
          squads: state.squads.map((sq) => {
            if (sq.id === squadId) {
              return {
                ...sq,
                participants: sq.participants.map((p) =>
                  p.id === participant.id ? participant : p
                ),
              };
            }
            return sq;
          }),
        }));
      },

      removeParticipant: (squadId, participantId) => {
        set((state) => ({
          squads: state.squads.map((sq) => {
            if (sq.id === squadId) {
              return {
                ...sq,
                participants: sq.participants.filter((p) => p.id !== participantId),
              };
            }
            return sq;
          }),
        }));

        if (get().selectedSquadId === squadId) {
          get().resetDaily();
        }
      },

      createSquad: (name, description) => {
        const newSquad: Squad = {
          id: `squad-${Date.now()}`,
          name,
          description,
          participants: [],
        };

        set((state) => ({
          squads: [...state.squads, newSquad],
          selectedSquadId: newSquad.id,
        }));
        get().resetDaily();
      },

      updateSquad: (squadId, changes) => {
        set((state) => ({
          squads: state.squads.map((s) => (s.id === squadId ? { ...s, ...changes } : s)),
        }));
      },
    }),
    {
      name: 'dailyhub-storage',
      partialize: (state) => ({
        squads: state.squads,
        selectedSquadId: state.selectedSquadId,
        maxSpeakerSeconds: state.maxSpeakerSeconds,
        soundEnabled: state.soundEnabled,
        isCompactMode: state.isCompactMode,
      }),
    }
  )
);

/**
 * Attempts to resize Tauri window if running inside Tauri runtime
 */
async function tryResizeWindow(isCompact: boolean) {
  try {
    const { getCurrentWindow, LogicalSize } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    if (win) {
      if (isCompact) {
        // Mini widget size: compact width and minimal height
        await win.setSize(new LogicalSize(380, 190));
      } else {
        // Expanded manager size
        await win.setSize(new LogicalSize(380, 600));
      }
    }
  } catch {
    // Not running inside Tauri (e.g. running in browser dev mode)
  }
}
