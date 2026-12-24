import { queryOptions } from '@tanstack/react-query'
import { getAdminBookings, getBookingById, getMyBookings, getPendingBookings, getRejectionReasons } from './booking.service'
export const bookingKeys={mine:['bookings','mine'] as const,detail:(id:string)=>['bookings','detail',id] as const,pending:['bookings','pending'] as const,admin:['bookings','admin'] as const}
export const myBookingsQuery=()=>queryOptions({queryKey:bookingKeys.mine,queryFn:getMyBookings})
export const bookingQuery=(id:string)=>queryOptions({queryKey:bookingKeys.detail(id),queryFn:()=>getBookingById(id)})
export const pendingBookingsQuery=()=>queryOptions({queryKey:bookingKeys.pending,queryFn:getPendingBookings})
export const adminBookingsQuery=()=>queryOptions({queryKey:bookingKeys.admin,queryFn:getAdminBookings})

export const rejectionReasonsQuery=(ids:string[])=>queryOptions({queryKey:[...bookingKeys.mine,'rejection-reasons',ids],queryFn:()=>getRejectionReasons(ids),enabled:ids.length>0})
