# WhatsApp Taxi Bot — Backend

This backend provides a local WhatsApp Web integration (via whatsapp-web.js) to link a phone using QR code and send messages.

Quick start (macOS, Node 18+ recommended):

1. Install dependencies

```bash
cd backend
npm install
```

2. Run in development (nodemon + ts-node)

```bash
npm run dev
```

3. Open the QR page in your browser

Open: http://localhost:3000/whatsapp/qr

Scan the displayed QR with WhatsApp (Settings → Linked Devices → Link a Device).

Notes:
- Sessions are stored by `whatsapp-web.js` via `LocalAuth` in `./.wwebjs_auth`.
- For production you'd typically use WhatsApp Cloud API or secure a browserless environment carefully.

Test endpoint (protected)

The project includes a simple protected test endpoint to send a canned message to the default configured number.

- Configure an API key:

```bash
export WHATSAPP_API_KEY="your-dev-key"
export WHATSAPP_TARGET_NUMBER="+351xxxxxxxxx"
```

- To trigger a test message (requires the header `x-api-key` with your key):

```bash
curl -X POST http://localhost:3000/whatsapp/test-send -H "x-api-key: your-dev-key"
```

## Customer-facing QR to start a taxi chat

Dispatchers can show or print a QR code that opens WhatsApp with your taxi number and an optional pre-filled message.

1. Configure the phone number the QR should point to (defaults to `WHATSAPP_TARGET_NUMBER` if not provided):

```bash
export CUSTOMER_QR_PHONE="+351920051725"
export CUSTOMER_QR_MESSAGE="Hi! I need a taxi pickup."
```

2. Open http://localhost:3000/whatsapp/customer-qr to view or print the QR.

The QR image is also served standalone at `/whatsapp/customer-qr-img` (PNG) and the metadata can be fetched from `/whatsapp/customer-qr/info` (includes the wa.me URL and a `data:image/png;base64,...` payload you can embed elsewhere).
