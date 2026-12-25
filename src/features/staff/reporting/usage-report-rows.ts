import { staffUsageStatus, usageStatusLabels } from './staff-usage.utils'
import type { StaffUsageRow, UsageCategory } from './staff-usage.types'

export interface UsageReportRow { cells: string[]; tone: '' | 'late' | 'overdue' }
export interface UsageReportSummary { total: number; done: number; late: number; overdue: number; other: number }

const zone = 'Asia/Bangkok'
const date = new Intl.DateTimeFormat('th-TH-u-nu-latn', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: zone })
const dayMonth = new Intl.DateTimeFormat('th-TH-u-nu-latn', { day: '2-digit', month: '2-digit', timeZone: zone })
const time = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone })
const categories: Record<UsageCategory, string> = { MEETING: 'ห้องประชุม', GENERAL_LAB: 'ปฏิบัติการทั่วไป', SPECIAL_LAB: 'ปฏิบัติการพิเศษ' }

export function toUsageReportRows(rows: StaffUsageRow[], purpose: (row: StaffUsageRow) => string, now: number) {
  const summary: UsageReportSummary = { total: rows.length, done: 0, late: 0, overdue: 0, other: 0 }
  const result = rows.map((row, index): UsageReportRow => {
    const status = staffUsageStatus(row, now)
    const tone = status === 'RETURNED_LATE' ? 'late' : status === 'LATE' ? 'overdue' : ''
    if (tone) summary[tone] += 1
    else if (status === 'RETURNED' || status === 'COMPLETED') summary.done += 1
    else summary.other += 1
    const start = new Date(row.startsAt)
    // A time on another day than the start carries its date.
    const at = (value: string) => {
      const moment = new Date(value)
      return `${date.format(moment) === date.format(start) ? '' : `${dayMonth.format(moment)} `}${time.format(moment)}`
    }
    const returned = row.returnedAt ? at(row.returnedAt) : row.source === 'BOOKING' ? '—' : 'ยังไม่คืน'
    return {
      tone,
      cells: [String(index + 1), date.format(start), `${row.roomCode}\n${categories[row.roomCategory]}`, purpose(row), row.userName,
        `${time.format(start)}–${at(row.endsAt)}\nคืน ${returned}`, (usageStatusLabels as Record<string, string>)[status] ?? status],
    }
  })
  return { rows: result, summary }
}
