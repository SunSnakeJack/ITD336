type Tone = 'approved' | 'waiting' | 'rejected' | 'cancelled' | 'superseded' | 'due'

const paths: Record<Tone, string> = {
  approved: 'm5 12 4.5 4.5L19 7',
  waiting: 'M7 3h10M7 21h10M8 3v3l4 6-4 6v3M16 3v3l-4 6 4 6v3',
  rejected: 'm6 6 12 12M18 6 6 18',
  cancelled: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M6.3 6.3l11.4 11.4',
  superseded: 'M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4',
  due: 'M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 2.5 6.5h-17C4.500 15.500 6 14 6 10M10 20a2 2 0 0 0 4 0',
}

const tones: Array<[RegExp, Tone]> = [
  [/_(APPROVED|CONFIRMED|RETURNED|RETURN_VERIFIED|IN_USE)$/, 'approved'], [/_(SUBMITTED|CREATED)$/, 'waiting'], [/_REJECTED$/, 'rejected'],
  [/_CANCELLED$/, 'cancelled'], [/_SUPERSEDED$/, 'superseded'], [/_(ENDING_SOON|ENDED|STARTING_SOON|START_TIME|DUE)$/, 'due'],
]

/** Unknown types keep the empty circle so titles stay aligned. */
export function NotificationIcon({ type }: { type: string }) {
  const tone = tones.find(([pattern]) => pattern.test(type))?.[1]
  return <span className="notification-icon" data-tone={tone} aria-hidden="true">
    {tone && <svg viewBox="0 0 24 24"><path d={paths[tone]} /></svg>}
  </span>
}
