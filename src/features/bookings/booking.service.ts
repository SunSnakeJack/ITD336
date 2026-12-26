import { supabase, unwrap } from '../../lib/supabase/client'
import type { AdminBooking, Booking, BookingStatus, CreateBookingInput, MyBooking, RpcResult } from './booking.types'
export async function getMyBookings(): Promise<MyBooking[]> {
  await reconcileExpiredBookings()
  const rows = await unwrap<Array<{ id:string|null;room_id:string|null;booking_code:string|null;room_code:string|null;room_name:string|null;starts_at:string|null;ends_at:string|null;purpose:string|null;requires_key:boolean|null;status:BookingStatus|null;approval_deadline_basis?:string|null }>>(supabase.from('booking_details_v').select('id,room_id,booking_code,room_code,room_name,starts_at,ends_at,purpose,requires_key,status,approval_deadline_basis').order('starts_at',{ascending:false}))
  return rows.filter((row) => row.id && row.starts_at && row.ends_at && row.status).map((row) => ({ id:row.id as string,roomId:row.room_id??'',bookingCode:row.booking_code??'—',roomCode:row.room_code??'—',roomName:row.room_name??'—',startsAt:row.starts_at as string,endsAt:row.ends_at as string,purpose:row.purpose??'—',requiresKey:Boolean(row.requires_key),status:row.status as BookingStatus, approvalDeadlineBasis: row.approval_deadline_basis === 'START' ? 'START' : 'END' }))
}
/** Latest rejection reason per booking; RLS only returns the viewer's own history. */
export async function getRejectionReasons(bookingIds: string[]) {
  const rows = await unwrap<Array<{ booking_id: string; reason: string | null }>>(supabase.from('booking_status_history')
    .select('booking_id,reason').in('booking_id', bookingIds).eq('new_status', 'REJECTED').order('created_at', { ascending: true }))
  return Object.fromEntries(rows.flatMap(row => row.reason?.trim() ? [[row.booking_id, row.reason.trim()]] : [])) as Record<string, string>
}
export const getBookingById = (id:string) => unwrap<Booking>(supabase.from('bookings').select('*').eq('id',id).single())
export const getPendingBookings = () => unwrap<Booking[]>(supabase.from('bookings').select('*').eq('status','PENDING').order('created_at'))
export async function getAdminBookings(): Promise<AdminBooking[]> {
  await reconcileExpiredBookings()
  const rows = await unwrap<Array<{ id:string|null; booking_code:string|null; room_code:string|null; room_name:string|null; room_user_name:string|null; starts_at:string|null; ends_at:string|null; purpose:string|null; requires_key:boolean|null; status:Booking['status']|null; created_at:string|null }>>(supabase.from('booking_details_v').select('id,booking_code,room_code,room_name,room_user_name,starts_at,ends_at,purpose,requires_key,status,created_at').order('created_at',{ascending:false}))
  return rows.filter((row) => row.id && row.starts_at && row.ends_at && row.status).map((row) => ({ id:row.id as string, bookingCode:row.booking_code ?? '—', roomCode:row.room_code ?? '—', roomName:row.room_name ?? '—', userName:row.room_user_name ?? '—', startsAt:row.starts_at as string, endsAt:row.ends_at as string, purpose:row.purpose ?? '—', requiresKey:Boolean(row.requires_key), status:row.status as Booking['status'], createdAt:row.created_at ?? '' }))
}
export async function reconcileExpiredBookings(){const {error}=await supabase.rpc('reconcile_expired_bookings' as never);if(error)throw new Error(error.message)}
export async function createBooking(input: CreateBookingInput) {
  try {
    return await unwrap<RpcResult>(supabase.rpc('create_booking',{p_room_id:input.roomId,p_starts_at:input.startsAt,p_ends_at:input.endsAt,p_purpose:input.purpose,p_requires_key:input.requiresKey??false,p_notes:input.notes??undefined}))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (message.includes('ROOM_UNAVAILABLE') || message.includes('BOOKING_NOT_OVERRIDEABLE')) throw new Error('ช่วงเวลานี้มีการใช้งานห้องแล้ว')
    if (message.includes('ADVANCE_BOOKING_LIMIT_EXCEEDED')) throw new Error('วันที่เลือกอยู่นอกช่วงที่เปิดจอง')
    if (message.includes('OUTSIDE_OPERATING_HOURS')) throw new Error('ช่วงเวลานี้อยู่นอกเวลาที่เปิดให้ใช้งานห้อง')
    if (message.includes('INVALID_ROOM_SLOT_RANGE')) throw new Error('ช่วงเวลาที่เลือกไม่ตรงกับช่วงที่เปิดจอง กรุณาเลือกเวลาใหม่')
    if (message.includes('ROOM_BOOKING_DISABLED')) throw new Error('ห้องนี้ปิดรับการจองชั่วคราว')
    if (message.includes('INVALID_TIME_RANGE')) throw new Error('กรุณาเลือกช่วงเวลาในอนาคตให้ถูกต้อง')
    if (message.includes('BOOKING_ROLE_REQUIRED')) throw new Error('บัญชีนี้ไม่มีสิทธิ์จองห้องประชุม')
    throw error
  }
}
export const approveBooking = (id:string,reason?:string) => unwrap<RpcResult>(supabase.rpc('approve_booking',{p_booking_id:id,p_reason:reason}))
export const rejectBooking = (id:string,reason:string) => unwrap<RpcResult>(supabase.rpc('reject_booking',{p_booking_id:id,p_reason:reason}))
export async function cancelBooking(id:string,reason:string){try{return await unwrap<RpcResult>(supabase.rpc('cancel_booking',{p_booking_id:id,p_reason:reason}))}catch(error){const message=error instanceof Error?error.message:String(error);if(message.includes('BOOKING_KEY_RETURN_REQUIRED'))throw new Error('กรุณาคืนกุญแจก่อนยกเลิกการจอง');if(message.includes('BOOKING_ALREADY_ENDED'))throw new Error('รายการจองนี้สิ้นสุดแล้วและไม่สามารถยกเลิกได้');throw error}}
