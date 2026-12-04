import { TeamsSpeakerEvent } from '../types';

type TeamsEventListener = (event: TeamsSpeakerEvent) => void;

class TeamsBridgeService {
  private listeners: Set<TeamsEventListener> = new Set();
  private broadcastChannel: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private isConnected: boolean = false;
  private reconnectTimeout: number | null = null;

  constructor() {
    this.initBroadcastChannel();
    this.initCustomEventListener();
    // WebSocket listener can be enabled when a local Teams listener agent is running
    this.tryConnectWebSocket();
  }

  private initBroadcastChannel() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel('dailyhub-teams-bridge');
        this.broadcastChannel.onmessage = (e) => {
          if (e.data && typeof e.data === 'object') {
            this.emit(e.data as TeamsSpeakerEvent);
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel not available:', err);
      }
    }
  }

  private initCustomEventListener() {
    if (typeof window !== 'undefined') {
      window.addEventListener('dailyhub:teams-event', ((e: CustomEvent<TeamsSpeakerEvent>) => {
        if (e.detail) {
          this.emit(e.detail);
        }
      }) as EventListener);
    }
  }

  /**
   * Attempts connection to optional local Teams background daemon/extension
   * Default port 49152 (dynamic port range)
   */
  public tryConnectWebSocket(url: string = 'ws://localhost:49152') {
    if (typeof window === 'undefined') return;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.isConnected = true;
        console.info('[TeamsBridge] Connected to Teams daemon at', url);
        this.emit({ type: 'CALL_STARTED', timestamp: Date.now() });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.emit(data);
        } catch (err) {
          console.warn('[TeamsBridge] Invalid JSON message:', err);
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
      };

      this.ws.onerror = () => {
        // Silently handle offline daemon; retry later if needed
        this.isConnected = false;
      };
    } catch {
      this.isConnected = false;
    }
  }

  public subscribe(listener: TeamsEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public emit(event: TeamsSpeakerEvent) {
    const fullEvent: TeamsSpeakerEvent = {
      ...event,
      timestamp: event.timestamp || Date.now(),
    };

    this.listeners.forEach((listener) => {
      try {
        listener(fullEvent);
      } catch (err) {
        console.error('[TeamsBridge] Listener error:', err);
      }
    });
  }

  /**
   * Helper for development and testing: simulate an incoming Teams event
   */
  public simulateSpeaker(participantName: string) {
    this.emit({
      type: 'SPEAKER_DETECTED',
      participantName,
      timestamp: Date.now(),
    });
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public destroy() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    if (this.broadcastChannel) this.broadcastChannel.close();
    if (this.ws) this.ws.close();
    this.listeners.clear();
  }
}

export const teamsBridge = new TeamsBridgeService();
