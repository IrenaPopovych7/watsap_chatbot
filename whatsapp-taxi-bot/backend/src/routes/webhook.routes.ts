import express from 'express';
import { verifyWebhook, receiveWebhook } from '../controllers/webhook.controller';

const router = express.Router();

router.get('/', verifyWebhook);
router.post('/', receiveWebhook);

export default router;
