import { useQueries, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { AuthIdentity } from '../../auth/auth.types'
import { hasViewerPermission, keyRequestPermission, useViewerPermissions } from '../../auth/viewer-permissions.queries'
import { roomSlotTimes } from '../../schedules/request-time-options'
import { publicScheduleEventsQuery } from '../../schedules/schedule.queries'
import type { ScheduleRoom } from '../../schedules/schedule.types'
import type { KeyTagSchedule } from '../components/KeyRoomTagCard'
import { keyRequestTimingPolicyQuery, myKeyRequestsQuery, publicKeyRequestHistoryQuery } from '../key.queries'
import { keyBoardState, type KeyBoardState } from '../utils/key-board'
import { bangkokDateKey, freeRangesForBangkokDay } from '../utils/key-catalog-time'

export interface KeyBoardEntry extends KeyBoardState {
  room: ScheduleRoom
  schedule: KeyTagSchedule
  available: string[]
  /** Request form link for the next free slot, when the viewer may request this room. */
  requestPath?: string
  needsSignIn: boolean
  denied: boolean
}

type Service = 'open' | 'loading' | 'error'

export function useKeyBoard(rooms: ScheduleRoom[], identity: AuthIdentity | null,
  serviceOf: (roomId: string) => Service | 'closed', enabled: boolean): KeyBoardEntry[] {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const date = bangkokDateKey(now)
  const access = useViewerPermissions(identity)
  const timing = useQuery({ ...keyRequestTimingPolicyQuery(), enabled })
  const mine = useQuery({ ...myKeyRequestsQuery(), enabled: enabled && Boolean(identity), refetchInterval: 15_000 })
  const active = enabled ? rooms : []
  const denied = (room: ScheduleRoom) => Boolean(identity && access.isSuccess
    && !hasViewerPermission(access.data, keyRequestPermission(room.requiresSsoForKeyRequest)))
  const readable = (room: ScheduleRoom) => serviceOf(room.id) === 'open' && !denied(room) && !access.isPending
  const events = useQueries({ queries: active.map(room => ({
    ...publicScheduleEventsQuery({ roomId: room.id, from: date, to: date }), enabled: readable(room) })) })
  const history = useQueries({ queries: active.map((room, index) => ({
    ...publicKeyRequestHistoryQuery(room.id), enabled: readable(room) && room.active && Boolean(events[index]?.isSuccess) })) })

  return active.map((room, index) => {
    const service = serviceOf(room.id)
    const event = events[index]
    const schedule: KeyTagSchedule = service !== 'open' ? service : denied(room) ? 'denied'
      : access.isPending ? 'checking' : access.isError ? 'error'
      : event?.isSuccess ? 'ready' : event?.isError ? 'error' : 'loading'
    const available = event?.isSuccess
      ? freeRangesForBangkokDay(event.data, date, now, timing.data ?? false, room.operatingHours) : []
    const slots = roomSlotTimes(room.operatingHours)
    const first = slots.slice(0, -1).findIndex((time, slot) =>
      available.some(free => time >= free.slice(0, 5) && slots[slot + 1] <= free.slice(6, 11)))
    const permitted = hasViewerPermission(access.data, keyRequestPermission(room.requiresSsoForKeyRequest))
    const canRequest = room.active && schedule === 'ready' && first >= 0
    return {
      ...keyBoardState({
        room, serviceClosed: service === 'closed', events: event?.data ?? [],
        history: history[index]?.data ?? [], mine: mine.data ?? [], now,
      }),
      room, schedule, available,
      denied: denied(room),
      needsSignIn: !identity && (Boolean(room.requiresLoginForKeyRequest) || !permitted),
      requestPath: canRequest ? `/keys/rooms/${room.id}/request?date=${date}&start=${slots[first]}&end=${slots[first + 1]}` : undefined,
    }
  })
}
