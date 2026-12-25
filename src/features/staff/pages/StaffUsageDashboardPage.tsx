import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { roomsQuery } from '../../rooms/room.queries'
import { approvalBoxes } from '../approvals/model'
import type { StaffOutletContext } from '../components/StaffLayout'
import { StaffPage, StaffQueryState } from '../components/StaffPage'
import '../dashboard/dashboard.css'
import { dayBlocks } from '../dashboard/model'
import { RoomTimeline } from '../dashboard/RoomTimeline'
import { staffUsageQuery } from '../reporting/staff-usage.queries'
import { applyRequestStatuses } from '../reporting/staff-usage.utils'
import { getStaffKeyRequests, staffKeyRequestQueryKey } from '../staff-key-request.service'
import { isMeetingRoom } from '../utils/staff-analytics'

const boxes = [
  ['keys', 'คำขอกุญแจรออนุมัติ'], ['meetings', 'จองห้องประชุมรออนุมัติ'], ['holding', 'กำลังถือกุญแจ'],
  ['overdue', 'เลยเวลาคืน'], ['returned', 'คืนแล้ววันนี้'],
] as const
const today = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })

export function StaffUsageDashboardPage() {
  const canOpen = useOutletContext<StaffOutletContext | undefined>()?.canOpen
  const usage = useQuery({ ...staffUsageQuery(), refetchInterval: 30_000 })
  const rooms = useQuery(roomsQuery())
  const requests = useQuery({ queryKey: staffKeyRequestQueryKey, queryFn: getStaffKeyRequests, refetchInterval: 30_000 })
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const rows = usage.data ?? []
  const data = approvalBoxes(rows, requests.data ?? [], now)
  const blocks = dayBlocks(applyRequestStatuses(rows, new Map(requests.data?.map(item => [item.id, item]))), now)
  // Meeting rooms go last; a closed room is still listed when something is on it today.
  const listed = (rooms.data ?? []).filter(room => room.active || blocks.some(block => block.roomId === room.id))
    .sort((a, b) => Number(isMeetingRoom(a)) - Number(isMeetingRoom(b)) || a.code.localeCompare(b.code))
    .map(room => ({ id: room.id, label: isMeetingRoom(room) ? room.name : room.code }))
  const linked = canOpen?.('/staff/approvals') ?? true

  return <StaffPage eyebrow="" title="แดชบอร์ด" description="" hideHeader>
    <h2 className="today-title">ภาพรวมวันนี้ · {today.format(now)}</h2>
    <StaffQueryState loading={usage.isPending || rooms.isPending} error={usage.error || rooms.error} empty={false}>
      <div className="today-boxes">
        {boxes.map(([key, label]) => {
          const body = <><strong>{key === 'keys' && !requests.data ? '—' : data[key].length}</strong><span>{label}</span></>
          return linked ? <Link key={key} data-box={key} to={`/staff/approvals?box=${key}`}>{body}<i aria-hidden="true">›</i></Link>
            : <div key={key} data-box={key}>{body}</div>
        })}
      </div>
      <section className="today-timeline" aria-labelledby="today-timeline-title">
        <h2 id="today-timeline-title">ตารางใช้ห้องวันนี้</h2>
        <RoomTimeline rooms={listed} blocks={blocks} now={now} />
      </section>
    </StaffQueryState>
  </StaffPage>
}
