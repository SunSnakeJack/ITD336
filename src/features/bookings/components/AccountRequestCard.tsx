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
  title, status, editing, time, purpose, purposeLabel, actions, articleProps,
}: CardProps) {
  return <article {...articleProps} className={editing ? 'account-request-card is-editing' : 'account-request-card'}>
    <header className="account-request-card-header">
      <div className="account-request-card-room">
        <RequestIcon />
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

function RequestIcon() {
  return <span className="account-request-card-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 3l13 2v14L5 21V3Zm9 9h.1"/>
    </svg>
  </span>
}

export function AccountRequestAction({ variant, children, ...props }: ComponentProps<'button'> & {
  variant: 'return' | 'cancel' | 'edit' | 'neutral' | 'save'
}) {
  return <button {...props} type="button" className={`account-request-action account-request-action-${variant}`}>
    {(variant === 'return' || variant === 'cancel' || variant === 'edit') && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      {variant === 'return'
        ? <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>
        : variant === 'edit' ? <path d="m4 16-1 5 5-1L21 7l-4-4ZM14 6l4 4"/>
          : <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>}
    </svg>}
    {children}
  </button>
}
