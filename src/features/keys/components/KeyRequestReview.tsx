import type { ReactNode } from 'react'
import { RequestStepper } from '../../../shared/components/RequestStepper'
import { formatThaiDate } from '../utils/format-thai-date'
import '../../../shared/components/FlowPage.css'
import '../../../shared/components/FlowActions.css'
import './KeyFlow.css'

interface KeyRequestReviewProps {
  roomCode: string
  requesterName: string
  requesterEmail: string
  requesterStatus: string
  date: string
  startTime: string
  endTime: string
  purpose: string
  courseCode?: string
  lecturerName?: string
  submitting: boolean
  aside?: ReactNode
  error?: string
  onBack: () => void
  onConfirm: () => void
}

export function KeyRequestReview(props: KeyRequestReviewProps) {
  const { submitting, error, onBack, onConfirm } = props
  const rows = [
    ['ห้อง', props.roomCode], ['วันที่', formatThaiDate(props.date)],
    ['เวลาเบิก', `${props.startTime} น.`], ['เวลาคืน', `${props.endTime} น.`],
    ['ผู้เบิก', props.requesterName], ['สถานะ', props.requesterStatus], ['อีเมล', props.requesterEmail],
    ['วัตถุประสงค์', props.purpose], ['รหัสวิชา', props.courseCode], ['อาจารย์ผู้สอน', props.lecturerName],
  ].filter((row): row is [string, string] => Boolean(row[1]))
  return (
    <section className="key-request-entry key-request-review flow-page">
      <header><h1>ตรวจสอบข้อมูล</h1></header>
      <RequestStepper step={2} label="ขั้นตอนการเบิกกุญแจ" />
      <dl className="flow-card flow-rows">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="key-review-actions key-pair-actions">
        <button type="button" disabled={submitting} onClick={onBack}>กลับไปแก้ไข</button>
        <button className="primary-action review-confirm-action" type="button" disabled={submitting} onClick={onConfirm}>
          {submitting ? 'กำลังส่งคำขอ…' : 'ยืนยันการเบิก'}
        </button>
      </div>
      {error && <p className="panel-error" role="alert">{error}</p>}
      {props.aside}
    </section>
  )
}
