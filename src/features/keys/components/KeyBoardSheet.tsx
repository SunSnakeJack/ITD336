import { useEffect, useId, useRef } from 'react'
import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { KEY_BOARD_LABELS, LATE_KEY_WARNING, keyBoardDetail, offersLaterSlot } from '../utils/key-board'
import { KeyEntryActions, type KeyAction } from './KeyEntryActions'
import './KeyBoardSheet.css'

/** Details and actions of a key that is not on the board: bottom sheet on phones, dialog on wider screens. */
export function KeyBoardSheet({ entry, onClose, onAction, onLogin }: {
  entry: KeyBoardEntry
  onClose: () => void
  onAction: (action: KeyAction) => void
  onLogin: (path: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    if (element.showModal) element.showModal()
    else element.setAttribute('open', '')
  }, [])
  // Closing the native dialog first hands focus back to the key that opened it.
  const close = () => { if (dialog.current?.close) dialog.current.close(); else onClose() }

  return <dialog ref={dialog} className="key-board-sheet" aria-labelledby={titleId} onClose={onClose}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="key-board-sheet-body">
      <header data-status={entry.status}>
        <h2 id={titleId}>{entry.room.code}</h2>
        <span className="key-board-chip">{KEY_BOARD_LABELS[entry.status]}</span>
        <button type="button" className="key-board-sheet-close" aria-label="ปิดรายละเอียด" onClick={close}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <p>{keyBoardDetail(entry)}</p>
      {offersLaterSlot(entry) && <p className="key-board-warning">{LATE_KEY_WARNING}</p>}
      <div className="key-board-actions">
        <KeyEntryActions entry={entry}
          onAction={action => { close(); onAction(action) }}
          onLogin={path => { close(); onLogin(path) }} />
      </div>
    </div>
  </dialog>
}
