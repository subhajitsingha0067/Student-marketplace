export function Cta({ cta }) {
  const className = `button-${cta.variant === 'link' ? 'outline' : 'dark'} hero04-cta`
  if (cta.onClick) return <button className={className} type="button" onClick={cta.onClick}>{cta.text}{cta.icon && <span aria-hidden="true">{cta.icon}</span>}</button>
  return <a className={className} href={cta.link || '#'}>{cta.text}{cta.icon && <span aria-hidden="true">{cta.icon}</span>}</a>
}
