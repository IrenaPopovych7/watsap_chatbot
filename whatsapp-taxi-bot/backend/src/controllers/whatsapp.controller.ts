import { Request, Response } from 'express';
import { whatsappService } from '../services/whatsapp/whatsapp.service';
import { sendMessageCloud } from '../services/whatsapp/whatsapp-cloud.service';
import { logger } from '../utils/logger';
import { getCustomerQrDataUrl, getCustomerQrDetails, getCustomerQrPngBuffer } from '../services/whatsapp/customer-qr.service';

function normalizeNumber(input?: string | null) {
  if (!input) return null;
  const digits = input.replace(/[^0-9]/g, '');
  return digits || null;
}

function escapeHtml(input: string) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function getQr(_req: Request, res: Response) {
  try {
    // Serve a small auto-refreshing HTML page that fetches the QR image
    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>WhatsApp QR</title>
    <style>body{font-family:system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:20px} img{max-width:320px;border:1px solid #ddd;padding:8px;background:#fff}</style>
  </head>
  <body>
    <h3>WhatsApp QR</h3>
    <div id="status">Loading QR…</div>
    <div style="margin-top:12px"><img id="qr" src="/whatsapp/qr-img?ts=${Date.now()}" alt="WhatsApp QR" /></div>
    <p>Scan this QR with your WhatsApp mobile app (Settings → Linked Devices → Link a Device)</p>
    <script>
      async function refresh() {
        const img = document.getElementById('qr');
        const status = document.getElementById('status');
        try {
          const res = await fetch('/whatsapp/debug');
          if (!res.ok) { status.textContent = 'No QR available'; return; }
          const j = await res.json();
          if (j.ready) { status.textContent = 'Client is already authenticated (no QR).'; img.style.display='none'; return; }
          if (!j.hasQr) { status.textContent = 'Waiting for QR from WhatsApp client...'; img.style.display='none'; return; }
          status.textContent = 'QR ready — scan it with your phone';
          // update img with cache-busting timestamp
          img.src = '/whatsapp/qr-img?ts=' + Date.now();
          img.style.display = '';
        } catch (e) {
          status.textContent = 'Error fetching QR: ' + e.message;
        }
      }
      // Poll every 2s
      setInterval(refresh, 2000);
      refresh();
    </script>
  </body>
</html>`;
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  } catch (err) {
    logger.error('Failed to get QR', err as any);
    return res.status(500).json({ error: 'Failed to generate QR' });
  }
}

export async function getStatus(_req: Request, res: Response) {
  return res.json({ ready: whatsappService.ready });
}

export async function sendMessage(req: Request, res: Response) {
  const { to: rawTo, message } = req.body as { to?: string; message?: string };
  // Allow default test number from env when `to` is not provided
  const envDefault = process.env.WHATSAPP_TARGET_NUMBER;
  const toCandidate = rawTo || envDefault;

  const to = normalizeNumber(toCandidate);
  if (!to || !message) return res.status(400).json({ error: 'Missing to or message' });
  try {
    logger.info(`Sending message to ${to}`);
    if (process.env.USE_CLOUD_API === 'true') {
      const result = await sendMessageCloud(to, message);
      return res.json({ success: true, result });
    }
    const result = await whatsappService.sendMessage(to, message);
    return res.json({ success: true, id: (result as any)?.id || null });
  } catch (err) {
    logger.error('Failed to send message', err as any);
    return res.status(500).json({ error: (err as Error).message || 'Failed to send' });
  }
}

export async function getDebug(_req: Request, res: Response) {
  try {
    const rawQr = whatsappService.getRawQr();
    const dataUrl = await whatsappService.getQrDataUrl();
    const auth = whatsappService.authFolderInfo();
    return res.json({ ready: whatsappService.ready, hasQr: !!rawQr, qrPreview: rawQr ? rawQr.slice(0, 50) + '...' : null, dataUrl: dataUrl || null, auth });
  } catch (err) {
    logger.error('Failed to get debug info', err as any);
    return res.status(500).json({ error: 'Failed to get debug info' });
  }
}

export async function testSend(_req: Request, res: Response) {
  // send a canned test message to the default target number configured in env
  const envDefault = process.env.WHATSAPP_TARGET_NUMBER;

  const to = normalizeNumber(envDefault);
  if (!to) return res.status(400).json({ error: 'No WHATSAPP_TARGET_NUMBER configured' });

  try {
    logger.info(`Test sending message to ${to}`);
    const result = await whatsappService.sendMessage(to, 'Test message from WhatsApp Taxi Bot — ignore');
    return res.json({ success: true, id: (result as any)?.id || null });
  } catch (err) {
    logger.error('Failed to send test message', err as any);
    return res.status(500).json({ error: (err as Error).message || 'Failed to send test message' });
  }
}

export async function getCustomerQrPage(_req: Request, res: Response) {
  const info = getCustomerQrDetails();
  if (!info.url) {
    return res
      .status(500)
      .send('Customer QR not configured. Set CUSTOMER_QR_PHONE or WHATSAPP_TARGET_NUMBER and restart the server.');
  }

  const displayNumber = info.displayNumber || `+${info.number}`;
  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Taxi Customer QR</title>
    <style>
      body { font-family: system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif; padding: 20px; background: #f7f7f7; }
      .card { max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 24px; box-shadow: 0 4px 18px rgba(0,0,0,0.08); }
      img { width: 100%; height: auto; display: block; border: 1px solid #eee; padding: 12px; box-sizing: border-box; background: #fff; }
      .meta { margin-top: 12px; font-size: 14px; color: #444; }
      pre { background: #f1f1f1; padding: 12px; border-radius: 8px; overflow: auto; }
    </style>
  </head>
  <body>
    <div class="card">
      <h3>Scan to Chat with the Taxi Team</h3>
      <p>Display or print this QR so passengers can quickly open WhatsApp with your taxi dispatcher.</p>
      <img src="/whatsapp/customer-qr-img?ts=${Date.now()}" alt="Taxi customer WhatsApp QR" />
      <div class="meta">
        <p><strong>WhatsApp number:</strong> ${escapeHtml(displayNumber)}</p>
        <p><strong>Prefilled message:</strong></p>
        <pre>${escapeHtml(info.message)}</pre>
        <p><a href="${info.url}" target="_blank" rel="noopener">Open chat link directly</a></p>
      </div>
    </div>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html');
  return res.send(html);
}

export async function getCustomerQrImage(_req: Request, res: Response) {
  const buffer = await getCustomerQrPngBuffer();
  if (!buffer) return res.status(400).json({ error: 'Customer QR not configured' });
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-store');
  return res.send(buffer);
}

export async function getCustomerQrInfo(_req: Request, res: Response) {
  const info = getCustomerQrDetails();
  if (!info.url) return res.status(400).json({ error: 'Customer QR not configured' });
  try {
    const dataUrl = await getCustomerQrDataUrl();
    return res.json({ ...info, dataUrl });
  } catch (err) {
    logger.error('Failed to build customer QR data URL', err as any);
    return res.status(500).json({ error: 'Failed to build QR data URL' });
  }
}
