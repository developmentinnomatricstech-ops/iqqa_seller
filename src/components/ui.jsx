import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Image, Inbox, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'

const buttonStyles = {
  primary: 'bg-ink text-white hover:bg-neutral-700',
  secondary: 'border border-line bg-white text-ink hover:bg-canvas',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  success: 'bg-green-700 text-white hover:bg-green-800',
  ghost: 'border border-line text-muted hover:bg-canvas hover:text-ink',
}

export function Button({ variant = 'secondary', className = '', type = 'button', children, ...props }) {
  return <button type={type} className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-45 ${buttonStyles[variant]} ${className}`} {...props}>{children}</button>
}

export function PageHeader({ title, description, action }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.045em] sm:text-[34px]">{title}</h1>
      {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
    </div>
    {action}
  </div>
}

export function PanelHeader({ title, subtitle, action }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
    <div>
      <h2 className="text-[15px] font-bold tracking-tight">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
    </div>
    {action}
  </div>
}

const success = ['Approved', 'Accepted', 'Open', 'Completed', 'Verified', 'Ready for pickup', 'Active', 'Available', 'Online', 'Delivered', 'Paid', 'In stock']
const warning = ['New', 'Awaiting verification', 'Low stock', 'Preparing', 'Pending', 'Pending submission', 'Pending review', 'Confirmed', 'Assigned']
const attention = ['Out for delivery', 'Picked up', 'Refunded']
const danger = ['Rejected', 'Out of stock', 'Failed', 'Cancelled', 'Suspended']

export function Badge({ children, dot = true }) {
  const label = typeof children === 'string' ? children.trim().toLowerCase() : ''
  const matches = (statuses) => statuses.some((status) => status.toLowerCase() === label)
  const tone = matches(success) ? 'bg-[#eaf5ed] text-[#28603b]'
    : matches(warning) ? 'bg-[#fff4dd] text-[#80561e]'
      : matches(attention) ? 'bg-accent-soft text-[#98451d]'
        : matches(danger) ? 'bg-[#fceceb] text-[#9d3029]'
          : 'bg-[#f1f0ee] text-[#575550]'
  return <span className={`inline-flex min-w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>
    {dot && <span className="size-1.5 rounded-full bg-current" />}{children}
  </span>
}

export function SearchBox({ value, onChange, placeholder = 'Search records…' }) {
  return <label className="relative block w-full sm:w-72">
    <span className="sr-only">{placeholder}</span>
    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
    <input className="control pl-9" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
  </label>
}

export function Filter({ label, value, onChange, options }) {
  return <select aria-label={label} className="control w-full sm:w-auto" value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">{label}</option>
    {options.map((option) => typeof option === 'string'
      ? <option key={option}>{option}</option>
      : <option key={option.id} value={option.id}>{option.name}</option>)}
  </select>
}

export function Toolbar({ children }) {
  return <div className="flex flex-wrap gap-2 border-b border-line p-4">{children}</div>
}

export function Table({ rows, columns, pageSize = 8, empty = 'No matching records.', resetKey }) {
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [resetKey])
  const paginate = Number.isFinite(pageSize)
  const pages = paginate ? Math.max(1, Math.ceil(rows.length / pageSize)) : 1
  const current = Math.min(page, pages)
  const start = paginate ? (current - 1) * pageSize : 0
  const visibleRows = paginate ? rows.slice(start, start + pageSize) : rows

  if (!rows.length) return <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-sm text-muted"><Inbox size={24} />{empty}</div>

  return <>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse whitespace-nowrap">
        <thead className="table-head"><tr>{columns.map((column) =>
          <th key={column.key} scope="col" className={`px-4 py-3 ${column.align === 'right' ? 'text-right' : ''}`}>{column.label}</th>
        )}</tr></thead>
        <tbody className="divide-y divide-line">{visibleRows.map((row) =>
          <tr key={row.id} className="transition-colors hover:bg-canvas/70">
            {columns.map((column) => <td key={column.key} className={`table-cell ${column.align === 'right' ? 'text-right' : ''}`}>
              {column.render ? column.render(row) : row[column.key]}
            </td>)}
          </tr>
        )}</tbody>
      </table>
    </div>
    {paginate && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-muted">
      <span>{start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length}</span>
      <div className="flex items-center gap-2">
        <Button aria-label="Previous page" className="p-1.5" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={15} /></Button>
        <span>{current} / {pages}</span>
        <Button aria-label="Next page" className="p-1.5" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={15} /></Button>
      </div>
    </div>}
  </>
}

export function Dialog({ title, onClose, children, wide = false }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  return <dialog ref={dialog} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose() }}
    className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-auto rounded-2xl border border-line bg-white text-ink shadow-xl backdrop:bg-black/35 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-3">
      <h2 className="text-lg font-bold">{title}</h2>
      <Button variant="ghost" aria-label="Close dialog" onClick={onClose} className="p-2"><X size={19} /></Button>
    </div>
    <div className="p-5">{children}</div>
  </dialog>
}

export function ConfirmDialog({ title, message, action = 'Delete', onClose, onConfirm }) {
  const [error, setError] = useState('')
  return <Dialog title={title} onClose={onClose}>
    <p className="text-sm text-muted">{message}</p>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <div className="mt-5 flex justify-end gap-2">
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="danger" onClick={() => {
        try { onConfirm(); onClose() }
        catch (failure) { setError(failure.message) }
      }}>{action}</Button>
    </div>
  </Dialog>
}

export function Form({ onSave, onClose, children, label = 'Save changes', submitVariant = 'primary', success = 'Changes saved', lockWhileSaving = false }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  return <form onSubmit={async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await onSave(new FormData(event.currentTarget))
      if (success) toast.success(success)
    } catch (failure) { setError(failure.message) } finally { setSaving(false) }
  }}>
    <fieldset disabled={lockWhileSaving && saving} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">{children}</fieldset>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
      {onClose && <Button onClick={onClose} disabled={lockWhileSaving && saving}>Cancel</Button>}
      <Button variant={submitVariant} type="submit" disabled={saving}>{saving ? "Saving…" : label}</Button>
    </div>
  </form>
}

export function Field({ label, full, children, ...props }) {
  return <label className={full ? 'sm:col-span-2' : ''}>
    <span className="field-label">{label}</span>
    {children || <input className="control" {...props} />}
  </label>
}

export function SelectField({ label, name, options, placeholder, full, ...props }) {
  return <Field label={label} full={full}><select className="control" name={name} {...props}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((option) => typeof option === 'string'
      ? <option key={option}>{option}</option>
      : <option key={option.id} value={option.id}>{option.name}</option>)}
  </select></Field>
}

export function Checkbox({ label, name, defaultChecked, value }) {
  return <label className="flex items-center gap-2 self-end py-2 text-sm font-medium">
    <input name={name} value={value} type="checkbox" defaultChecked={defaultChecked} className="size-4 accent-ink" />{label}
  </label>
}

export function ImageThumb({ src, alt = '', className = 'size-10' }) {
  const [failedSource, setFailedSource] = useState(null)
  return <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas text-muted ${className}`}>
    {src && failedSource !== src
      ? <img src={src} alt={alt} loading="lazy" onError={() => setFailedSource(src)} className="size-full object-cover" />
      : <Image size={17} aria-label="Image unavailable" />}
  </span>
}

export function Details({ entries }) {
  return <dl className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2">
    {entries.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm">{value || '—'}</dd>
    </div>)}
  </dl>
}
