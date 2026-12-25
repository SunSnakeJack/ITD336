import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import type { AccountRequestStatus } from '../account-request-status'
import './AccountRequestCard.css'

const thaiDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })
const thaiWeekday = new Intl.DateTimeFormat('th-TH', { weekday: 'long', timeZone: 'Asia/Bangkok' })
const thaiClock = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Bangkok' })

function formatRange(start: string, end: string) {
  const first = new Date(start)
  const last = new Date(end)
  const day = thaiDate.format(first)
  const lastDay = thaiDate.format(last)
  const label = day === thaiDate.format(new Date()) ? 'วันนี้' : `${thaiWeekday.format(first).replace('วัน', '')} ${day}`
  return `${label} ${day === thaiDate.format(new Date()) ? '' : '· '}${thaiClock.format(first)}–${day === lastDay ? '' : `${lastDay} · `}${thaiClock.format(last)} น.`
}

interface CardProps {
  title: string
  status: AccountRequestStatus
  editing?: boolean
  time: ReactNode
  purpose: ReactNode
  purposeLabel?: string
  actions?: ReactNode
  kind?: 'booking' | 'key'
  articleProps?: ComponentProps<'article'>
}

export function AccountRequestTime({ start, end }: { start: string; end: string }) {
  return <time dateTime={start}>{formatRange(start, end)}</time>
}

/** Two-line summary; the toggle only appears when the text really is cut off. */
function PurposeText({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || expanded) return
    const measure = () => setClipped(node.scrollHeight > node.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [children, expanded])
  return <div className="account-request-card-purpose">
    <p ref={ref} className={expanded ? undefined : 'is-clamped'}>{label && `${label}: `}{children}</p>
    {(clipped || expanded) && <button type="button" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>{expanded ? 'ย่อ' : 'ดูเต็ม'}</button>}
  </div>
}

export function AccountRequestCard({
  title, status, kind = 'booking', editing, time, purpose, purposeLabel, actions, articleProps,
}: CardProps) {
  return <article {...articleProps} className={editing ? 'account-request-card is-editing' : 'account-request-card'}>
    <header className="account-request-card-header">
      <div className="account-request-card-room">
        <RequestIcon kind={kind} tone={status.tone} />
        <h3>{title}</h3>
      </div>
      <span className="account-request-card-status" data-tone={status.tone}>{status.label}</span>
    </header>
    <div className="account-request-card-time">{time}</div>
    <footer className="account-request-card-footer">
      {editing ? <div>{purpose}</div> : <PurposeText label={purposeLabel ?? 'วัตถุประสงค์'}>{purpose}</PurposeText>}
      {actions && <div className="account-request-card-actions">{actions}</div>}
    </footer>
  </article>
}

const keyPaths = <><circle cx="6.25" cy="12.92" r="4.58"/><path d="m9.5 9.67 8-8m-4.58 4.58 2.5 2.5 2.92-2.92-2.5-2.5"/></>

function RequestIcon({ kind, tone }: { kind: 'booking' | 'key'; tone: AccountRequestStatus['tone'] }) {
  return <span className="account-request-card-icon" data-kind={kind} data-tone={tone} aria-hidden="true">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {kind === 'key' ? keyPaths : <path d="M13.33 17.5v-1.67a3.33 3.33 0 0 0-3.33-3.33H5a3.33 3.33 0 0 0-3.33 3.33v1.67M18.33 17.5v-1.67a3.33 3.33 0 0 0-2.5-3.22M13.33 2.61a3.33 3.33 0 0 1 0 6.46M10.83 5.83a3.33 3.33 0 1 1-6.66 0 3.33 3.33 0 0 1 6.66 0Z"/>}
    </svg>
  </span>
}

export function AccountRequestAction({ variant, icon, children, ...props }: ComponentProps<'button'> & {
  variant: 'return' | 'cancel' | 'edit' | 'neutral' | 'save'; icon?: 'calendar'
}) {
  return <button {...props} type="button" className={`account-request-action account-request-action-${variant}`}>
    {variant === 'return' && <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">{keyPaths}</svg>}
    {variant === 'cancel' && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>}
    {variant === 'edit' && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      {icon === 'calendar' ? <path d="M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm11-2v4M8 2v4M3 10h18m-9 3v4l2 1"/> : <path d="m4 16-1 5 5-1L21 7l-4-4ZM14 6l4 4"/>}
    </svg>}
    {children}
  </button>
}
