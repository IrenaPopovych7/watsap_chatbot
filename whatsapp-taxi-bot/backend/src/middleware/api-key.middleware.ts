import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const configured = process.env.WHATSAPP_API_KEY;
  const provided = req.header('x-api-key');
  if (!configured) {
    logger.warn('WHATSAPP_API_KEY not configured — API endpoints are unprotected');
    return next();
  }

  if (!provided || provided !== configured) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  return next();
}
