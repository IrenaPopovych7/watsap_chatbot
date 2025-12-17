import express from 'express';
import {
	getQr,
	getStatus,
	sendMessage,
	getDebug,
	testSend,
	getCustomerQrPage,
	getCustomerQrImage,
	getCustomerQrInfo
} from '../controllers/whatsapp.controller';
import { getChatPage, eventsStream } from '../controllers/chat.controller';
import { requireApiKey } from '../middleware/api-key.middleware';

const router = express.Router();

router.get('/qr', getQr);
router.get('/chat', getChatPage);
router.get('/customer-qr', getCustomerQrPage);
router.get('/customer-qr-img', getCustomerQrImage);
router.get('/customer-qr/info', getCustomerQrInfo);
router.get('/status', getStatus);
router.get('/debug', getDebug);
router.get('/events', eventsStream);
router.get('/qr-img', async (_req, res) => {
	try {
		const buf = await (await import('../services/whatsapp/whatsapp.service')).whatsappService.getQrPngBuffer();
		if (!buf) return res.status(204).send('No QR available');
		res.setHeader('Content-Type', 'image/png');
		// Force no-cache
		res.setHeader('Cache-Control', 'no-store');
		return res.send(buf);
	} catch (err) {
		return res.status(500).json({ error: 'Failed to generate QR image' });
	}
});

router.post('/test-send', requireApiKey, testSend);
router.post('/send', sendMessage);

export default router;
