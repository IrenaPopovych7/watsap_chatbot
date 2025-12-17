export interface Session {
  id: string; // user id (phone number without @c.us)
  state: string; // e.g. 'idle' | 'awaiting_pickup' | 'awaiting_dropoff' | 'awaiting_confirm'
  data: Record<string, any>;
  updatedAt: number;
}

export type SessionState = Session['state'];
