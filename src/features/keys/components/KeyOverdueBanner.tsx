import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { bangkokClock } from '../utils/key-catalog-time'
import type { useKeyActions } from './useKeyActions'

/** The viewer's own overdue keys, whichever tab they are on. */
export function KeyOverdueBanner({ entries, disabled, onReturn }: {
  entries: KeyBoardEntry[]; disabled: boolean; onReturn: ReturnType<typeof useKeyActions>['open']
}) {
  return <>{entries.map(({ room, status, own }) => status === 'overdue' && own &&
    <div className="key-overdue-banner" key={room.id}>
      <div><strong>คุณมีกุญแจ {room.code} เลยเวลาคืน</strong><span>กำหนดคืน {bangkokClock(own.endsAt)}</span></div>
      <button type="button" disabled={disabled} aria-label={`คืนกุญแจ ${room.code} ที่เลยเวลา`}
        onClick={() => onReturn({ type: 'return', id: own.id, roomCode: own.roomCode, startsAt: own.startsAt, endsAt: own.endsAt })}>คืนกุญแจ</button>
    </div>)}</>
}
