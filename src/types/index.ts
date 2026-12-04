export type ParticipantStatus = 'pending' | 'speaking' | 'finished' | 'absent';

export interface Participant {
  id: string;
  name: string;
  role: string;
  isMandatory: boolean;
  avatarColor: string;
  initials: string;
}

export interface ParticipantSessionState {
  status: ParticipantStatus;
  timeSpentSeconds: number;
}

export interface Squad {
  id: string;
  name: string;
  description?: string;
  participants: Participant[];
}

export type MeetingStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface DailySummary {
  date: string;
  startTime: string;
  endTime: string;
  totalDurationSeconds: number;
  spokenParticipants: {
    participant: Participant;
    timeSpentSeconds: number;
  }[];
  absentParticipants: Participant[];
  skippedParticipants: Participant[];
}

export interface TeamsSpeakerEvent {
  type: 'SPEAKER_DETECTED' | 'CALL_STARTED' | 'CALL_ENDED' | 'MUTE_TOGGLED';
  participantName?: string;
  isMuted?: boolean;
  timestamp?: number;
}

export interface TeamsNativeScanResult {
  success: boolean;
  appFound: boolean;
  windowFound: boolean;
  meetingDetected: boolean;
  meetingTitle?: string | null;
  participants: {
    name: string;
    role?: string;
    isSpeaking?: boolean;
    isMuted?: boolean;
  }[];
  rawNames: string[];
  message: string;
}
