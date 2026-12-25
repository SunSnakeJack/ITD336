import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { KEY_BOARD_LABELS, LATE_KEY_WARNING, keyBoardDetail, offersLaterSlot } from '../utils/key-board'
import { KeyEntryActions } from './KeyEntryActions'
import { useKeyActions } from './useKeyActions'

export function KeyBoardList({ entries }: { entries: KeyBoardEntry[] }) {
  const actions = useKeyActions()

  return <>
    <div className="key-board-list">
      <h2>สถานะกุญแจวันนี้</h2>
      {entries.length === 0 && <p className="key-board-empty">ไม่มีกุญแจในสถานะนี้</p>}
      <ul>{entries.map(entry => <li key={entry.room.id} data-status={entry.status}>
        <strong>{entry.room.code}</strong>
        <span className="key-board-detail">{keyBoardDetail(entry)}</span>
        <span className="key-board-chip">{KEY_BOARD_LABELS[entry.status]}</span>
        <span className="key-board-actions">
          <KeyEntryActions entry={entry} onAction={actions.open} onLogin={actions.signIn} />
        </span>
        {offersLaterSlot(entry) && <p className="key-board-warning">{LATE_KEY_WARNING}</p>}
      </li>)}</ul>
    </div>
    {actions.dialogs}
  </>
}
