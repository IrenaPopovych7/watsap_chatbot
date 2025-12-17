export interface Booking {
  id: string;
  userPhone: string;
  pickup: string;
  dropoff: string;
  confirmed: boolean;
  createdAt: number;
}
