import { useEffect, useId, useRef, useState } from 'react'

export interface SelectFieldOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
}

interface SelectFieldProps<T extends string> {
  label: string
  value: T | ''
  placeholder: string
  options: Array<SelectFieldOption<T>>
  onChange: (value: T) => void
  error?: string
  disabled?: boolean
  placement?: 'bottom' | 'top' | 'auto'
}

export function SelectField<T extends string>({
  label,
  value,
  placeholder,
  options,
  onChange,
  error,
  disabled = false,
  placement = 'auto',
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false)
  const [resolvedPlacement, setResolvedPlacement] = useState<'bottom' | 'top'>('bottom')
  const root = useRef<HTMLDivElement>(null)
  const triggerId = useId()
  const listId = useId()
  const selected = options.find((option) => option.value === value)
  const list = useRef<HTMLUListElement>(null)
  const byKeyboard = useRef(false)
  useEffect(() => {
    if (!open) return
    const current = list.current?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list.current?.querySelector<HTMLElement>('button')
    current?.scrollIntoView?.({ block: 'nearest' })
    if (byKeyboard.current) current?.focus()
    byKeyboard.current = false
  }, [open])
  const moveFocus = (step: number) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
    items[(items.indexOf(document.activeElement as HTMLButtonElement) + step + items.length) % items.length]?.focus()
  }
  const toggleOpen = () => {
    if (!open) {
      const bounds = root.current?.getBoundingClientRect()
      setResolvedPlacement(placement === 'auto' && bounds && window.innerHeight - bounds.bottom < 260 && bounds.top > window.innerHeight - bounds.bottom ? 'top' : placement === 'top' ? 'top' : 'bottom')
    }
    setOpen((current) => !current)
  }

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  return (
    <div className="app-select-field" ref={root}>
      <label className="app-select-label" htmlFor={triggerId}>{label}</label>
      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        className="app-select-trigger"
        aria-label={`${label} ${selected?.label ?? placeholder}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={toggleOpen}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            byKeyboard.current = true
            setOpen(true)
          }
        }}
      >
        <span className={selected ? '' : 'placeholder'}>{selected?.label ?? placeholder}</span>
        <svg className="key-select-arrow" data-direction={open ? 'up' : 'down'} aria-hidden="true" viewBox="0 0 12 8">
          <path d="M1 1.5 6 6.5l5-5" />
        </svg>
      </button>
      {open && !disabled && (
        <ul className={`app-select-options placement-${resolvedPlacement}`} id={listId} role="listbox" aria-label={`ตัวเลือก${label}`} ref={list}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); moveFocus(event.key === 'ArrowDown' ? 1 : -1) }
            if (event.key === 'Escape') { setOpen(false); document.getElementById(triggerId)?.focus() }
          }}>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                disabled={option.disabled}
                aria-selected={option.value === value}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
