import { useState, useCallback, useEffect } from 'react';
import { TeamsNativeScanResult } from '../types';
import { useDailyStore } from '../store/useDailyStore';

const PRESET_COLORS = [
  '#6366f1', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'
];

export function useTeamsNativeReader() {
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<TeamsNativeScanResult | null>(null);
  const [autoSyncInterval, setAutoSyncInterval] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const { addParticipant, createSquad, getActiveSquad } = useDailyStore();

  const scanTeams = useCallback(async (): Promise<TeamsNativeScanResult> => {
    setIsScanning(true);
    setError(null);

    try {
      // Dynamic import to handle both Tauri runtime and web browser dev mode
      const { invoke } = await import('@tauri-apps/api/core');
      const rawJson = await invoke<string>('scan_teams_participants');
      const parsed: TeamsNativeScanResult = JSON.parse(rawJson);
      setLastScanResult(parsed);
      setIsScanning(false);
      return parsed;
    } catch (err: unknown) {
      console.warn('[TeamsNativeReader] Not in Tauri or command error:', err);

      // Dentro do app Tauri: mostrar o erro real em vez de dados simulados.
      if ('__TAURI_INTERNALS__' in window) {
        const errorResult: TeamsNativeScanResult = {
          success: false,
          appFound: false,
          windowFound: false,
          meetingDetected: false,
          meetingTitle: undefined,
          participants: [],
          rawNames: [],
          message: `Erro ao ler o Teams: ${String(err)}`,
        };
        setError(String(err));
        setLastScanResult(errorResult);
        setIsScanning(false);
        return errorResult;
      }

      // Browser dev mode fallback: simulate native detection
      const fallbackResult: TeamsNativeScanResult = {
        success: true,
        appFound: true,
        windowFound: true,
        meetingDetected: true,
        meetingTitle: 'Daily Scrum - Engenharia (macOS Teams)',
        participants: [
          { name: 'Alex Morgan', role: 'Staff Engineer', isSpeaking: false, isMuted: true },
          { name: 'Sam Rivera', role: 'Product Manager', isSpeaking: false, isMuted: true },
          { name: 'Pedro Silva', role: 'Tech Lead', isSpeaking: true, isMuted: false },
          { name: 'Mariana Costa', role: 'Frontend Dev', isSpeaking: false, isMuted: true },
        ],
        rawNames: ['Alex Morgan', 'Sam Rivera', 'Pedro Silva', 'Mariana Costa'],
        message: 'Modo Web Dev: Exibindo participantes simulados do Teams macOS.',
      };

      setLastScanResult(fallbackResult);
      setIsScanning(false);
      return fallbackResult;
    }
  }, []);

  // Import detected participants into the currently active squad
  const importIntoActiveSquad = useCallback(
    (names: string[]) => {
      const activeSquad = getActiveSquad();
      const existingNames = new Set(
        activeSquad.participants.map((p) => p.name.toLowerCase().trim())
      );

      let addedCount = 0;
      names.forEach((name, idx) => {
        const clean = name.trim();
        if (!existingNames.has(clean.toLowerCase())) {
          const initials = clean
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('')
            .toUpperCase() || 'TM';

          addParticipant(activeSquad.id, {
            name: clean,
            role: 'Membro Teams',
            isMandatory: true,
            avatarColor: PRESET_COLORS[idx % PRESET_COLORS.length],
            initials,
          });
          addedCount++;
        }
      });

      return addedCount;
    },
    [addParticipant, getActiveSquad]
  );

  // Create a brand new squad containing the detected participants
  const createNewSquadFromTeams = useCallback(
    (squadName: string, names: string[]) => {
      createSquad(squadName, 'Criada automaticamente via Leitor Nativo do Teams (macOS)');
      const squads = useDailyStore.getState().squads;
      const created = squads[squads.length - 1];

      if (created) {
        names.forEach((name, idx) => {
          const clean = name.trim();
          const initials = clean
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('')
            .toUpperCase() || 'TM';

          addParticipant(created.id, {
            name: clean,
            role: 'Participante',
            isMandatory: true,
            avatarColor: PRESET_COLORS[idx % PRESET_COLORS.length],
            initials,
          });
        });
      }
    },
    [createSquad, addParticipant]
  );

  // Auto-scan interval when enabled
  useEffect(() => {
    if (!autoSyncInterval) return;

    // Scan immediately
    scanTeams();

    const interval = setInterval(() => {
      scanTeams();
    }, 10000); // every 10s

    return () => clearInterval(interval);
  }, [autoSyncInterval, scanTeams]);

  return {
    isScanning,
    lastScanResult,
    error,
    autoSyncInterval,
    setAutoSyncInterval,
    scanTeams,
    importIntoActiveSquad,
    createNewSquadFromTeams,
  };
}
