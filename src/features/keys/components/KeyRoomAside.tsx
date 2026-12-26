import defaultRoomImage from '../../../assets/default-room.jpg'

/** Desktop side card of steps 2 and 3: only what the main card does not already say. */
export function KeyRoomAside({ roomCode, imageUrl, rows }: { roomCode: string; imageUrl?: string | null; rows: Array<[string, string]> }) {
  return <aside className="flow-card flow-summary flow-room-aside" aria-label={`ข้อมูลห้อง ${roomCode}`}>
    <h2>ห้อง {roomCode}</h2>
    <img src={imageUrl || defaultRoomImage} alt="" />
    <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </aside>
}
