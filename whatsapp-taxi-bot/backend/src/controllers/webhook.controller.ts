import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { sendMessageCloud } from '../services/whatsapp/whatsapp-cloud.service';
import { handleMessage } from '../services/whatsapp/message-handler.service';
import { whatsappService } from '../services/whatsapp/whatsapp.service';

// GET verification endpoint used by WhatsApp Cloud API to verify the webhook
export function verifyWebhook(req: Request, res: Response) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const configured = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === 'subscribe' && token === configured) {
    logger.info('Webhook verified');
    return res.status(200).send(challenge as string);
  }
  logger.warn('Webhook verification failed');
  return res.status(403).send('Forbidden');
}

// POST handler for incoming webhook events from WhatsApp Cloud API
export async function receiveWebhook(req: Request, res: Response) {
  try {
    const body = req.body;
    // Standard WhatsApp Cloud payload contains 'entry' array
    if (!body || !body.entry) return res.sendStatus(400);

    for (const entry of body.entry) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        const messages = value.messages || [];
        for (const msg of messages) {
          const from = msg.from; 
          const text = msg.text?.body || msg.message?.text?.body || '';

          const adapter = {
            from: `${from}@c.us`,
            body: text,
            reply: async (replyText: string) => {
              if (process.env.USE_CLOUD_API === 'true') {
                return sendMessageCloud(from, replyText);
              }
              return whatsappService.sendMessage(from, replyText);
            }
          } as any;
          
          try {
            await handleMessage(adapter);
          } catch (err) {
            logger.error('Error handling webhook message', err as any);
          }
        }
      }
    }

    return res.sendStatus(200);
  } catch (err) {
    logger.error('Webhook receive error', err as any);
    return res.sendStatus(500);
  }
}
