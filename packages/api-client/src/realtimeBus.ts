type Listener<T> = (data: T) => void;

class RealtimeEventBus {
  private listeners: Map<string, Set<Listener<any>>> = new Map();

  subscribe<T>(channel: string, callback: Listener<T>): () => void {
    if (!this.listeners.has(channel)) {
      this.listeners.set(channel, new Set());
    }
    this.listeners.get(channel)!.add(callback);

    // Return unsubscribe function
    return () => {
      const set = this.listeners.get(channel);
      if (set) {
        set.delete(callback);
        if (set.size === 0) {
          this.listeners.delete(channel);
        }
      }
    };
  }

  publish<T>(channel: string, data: T): void {
    const set = this.listeners.get(channel);
    if (set) {
      set.forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`[RealtimeBus] Error in listener on ${channel}:`, err);
        }
      });
    }
  }

  clearAll(): void {
    this.listeners.clear();
  }
}

export const realtimeBus = new RealtimeEventBus();
