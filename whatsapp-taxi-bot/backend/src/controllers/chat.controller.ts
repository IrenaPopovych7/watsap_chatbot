import { Request, Response } from 'express';
import { whatsappService } from '../services/whatsapp/whatsapp.service';
import { logger } from '../utils/logger';

export async function getChatPage(_req: Request, res: Response) {
  const html = '' +
    '<!doctype html>\n' +
    '<html>\n' +
    '  <head>\n' +
    '    <meta charset="utf-8">\n' +
    '    <title>WhatsApp Chat</title>\n' +
    '    <style>body{font-family:system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:12px} #messages{max-width:760px;border:1px solid #ddd;padding:12px;height:60vh;overflow:auto;background:#fafafa} .msg{margin-bottom:8px;padding:8px;border-radius:6px} .from{font-weight:600}</style>\n' +
    '  </head>\n' +
    '  <body>\n' +
    '    <h3>WhatsApp Chat (linked session)</h3>\n' +
    '    <div id="status">Connecting…</div>\n' +
    '    <div id="messages"></div>\n' +
  '    <form id="sendForm" style="margin-top:12px">\n' +
  '      <input id="to" placeholder="To (digits, optional)" />\n' +
  '      <input id="apikey" placeholder="API key (optional)" />\n' +
  '      <input id="text" placeholder="Message" style="width:60%" />\n' +
    '      <button>Send</button>\n' +
    '    </form>\n' +
    '    <script>\n' +
    '      const evtSource = new EventSource(\'/whatsapp/events\');\n' +
    '      const messages = document.getElementById(\'messages\');\n' +
    '      const status = document.getElementById(\'status\');\n' +
    '      evtSource.onopen = () => status.textContent = \'Connected\';\n' +
    '      evtSource.onerror = () => status.textContent = \'Disconnected\';\n' +
    '      evtSource.addEventListener(\'message\', e => {\n' +
    '        try {\n' +
    '          const d = JSON.parse(e.data);\n' +
    '          const el = document.createElement(\'div\');\n' +
    '          el.className = \'msg\';\n' +
    '          el.innerHTML = "<div class=\\\"from\\\">" + d.from + "</div><div>" + d.body + "</div><div style=\\\"font-size:12px;color:#666\\\">" + new Date(d.ts).toLocaleString() + "</div>";\n' +
    '          messages.appendChild(el);\n' +
    '          messages.scrollTop = messages.scrollHeight;\n' +
    '        } catch (err) { console.error(err); }\n' +
    '      });\n' +
    '\n' +
    '      document.getElementById(\'sendForm\').addEventListener(\'submit\', async (ev) => {\n' +
    '        ev.preventDefault();\n' +
    '        const to = document.getElementById(\'to\').value.trim();\n' +
    '        const text = document.getElementById(\'text\').value.trim();\n' +
    '        if (!text) return;\n' +
  '        try {\n' +
  '          const apiKey = document.getElementById(\'apikey\')?.value || \'\';\n' +
  '          const res = await fetch(\'/whatsapp/send\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\', \'x-api-key\': apiKey }, body: JSON.stringify({ to: to || undefined, message: text }) });\n' +
    '          const j = await res.json();\n' +
    '          if (!res.ok) alert(JSON.stringify(j));\n' +
    '          else { document.getElementById(\'text\').value = \'\'; }\n' +
    '        } catch (err) { alert(\'Send failed: \'+ err.message); }\n' +
    '      });\n' +
    '    </script>\n' +
    '  </body>\n' +
    '</html>';
  res.setHeader('Content-Type', 'text/html');
  return res.send(html);
}

export async function eventsStream(_req: Request, res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const onMessage = (m: any) => {
    try {
      const payload = { from: m.from, body: (m.body || '').toString(), ts: Date.now() };
      res.write(`event: message\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch (err) { logger.warn('Failed to send SSE message', err as any); }
  };

  const onQr = (qr: string) => {
    try {
      res.write(`event: qr\n`);
      res.write(`data: ${JSON.stringify({ qr: qr.slice(0,50) + '...' })}\n\n`);
    } catch (err) {}
  };

  whatsappService.events.on('message', onMessage);
  whatsappService.events.on('qr', onQr);

  _req.socket?.on('close', () => {
    whatsappService.events.off('message', onMessage);
    whatsappService.events.off('qr', onQr);
  });
}
