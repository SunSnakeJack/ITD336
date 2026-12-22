import brandLogo from '../../../assets/login/logo-it-key.webp'

export function LoginBrand() {
  return (
    <header className="login-brand">
      <img src={brandLogo} alt="มหาวิทยาลัยนอร์ทกรุงเทพ คณะเทคโนโลยีสารสนเทศและนวัตกรรมดิจิทัล" />
      <span aria-hidden="true" className="brand-accent" />
      <h1 id="login-heading">เข้าสู่ระบบ</h1>
      <p>สำหรับนักศึกษา อาจารย์ และบุคลากรคณะ</p>
    </header>
  )
}
