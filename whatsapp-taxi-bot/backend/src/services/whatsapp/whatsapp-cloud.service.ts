import axios from 'axios';
import { logger } from '../../utils/logger';

const API_BASE = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';

if (!PHONE_ID || !TOKEN) {
  logger.warn('WhatsApp Cloud API: PHONE_ID or TOKEN not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN to enable Cloud API.');
}

export async function sendMessageCloud(to: string, message: string) {
  const url = `${API_BASE}/${PHONE_ID}/messages`;
  const body = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: message }
  };

  try {
    const res = await axios.post(url, body, {
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }
    });
    return res.data;
  } catch (err: any) {
    logger.error('Cloud API sendMessage error', err?.response?.data || err.message || err);
    throw err;
  }
}

export default { sendMessageCloud };
