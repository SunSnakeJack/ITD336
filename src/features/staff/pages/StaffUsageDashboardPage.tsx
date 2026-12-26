import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { roomsQuery } from '../../rooms/room.queries'
import { approvalBoxes } from '../approvals/model'
import type { ApprovalBox } from '../approvals/StaffApprovalsPage'
import type { StaffOutletContext } from '../components/StaffLayout'
import { StaffPage, StaffQueryState } from '../components/StaffPage'
import '../dashboard/dashboard.css'
import { DashboardList } from '../dashboard/DashboardList'
import { DayNav } from '../dashboard/DayNav'
import { boxTargets, dayBlocks, dayOf } from '../dashboard/model'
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
  const [box, setBox] = useState<ApprovalBox | null>(null)
  const [row, setRow] = useState<string>()
  const [picked, setPicked] = useState<string>()
  const todayKey = dayOf(now)
  // Nothing picked means "today", so the timeline moves on by itself at midnight.
  const day = picked ?? todayKey
  const showDay = (next: string) => setPicked(next === todayKey ? undefined : next)
  const rows = usage.data ?? []
  const data = approvalBoxes(rows, requests.data ?? [], now)
  const effective = applyRequestStatuses(rows, new Map(requests.data?.map(item => [item.id, item])))
  const blocks = dayBlocks(effective, now, day)
  const targets = box ? boxTargets(box, data, effective, now) : undefined
  const matched = targets && new Set([...targets.values()].flatMap(target => target.blockIds))
  const select = (next: ApprovalBox | null) => { setBox(next); setRow(undefined) }
  const selectRow = (key: string) => {
    setRow(key)
    const target = targets?.get(key)
    if (target?.day) showDay(target.day)
  }
  // Meeting rooms go last; a closed room is still listed when something is on it that day.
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
          return linked ? <button key={key} type="button" data-box={key} aria-pressed={box === key} onClick={() => select(box === key ? null : key)}>{body}</button>
            : <div key={key} data-box={key}>{body}</div>
        })}
      </div>
      <section className="today-timeline" aria-labelledby="today-timeline-title">
        <header>
          <h2 id="today-timeline-title">ตารางห้อง</h2>
          <DayNav day={day} today={todayKey} onChange={showDay} />
        </header>
        <RoomTimeline rooms={listed} blocks={blocks} now={now} showNow={day === todayKey} matched={matched}
          focused={row ? new Set(targets?.get(row)?.blockIds) : undefined} />
      </section>
      {box && linked && <DashboardList key={box} box={box} title={boxes.find(([key]) => key === box)![1]} data={data} now={now}
        selectedRow={row} onSelectRow={selectRow} onClear={() => select(null)} />}
    </StaffQueryState>
  </StaffPage>
}
