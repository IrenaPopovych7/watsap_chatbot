import { Client, LocalAuth } from 'whatsapp-web.js';
import qrcode from 'qrcode';
import { logger } from '../../utils/logger';
import { handleMessage } from './message-handler.service';
import fs from 'fs';
import path from 'path';
import { EventEmitter } from 'events';

class WhatsAppService {
  public client: Client;
  private currentQr: string | null = null;
  public ready = false;
  public events = new EventEmitter();

  constructor() {
    this.client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: { headless: true }
    } as any);

    this.client.on('qr', (qr: string) => {
      this.currentQr = qr;
      logger.info('Received QR code for auth');
      this.events.emit('qr', qr);
    });

    this.client.on('ready', () => {
      this.ready = true;
      this.currentQr = null;
      logger.info('WhatsApp client is ready');
      try {
        this.client.on('message', (m: any) => {
          try { this.events.emit('message', m); } catch (_) {}
          handleMessage(m).catch(e => logger.error('Message handler error', e));
        });
      } catch (err) {
        logger.warn('Failed to attach message handler', err as any);
      }
    });

    this.client.on('auth_failure', (msg: any) => {
      logger.error('Auth failure', msg);
    });

    this.client.on('disconnected', (reason: any) => {
      this.ready = false;
      logger.warn('WhatsApp client disconnected: ' + reason);
    });

    this.client.initialize().catch(err => logger.error('Failed to initialize WhatsApp client', err));
  }

  public getRawQr(): string | null {
    return this.currentQr;
  }

  public authFolderInfo() {
    const dir = path.resolve(process.cwd(), '.wwebjs_auth');
    try {
      const exists = fs.existsSync(dir);
      const files = exists ? fs.readdirSync(dir) : [];
      return { dir, exists, files };
    } catch (err) {
      logger.warn('Failed to read auth folder', err as any);
      return { dir, exists: false, files: [] };
    }
  }

  public async getQrDataUrl(): Promise<string | null> {
    if (!this.currentQr) return null;
    try {
      return await qrcode.toDataURL(this.currentQr);
    } catch (err) {
      logger.error('Failed to convert QR to data URL', err);
      return null;
    }
  }

  public async getQrPngBuffer(): Promise<Buffer | null> {
    if (!this.currentQr) return null;
    try {
      return await qrcode.toBuffer(this.currentQr, { type: 'png' });
    } catch (err) {
      logger.error('Failed to convert QR to PNG buffer', err);
      return null;
    }
  }

  public async sendMessage(toNumber: string, message: string) {
    if (!this.ready) throw new Error('WhatsApp client not ready');
    const chatId = `${toNumber}@c.us`;
    return this.client.sendMessage(chatId, message);
  }
}

export const whatsappService = new WhatsAppService();
