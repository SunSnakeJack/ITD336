import { queryOptions } from '@tanstack/react-query'
import { execute, supabase } from '../../lib/supabase/client'
import type { Notification } from './notification.types'

export const NOTIFICATION_PAGE_SIZE = 20
export type NotificationFilter = 'all' | 'unread'
export interface NotificationPage { items: Notification[]; total: number }

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (filter: NotificationFilter, limit: number) => ['notifications', 'list', filter, limit] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
}

/** Newest `limit` rows plus how many exist in total. */
export async function getNotificationPage(filter: NotificationFilter, limit: number): Promise<NotificationPage> {
  let query = supabase.from('notifications').select('*', { count: 'exact' })
  if (filter === 'unread') query = query.is('read_at', null)
  const { data, error, count } = await query
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(0, limit - 1)
  if (error) throw new Error(error.message)
  return { items: (data ?? []) as Notification[], total: count ?? 0 }
}

/** Counts without downloading any row. */
export async function getUnreadNotificationCount() {
  const { error, count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)
  if (error) throw new Error(error.message)
  return count ?? 0
}

export const markNotificationRead = (id: string) => execute(supabase.rpc('mark_notification_read', { p_notification_id: id }))
export const markAllNotificationsRead = () => execute(supabase.rpc('mark_all_notifications_read' as never))

const refreshInterval = 60_000
export const notificationPageQuery = (filter: NotificationFilter, limit: number) => queryOptions({
  queryKey: notificationKeys.list(filter, limit),
  queryFn: () => getNotificationPage(filter, limit),
  refetchInterval: refreshInterval,
  // Keep the rows on screen while loading more, but never show one tab's rows under the other.
  placeholderData: (previous, previousQuery) => previousQuery?.queryKey[2] === filter ? previous : undefined,
})
export const unreadCountQuery = () => queryOptions({ queryKey: notificationKeys.unreadCount, queryFn: getUnreadNotificationCount, refetchInterval: refreshInterval })
