import type { Message } from 'whatsapp-web.js';
import { sessionService } from '../session/memory-session.service';
import { bookingService } from '../booking/booking.service';
import { logger } from '../../utils/logger';

function phoneFromWhatsAppId(from: string) {
  return from.split('@')[0];
}

function formatLocation(raw?: string | null) {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Not provided';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function isNonTextMessage(message: Message, bodyRaw: string) {
  const type = (message as any)?.type;
  if ((message as any)?.hasMedia) return true;
  if (type && type !== 'chat' && type !== 'text') return true;
  if (bodyRaw.startsWith('data:')) return true;
  return bodyRaw;
}

function textPromptForState(state: string) {
  if (state === 'awaiting_pickup') {
    return 'Please type the pickup location as text (address or landmark).';
  }
  if (state === 'awaiting_dropoff') {
    return 'Please type the drop-off location as text.';
  }
  if (state === 'awaiting_confirm') {
    return 'Please reply with "yes" or "no".';
  }
  return 'Please send the requested information as text.';
}

export async function handleMessage(message: Message) {
  try {
    const from = message.from || '';
    const bodyRaw = (message.body || '').toString().trim();
    const body = bodyRaw.toLowerCase();
    const phone = phoneFromWhatsAppId(from);
    const session = sessionService.getSession(phone);

    logger.info(`Incoming message from ${phone}: "${bodyRaw}" (state=${session.state})`);

    if (!bodyRaw) {
      await message.reply(textPromptForState(session.state));
      return;
    }

    if (isNonTextMessage(message, bodyRaw)) {
      await message.reply(`It looks like you sent an attachment or media. ${textPromptForState(session.state)}`);
      return;
    }

    if (session.state === 'idle') {
      if (body === 'ride' || body === 'book') {
        sessionService.updateSession(phone, { state: 'awaiting_pickup', data: {} });
        await message.reply('Great — let\'s book your ride. Where should I pick you up? Please reply with an address or landmark.');
        return;
      }

      // Not in a flow
      await message.reply('Hi! To book a taxi, reply with "ride".');
      return;
    }

    if (session.state === 'awaiting_pickup') {
      const pickup = bodyRaw;
      sessionService.updateSession(phone, { state: 'awaiting_dropoff', data: { pickup } });
      await message.reply(`Pickup location noted:\n📍 ${formatLocation(pickup)}\nWhere should we drop you off?`);
      return;
    }

    if (session.state === 'awaiting_dropoff') {
      const dropoff = bodyRaw;
      const pickup = session.data?.pickup || 'Unknown';
      sessionService.updateSession(phone, { state: 'awaiting_confirm', data: { pickup, dropoff } });
      await message.reply(
        `Great! Here is what I have:\n📍 Pickup: ${formatLocation(pickup)}\n🏁 Drop-off: ${formatLocation(dropoff)}\nReply with "yes" to confirm or "no" to cancel.`
      );
      return;
    }

    if (session.state === 'awaiting_confirm') {
      if (body === 'yes' || body === 'y') {
        const { pickup, dropoff } = session.data || {};
        const payload = {
          user: phone,
          pickup: formatLocation(pickup),
          dropoff: formatLocation(dropoff)
        };
        const booking = bookingService.createBooking(phone, pickup, dropoff);
        sessionService.clearSession(phone);
        logger.info(`Booking payload ready: ${JSON.stringify(payload)}`);
        await message.reply(
          `Your ride is confirmed ✅\nBooking ID: ${booking.id}\n📍 Pickup: ${payload.pickup}\n🏁 Drop-off: ${payload.dropoff}\nWe will notify you when a driver is assigned.`
        );
        return;
      }

      if (body === 'no' || body === 'n') {
        sessionService.clearSession(phone);
        await message.reply('Booking cancelled. If you want to start again, reply with "ride".');
        return;
      }

      await message.reply('Please reply with "yes" to confirm the booking or "no" to cancel.');
      return;
    }

    // fallback
    await message.reply('I did not understand that. To start a booking reply with "ride".');
  } catch (err) {
    logger.error('Error handling incoming message', err as any);
    try { await message.reply('Sorry, something went wrong processing your message.'); } catch (_) {}
  }
}
