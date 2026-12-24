export interface LiveSession {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatarUrl?: string;
  hostAvatarEmoji?: string;
  challengeId?: string;
  challengeTitle?: string;
  challengeIcon?: string;
  challengeColor?: string;
  title?: string;
  status: 'live' | 'ended';
  startedAt: string;
  viewerCount: number;
}

export interface LiveMessage {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  userAvatarEmoji?: string;
  body: string;
  createdAt: string;
  system?: boolean;
}

export interface LiveReactionEvent {
  id: string;
  emoji: string;
}

export interface StartLiveInput {
  challengeId?: string;
  title?: string;
}

export interface LiveHandlers {
  onViewerCount?: (n: number) => void;
  onMessage?: (m: LiveMessage) => void;
  onReaction?: (emoji: string) => void;
  onEnded?: () => void;
}

export interface LiveConnection {
  sendMessage: (text: string) => Promise<void>;
  sendReaction: (emoji: string) => void;
  leave: () => void;
}

export interface LiveClient {
  listLives(): Promise<LiveSession[]>;
  getLive(id: string): Promise<LiveSession | null>;
  startLive(input: StartLiveInput): Promise<LiveSession>;
  endLive(sessionId: string): Promise<void>;
  /** subscribe to a live; returns handles for chat/reactions + cleanup. */
  connect(sessionId: string, role: 'host' | 'viewer', handlers: LiveHandlers): LiveConnection;
}

export const LIVE_REACTIONS = ['👏', '🔥', '💪', '❤️', '🎉'] as const;
