import { Booking } from '../../interfaces/booking.interface';

class BookingService {
  private bookings: Map<string, Booking> = new Map();

  createBooking(userPhone: string, pickup: string, dropoff: string): Booking {
    const id = `bk_${Date.now()}`;
    const booking: Booking = {
      id,
      userPhone,
      pickup,
      dropoff,
      confirmed: true,
      createdAt: Date.now()
    };
    this.bookings.set(id, booking);
    return booking;
  }

  getBooking(id: string) {
    return this.bookings.get(id) || null;
  }

  listBookings() {
    return Array.from(this.bookings.values());
  }
}

export const bookingService = new BookingService();
