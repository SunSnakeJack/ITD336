import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import type { KeyBoardStatus } from '../utils/key-board'

export type KeyBoardFilter = 'all' | 'available' | 'booked' | 'taken' | 'overdue'

const filters: Array<{ id: KeyBoardFilter; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' }, { id: 'available', label: 'อยู่ที่แผง' }, { id: 'booked', label: 'มีการจอง' },
  { id: 'taken', label: 'ถูกเบิกไป' }, { id: 'overdue', label: 'เลยเวลาคืน' },
]

export const matchesFilter = (status: KeyBoardStatus, filter: KeyBoardFilter) =>
  filter === 'all' || status === filter || (filter === 'booked' && status === 'pending')

export function KeyBoardStats({ entries, value, onChange }: {
  entries: KeyBoardEntry[]; value: KeyBoardFilter; onChange: (next: KeyBoardFilter) => void
}) {
  const ready = entries.every(entry => entry.schedule !== 'loading' && entry.schedule !== 'checking')
  return <div className="key-board-stats" role="group" aria-label="กรองสถานะกุญแจ">
    {filters.map(filter => <button key={filter.id} type="button" data-filter={filter.id}
      aria-pressed={value === filter.id} onClick={() => onChange(value === filter.id ? 'all' : filter.id)}>
      <strong>{ready ? entries.filter(entry => matchesFilter(entry.status, filter.id)).length : '–'}</strong>
      <span>{filter.label}</span>
    </button>)}
  </div>
}
