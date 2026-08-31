import { Request } from 'express';

export interface SessionIdentifiers {
  userId?: string;
  guestId?: string;
}

export function getSessionIdentifiers(req: Request): SessionIdentifiers {
  const userId = req.headers['x-user-id'] as string | undefined;
  let guestId = req.headers['x-guest-id'] as string | undefined;

  if (!userId && !guestId) {
    // If no guest ID header was sent, fallback to a consistent session ID or guest default
    guestId = 'guest-session-default';
  }

  return {
    userId: userId?.trim() || undefined,
    guestId: guestId?.trim() || undefined,
  };
}
