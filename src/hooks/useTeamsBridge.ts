import { useEffect, useState, useCallback } from 'react';
import { teamsBridge } from '../services/teamsBridge';
import { TeamsSpeakerEvent, Participant } from '../types';
import { useDailyStore } from '../store/useDailyStore';

export function useTeamsBridge() {
  const [lastEvent, setLastEvent] = useState<TeamsSpeakerEvent | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(teamsBridge.getIsConnected());
  const [autoAdvanceEnabled, setAutoAdvanceEnabled] = useState<boolean>(true);

  const meetingStatus = useDailyStore((s) => s.meetingStatus);
  const currentSpeakerId = useDailyStore((s) => s.currentSpeakerId);
  const getActiveSquad = useDailyStore((s) => s.getActiveSquad);
  const jumpToSpeaker = useDailyStore((s) => s.jumpToSpeaker);
  const participantStates = useDailyStore((s) => s.participantStates);

  // Match participant name fuzzy (e.g. "Pedro" matches "Pedro Silva")
  const findMatchingParticipant = useCallback(
    (name: string): Participant | undefined => {
      const squad = getActiveSquad();
      const normalizedQuery = name.toLowerCase().trim();

      return squad.participants.find((p) => {
        const normalizedName = p.name.toLowerCase();
        return (
          normalizedName === normalizedQuery ||
          normalizedName.includes(normalizedQuery) ||
          normalizedQuery.includes(normalizedName)
        );
      });
    },
    [getActiveSquad]
  );

  useEffect(() => {
    const unsubscribe = teamsBridge.subscribe((event) => {
      setLastEvent(event);
      setIsConnected(teamsBridge.getIsConnected());

      if (event.type === 'SPEAKER_DETECTED' && event.participantName && autoAdvanceEnabled) {
        if (meetingStatus === 'running') {
          const matched = findMatchingParticipant(event.participantName);
          if (matched && matched.id !== currentSpeakerId) {
            // Only jump if participant hasn't finished already or if pending
            const state = participantStates[matched.id];
            if (!state || state.status === 'pending') {
              console.log(`[TeamsBridge] Auto-switching to detected speaker: ${matched.name}`);
              jumpToSpeaker(matched.id);
            }
          }
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [
    autoAdvanceEnabled,
    meetingStatus,
    currentSpeakerId,
    findMatchingParticipant,
    jumpToSpeaker,
    participantStates,
  ]);

  const simulateSpeaker = useCallback((name: string) => {
    teamsBridge.simulateSpeaker(name);
  }, []);

  return {
    lastEvent,
    isConnected,
    autoAdvanceEnabled,
    setAutoAdvanceEnabled,
    simulateSpeaker,
  };
}
