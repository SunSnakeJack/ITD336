import type { ReactNode } from 'react'
import { RequestStepper } from '../../../shared/components/RequestStepper'
import { FlowResult } from '../../../shared/components/FlowResult'
import { formatThaiDate } from '../utils/format-thai-date'
import { bangkokDateKey } from '../utils/key-catalog-time'

interface KeyRequestSuccessProps {
  catalogPath: string
  requestCode: string
  status: 'APPROVED' | 'PENDING_APPROVAL'
  roomCode: string
  date: string
  startTime: string
  endTime: string
  purpose: string
  aside?: ReactNode
}

export function KeyRequestSuccess({ catalogPath, requestCode, status, roomCode, date, startTime, endTime, purpose, aside }: KeyRequestSuccessProps) {
  const pending = status === 'PENDING_APPROVAL'
  const day = date === bangkokDateKey(new Date()) ? '' : `${formatThaiDate(date)} · `

  return <section className="key-request-entry key-request-success flow-page">
    <header><h1>ผลคำขอ</h1></header>
    <RequestStepper step={3} label="ขั้นตอนการเบิกกุญแจ" />
    <FlowResult pending={pending}
      title={pending ? 'ส่งคำขอแล้ว รออนุมัติ' : 'เบิกกุญแจสำเร็จ'}
      subtitle={pending ? 'ระบบจะแจ้งผลทางอีเมลและกระดิ่งแจ้งเตือน' : `รับกุญแจได้ตามเวลา ${startTime} น.`}
      rows={[['เลขคำขอ', requestCode], ['ห้อง', roomCode], ['เวลา', `${day}${startTime}–${endTime} น.`], ['วัตถุประสงค์', purpose]]}
      next={pending ? 'กรุณารอเจ้าหน้าที่ตรวจสอบและอนุมัติคำขอ เมื่อได้รับอนุมัติแล้วจึงรับกุญแจตามเวลาที่กำหนด'
        : 'รับกุญแจที่สำนักงานคณะเทคโนโลยีสารสนเทศ ชั้น 4 และคืนภายในเวลาสิ้นสุด'}
      back={{ to: catalogPath, label: 'กลับแผงกุญแจ' }} history="/account/requests?tab=keys" />
    {aside}
  </section>
}
