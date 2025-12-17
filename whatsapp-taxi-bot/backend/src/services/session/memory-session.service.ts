import { Session } from '../../interfaces/session.interface';

class MemorySessionService {
  private sessions: Map<string, Session> = new Map();

  getSession(id: string): Session {
    let s = this.sessions.get(id);
    if (!s) {
      s = { id, state: 'idle', data: {}, updatedAt: Date.now() } as Session;
      this.sessions.set(id, s);
    }
    return s;
  }

  updateSession(id: string, patch: Partial<Session>) {
    const s = this.getSession(id);
    const updated: Session = {
      ...s,
      ...patch,
      updatedAt: Date.now()
    };
    this.sessions.set(id, updated);
    return updated;
  }

  clearSession(id: string) {
    this.sessions.delete(id);
  }
}

export const sessionService = new MemorySessionService();
