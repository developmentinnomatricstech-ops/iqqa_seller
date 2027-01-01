import { useEffect, useId, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Image, Inbox, Loader2, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'

const buttonStyles = {
  primary: 'btn-shine btn-shine-accent bg-ink text-page shadow-xs hover:opacity-92 hover:shadow-md',
  secondary: 'border border-line bg-surface text-ink shadow-xs hover:border-accent/40 hover:bg-canvas hover:shadow-sm',
  warning: 'border border-amber-300 bg-amber-50 text-amber-800 shadow-xs hover:bg-amber-100 hover:shadow-sm dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60',
  danger: 'btn-shine bg-red-700 text-white shadow-xs hover:bg-red-800 hover:shadow-md',
  success: 'btn-shine bg-green-700 text-white shadow-xs hover:bg-green-800 hover:shadow-md',
  ghost: 'border border-line bg-surface text-muted hover:border-accent/35 hover:bg-canvas hover:text-ink hover:shadow-2xs',
}

export function Button({ variant = 'secondary', className = '', type = 'button', children, ...props }) {
  return <button type={type} className={`btn-animated inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:pointer-events-none disabled:opacity-45 ${buttonStyles[variant]} ${className}`} {...props}>{children}</button>
}

export function PageHeader({ title, description, action }) {
  return <div className="mb-5 flex flex-col gap-3 border-b border-line pb-4 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:pb-5">
    <div className="min-w-0">
      <h1 className="font-display text-xl font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">{title}</h1>
      {description && <p className="mt-1 text-[13px] leading-relaxed text-muted sm:text-[14px]">{description}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{action}</div>}
  </div>
}

export function PanelHeader({ title, subtitle, action }) {
  return <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line px-4 py-3.5 sm:gap-3 sm:px-5 sm:py-4">
    <div className="min-w-0">
      <h2 className="font-display text-[15px] font-bold tracking-[-0.015em] text-ink">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
    </div>
    {action}
  </div>
}

const success = ['Approved', 'Accepted', 'Open', 'Completed', 'Verified', 'Active', 'Available', 'Online', 'Delivered', 'Paid', 'In stock', 'COD collected', 'Saved']
const info = ['New', 'Prepaid online', 'Primary', 'Recorded', 'Confirmed', 'Assigned']
const packed = ['Packed', 'Ready for pickup']
const warning = ['Awaiting verification', 'Low stock', 'Preparing', 'Pending', 'Pending submission', 'Pending review', 'COD pending']
const attention = ['Out for delivery', 'Picked up', 'Refunded']
const danger = ['Rejected', 'Out of stock', 'Failed', 'Cancelled', 'Suspended']
const muted = ['Inactive', 'Closed', 'Unavailable', 'Inventory not set']

export function Badge({ children, dot = true }) {
  const label = typeof children === 'string' ? children.trim().toLowerCase() : ''
  const matches = (statuses) => statuses.some((status) => status.toLowerCase() === label)
  const tone = matches(success) ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
    : matches(info) ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
      : matches(packed) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
        : matches(warning) ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
          : matches(attention) ? 'bg-accent-soft text-accent-text'
            : matches(danger) ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
              : matches(muted) ? 'bg-slate-100 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
                : 'bg-canvas text-muted'
  return <span className={`inline-flex min-w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ring-current/15 ${tone}`}>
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
  return <div className="flex flex-col items-stretch gap-3 border-b border-line bg-canvas/40 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-3.5">{children}</div>
}

export function Table({ rows, columns, pageSize = 8, empty = 'No matching records.', resetKey }) {
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [resetKey])
  const paginate = Number.isFinite(pageSize)
  const pages = paginate ? Math.max(1, Math.ceil(rows.length / pageSize)) : 1
  const current = Math.min(page, pages)
  const start = paginate ? (current - 1) * pageSize : 0
  const visibleRows = paginate ? rows.slice(start, start + pageSize) : rows

  if (!rows.length) return <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center text-sm text-muted">
    <span className="grid size-11 place-items-center rounded-full border border-line bg-canvas text-muted"><Inbox size={20} /></span>
    <span>{empty}</span>
  </div>

  const dataColumns = columns.filter((column) => column.key !== 'actions')
  const actionColumn = columns.find((column) => column.key === 'actions')
  const headerBadgeColumn = dataColumns.find((column) => column.key === 'status') || (dataColumns.length === 2 ? dataColumns[1] : null)
  const detailColumns = dataColumns.filter((column) => column !== dataColumns[0] && column !== headerBadgeColumn)

  return <>
    <div className="divide-y divide-line md:hidden">
      {visibleRows.map((row) => <div key={row.id} className="space-y-3 p-4 transition-colors hover:bg-canvas/40">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 text-sm font-semibold text-ink">
            {dataColumns[0]?.render ? dataColumns[0].render(row) : row[dataColumns[0]?.key]}
          </div>
          {headerBadgeColumn && <div className="shrink-0">
            {headerBadgeColumn.render ? headerBadgeColumn.render(row) : row[headerBadgeColumn.key]}
          </div>}
        </div>
        {detailColumns.length > 0 && <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {detailColumns.map((column) => <div key={column.key} className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-[0.07em] text-muted">{column.label}</dt>
            <dd className="mt-0.5 break-words text-[13px] font-medium text-ink">
              {column.render ? column.render(row) : row[column.key]}
            </dd>
          </div>)}
        </dl>}
        {actionColumn && <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-line/70 pt-2.5">
          {actionColumn.render ? actionColumn.render(row) : row[actionColumn.key]}
        </div>}
      </div>)}
    </div>

    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse whitespace-nowrap">
        <thead className="table-head"><tr>{columns.map((column) =>
          <th key={column.key} scope="col" className={`px-5 py-3.5 ${column.align === 'right' ? 'text-right' : ''}`}>{column.label}</th>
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
    {paginate && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/40 px-4 py-3 text-xs text-muted sm:px-5">
      <span className="tabular-nums font-medium">{start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length}</span>
      <div className="flex items-center gap-2">
        <Button aria-label="Previous page" className="min-h-8 p-1.5" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={15} /></Button>
        <span className="min-w-12 text-center tabular-nums font-medium">{current} / {pages}</span>
        <Button aria-label="Next page" className="min-h-8 p-1.5" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={15} /></Button>
      </div>
    </div>}
  </>
}

export function Dialog({ title, onClose, children, wide = false }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    element.focus()
    return () => { if (element.open) element.close() }
  }, [])
  return <dialog ref={dialog} tabIndex={-1} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose() }}
    className={`fixed inset-0 m-0 mt-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-b-none rounded-t-2xl border border-line border-t-4 border-t-accent bg-surface p-0 text-ink shadow-2xl outline-none backdrop:bg-black/55 backdrop:backdrop-blur-[2px] sm:m-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:rounded-2xl ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}>
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
      <h2 className="truncate font-display text-base font-bold tracking-[-0.02em] text-ink sm:text-lg">{title}</h2>
      <Button variant="ghost" aria-label="Close dialog" onClick={onClose} className="min-h-8 shrink-0 rounded-lg p-1.5"><X size={18} /></Button>
    </div>
    <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">{children}</div>
  </dialog>
}

export function ConfirmDialog({ title, message, action = 'Delete', onClose, onConfirm }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return <Dialog title={title} onClose={() => { if (!busy) onClose() }}>
    <p className="text-sm text-muted">{message}</p>
    {error && <p role="alert" className="alert-error mt-3">{error}</p>}
    <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button disabled={busy} onClick={onClose}>Cancel</Button>
      <Button variant="danger" disabled={busy} onClick={async () => {
        if (busy) return
        setBusy(true)
        setError('')
        try {
          await onConfirm()
          onClose()
        } catch (failure) {
          setError(failure.message)
        } finally {
          setBusy(false)
        }
      }}>
        {busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
        {action}
      </Button>
    </div>
  </Dialog>
}

export function Form({ onSave, onClose, children, footerLeft, label = 'Save changes', submitVariant = 'primary', success = 'Changes saved', lockWhileSaving = false }) {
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
    {error && <p role="alert" className="alert-error mt-4">{error}</p>}
    <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
      {footerLeft && <div className="mr-auto">{footerLeft}</div>}
      {onClose && <Button onClick={onClose} disabled={lockWhileSaving && saving}>Cancel</Button>}
      <Button variant={submitVariant} type="submit" disabled={saving}>
        {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
        {saving ? "Saving…" : label}
      </Button>
    </div>
  </form>
}

export function PasswordField({ label, full, icon: Icon, type: _type, ...props }) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  const fieldName = typeof label === 'string' ? label.toLowerCase() : 'value'
  return <div className={full ? 'sm:col-span-2' : ''}>
    <label htmlFor={id} className="field-label">
      {label}{props.required && <span className="ml-0.5 text-accent" aria-hidden="true">*</span>}
    </label>
    <div className="relative">
      {Icon && <Icon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />}
      <input id={id} className={`control pr-10 ${Icon ? 'pl-9.5' : ''}`} type={visible ? 'text' : 'password'} {...props} />
      <button type="button" onClick={() => setVisible((current) => !current)}
        aria-pressed={visible}
        aria-label={visible ? `Hide ${fieldName}` : `Show ${fieldName}`}
        title={visible ? `Hide ${fieldName}` : `Show ${fieldName}`}
        className="btn-animated absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  </div>
}

export function Field({ label, full, icon: Icon, required, children, ...props }) {
  if (!children && props.type === 'password') return <PasswordField label={label} full={full} icon={Icon} required={required} {...props} />
  return <label className={full ? 'sm:col-span-2' : ''}>
    <span className="field-label inline-flex items-center gap-1.5">
      {children && Icon && <Icon size={14} className="shrink-0 text-muted" aria-hidden="true" />}
      <span>{label}{required && <span className="ml-0.5 text-accent" aria-hidden="true">*</span>}</span>
    </span>
    {children || (Icon ? <div className="relative">
      <Icon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input className="control pl-9.5" required={required} {...props} />
    </div> : <input className="control" required={required} {...props} />)}
  </label>
}

export function SelectField({ label, name, options, placeholder, full, icon: Icon, required, ...props }) {
  return <Field label={label} full={full} required={required}>
    <div className="relative">
      {Icon && <Icon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />}
      <select className={`control ${Icon ? 'pl-9.5' : ''}`} name={name} required={required} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => typeof option === 'string'
          ? <option key={option}>{option}</option>
          : <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
    </div>
  </Field>
}

export function Checkbox({ label, name, defaultChecked, value }) {
  return <label className="flex items-center gap-2 self-end py-2 text-sm font-medium">
    <input name={name} value={value} type="checkbox" defaultChecked={defaultChecked} className="size-4 accent-accent" />{label}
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
  return <dl className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-canvas/70 p-4 sm:grid-cols-2">
    {entries.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">{label}</dt>
      <dd className="mt-1 break-words text-[13.5px] font-semibold text-ink">{value || '—'}</dd>
    </div>)}
  </dl>
}
