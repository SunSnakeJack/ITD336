import { Link, useOutletContext } from 'react-router-dom'
import { NotificationBell } from '../../notifications/components/NotificationBell'
import type { PublicLayoutContext } from '../components/PublicLayout'
import type { AuthIdentity } from '../../auth/auth.types'
import { ROLE_LABELS } from '../../auth/auth.types'
import { AccountAvatar } from '../components/AccountAvatar'
import './AccountProfilePage.css'
import { PublicPageHeading } from '../../../shared/components/PublicPageHeading'

export function AccountProfilePage({ identity }: { identity: AuthIdentity }) {
  const layout = useOutletContext<PublicLayoutContext | null>()
  return <section className="key-account-page account-profile">
    <PublicPageHeading title="โปรไฟล์ผู้ใช้" hideOnPhone />
    <article className="account-profile-card">
      <header className="account-profile-hero">
        <div className="account-profile-avatar" data-testid="profile-person-icon">
          <AccountAvatar identity={identity} />
        </div>
        <h2>{identity.fullName}</h2>
        <small className="account-profile-role">{identity.role ? ROLE_LABELS[identity.role] : 'ยังไม่ได้กำหนดบทบาท'}</small>
      </header>
      <dl className="account-profile-details">
        <div>
          <dt>ชื่อ–นามสกุล</dt><dd>{identity.fullName}</dd>
        </div>
        <div>
          <dt>อีเมลมหาวิทยาลัย</dt><dd>{identity.email}</dd>
        </div>
      </dl>
    </article>
    {layout?.staffAccess && <Link className="profile-history-action" to="/staff">เข้าสู่ระบบแอดมิน</Link>}
    {layout ? <button className="profile-history-action profile-logout-action" type="button" onClick={() => void layout.onLogout()}>ออกจากระบบ</button>
      : <Link className="profile-history-action" to="/account/requests">การจองและกุญแจของฉัน</Link>}
    {layout?.navigationMode === 'bottom' && <div className="profile-bottom-controls">
      <NotificationBell />
    </div>}
  </section>
}
