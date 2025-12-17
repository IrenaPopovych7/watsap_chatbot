import qrcode from 'qrcode';
import { logger } from '../../utils/logger';

type CustomerQrDetails = {
  number: string;
  displayNumber: string;
  message: string;
  url: string | null;
};

function normalizeNumber(input?: string | null) {
  if (!input) return '';
  const digits = input.replace(/[^0-9]/g, '');
  return digits;
}

function getConfiguredPhone() {
  const configured = process.env.CUSTOMER_QR_PHONE || process.env.WHATSAPP_TARGET_NUMBER || '';
  return {
    raw: configured.trim(),
    normalized: normalizeNumber(configured)
  };
}

function getConfiguredMessage() {
  return process.env.CUSTOMER_QR_MESSAGE || 'Hi! I would like to book a taxi ride.';
}

export function getCustomerQrDetails(): CustomerQrDetails {
  const { raw, normalized } = getConfiguredPhone();
  const message = getConfiguredMessage();
  const url = normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(message)}` : null;

  return {
    number: normalized,
    displayNumber: raw || (normalized ? `+${normalized}` : ''),
    message,
    url
  };
}

export async function getCustomerQrPngBuffer(): Promise<Buffer | null> {
  const { url } = getCustomerQrDetails();
  if (!url) return null;

  try {
    return await qrcode.toBuffer(url, {
      type: 'png',
      errorCorrectionLevel: 'H',
      margin: 1,
      scale: 8
    });
  } catch (err) {
    logger.error('Failed to generate customer QR', err as any);
    return null;
  }
}

export async function getCustomerQrDataUrl(): Promise<string | null> {
  const buffer = await getCustomerQrPngBuffer();
  if (!buffer) return null;
  return `data:image/png;base64,${buffer.toString('base64')}`;
}
