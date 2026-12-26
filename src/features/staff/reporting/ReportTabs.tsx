import { Link, useSearchParams } from 'react-router-dom'

export function ReportTabs() {
  const [params] = useSearchParams()
  const records = params.get('tab') === 'records'
  return <nav className="report-tabs usage-no-print" aria-label="ส่วนของรายงานสถิติ">
    <Link to="/staff/reports" aria-current={records ? undefined : 'page'}>สรุปสถิติ</Link>
    <Link to="/staff/reports?tab=records" aria-current={records ? 'page' : undefined}>รายการบันทึก</Link>
  </nav>
}
