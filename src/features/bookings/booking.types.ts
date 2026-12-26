export type BookingStatus='PENDING'|'APPROVED'|'REJECTED'|'CANCELLED'|'IN_USE'|'COMPLETED'|'NO_SHOW'|'SUPERSEDED'
export interface Booking { id:string; booking_code:string; requester_id:string; room_id:string; starts_at:string; ends_at:string; purpose:string; notes:string|null; status:BookingStatus; requires_key:boolean; created_at:string; updated_at:string }
export interface CreateBookingInput { roomId:string; startsAt:string; endsAt:string; purpose:string; requiresKey?:boolean; notes?:string|null }
export interface RpcResult { id:string; status:string; booking_code?:string; key_id?:string }
export interface AdminBooking { id:string; bookingCode:string; roomCode:string; roomName:string; userName:string; startsAt:string; endsAt:string; purpose:string; requiresKey:boolean; status:BookingStatus; createdAt:string }
export interface MyBooking { id:string; roomId:string; bookingCode:string; roomCode:string; roomName:string; startsAt:string; endsAt:string; purpose:string; requiresKey:boolean; status:BookingStatus; approvalDeadlineBasis?:'START'|'END' }
