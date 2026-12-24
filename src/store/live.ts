import { create } from 'zustand';

interface LiveState {
  /** id of the live session the current user is broadcasting, if any. */
  broadcastingId: string | null;
  setBroadcasting: (id: string | null) => void;
}

/** Not persisted — a broadcast never survives an app restart. */
export const useLive = create<LiveState>((set) => ({
  broadcastingId: null,
  setBroadcasting: (id) => set({ broadcastingId: id }),
}));
