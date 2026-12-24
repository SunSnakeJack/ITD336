import './PublicPageHeading.css'

export function PublicPageHeading({ title, description, hideOnPhone }: { title: string; description?: string; hideOnPhone?: boolean }) {
  return <header className={hideOnPhone ? 'public-page-heading is-phone-hidden' : 'public-page-heading'}>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>
}
