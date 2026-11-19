type Listener<T> = (data: T) => void;

class RealtimeEventBus {
  private listeners: Map<string, Set<Listener<any>>> = new Map();
  private channel: any = null;
  private recentMsgIds: Set<string> = new Set();

  constructor() {
    // 1. Same-origin BroadcastChannel for instant same-port tabs
    if (typeof window !== "undefined" && typeof (window as any).BroadcastChannel !== "undefined") {
      try {
        this.channel = new (window as any).BroadcastChannel("goserve_ecosystem_bus");
        this.channel.onmessage = (event: any) => {
          if (event && event.data && event.data.channel) {
            this.handleIncoming(event.data.msgId, event.data.channel, event.data.data);
          }
        };
      } catch (e) {
        // BroadcastChannel unavailable
      }
    }

    // 2. Cross-port SSE Relay bridge (ports 8081 <-> 8082 <-> 8083 <-> 8084)
    if (typeof window !== "undefined" && typeof (window as any).EventSource !== "undefined") {
      try {
        const es = new (window as any).EventSource("http://localhost:4001/events");
        es.onmessage = (event: any) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed && parsed.channel) {
              this.handleIncoming(parsed.msgId, parsed.channel, parsed.data);
            }
          } catch (err) {}
        };
      } catch (e) {}
    }
  }

  private handleIncoming<T>(msgId: string | undefined, channel: string, data: T): void {
    if (msgId) {
      if (this.recentMsgIds.has(msgId)) return;
      this.recentMsgIds.add(msgId);
      if (this.recentMsgIds.size > 200) {
        const first = this.recentMsgIds.values().next().value;
        if (first) this.recentMsgIds.delete(first);
      }
    }
    this.notifyLocal(channel, data);
  }

  private notifyLocal<T>(channel: string, data: T): void {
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
    const msgId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    this.handleIncoming(msgId, channel, data);

    if (this.channel) {
      try {
        this.channel.postMessage({ msgId, channel, data });
      } catch (err) {
        // Ignore serialization errors
      }
    }

    if (typeof window !== "undefined" && typeof fetch !== "undefined") {
      fetch("http://localhost:4001/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ msgId, channel, data }),
      }).catch(() => {});
    }
  }

  clearAll(): void {
    this.listeners.clear();
  }
}

export const realtimeBus = new RealtimeEventBus();
