import { Link } from 'react-router-dom'
import './FlowPage.css'
import './FlowActions.css'

/** Result screen of a borrow or booking request. */
export function FlowResult({ pending, title, subtitle, rows, next, back, history }: {
  pending: boolean
  title: string
  subtitle: string
  rows: Array<[label: string, value: string]>
  next: string
  back: { to: string; label: string }
  history: string
}) {
  return <>
    <div className="flow-card flow-result-card" role="status">
      <span className={pending ? 'flow-result-icon is-pending' : 'flow-result-icon'} aria-hidden="true">
        <svg viewBox="0 0 24 24">{pending ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> : <path d="m5 12 5 5 9-10" />}</svg>
      </span>
      <h2>{title}</h2>
      <p className="flow-muted">{subtitle}</p>
    </div>
    <dl className="flow-card flow-rows">
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <p className="flow-card flow-next">ขั้นตอนถัดไป: {next}</p>
    <div className="key-pair-actions flow-result-actions">
      <Link to={back.to}>{back.label}</Link>
      <Link className="primary-action" to={history}>ดูประวัติ</Link>
    </div>
  </>
}
