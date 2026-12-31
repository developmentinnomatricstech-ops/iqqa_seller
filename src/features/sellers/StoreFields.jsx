import { Field } from '../../components/ui'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const emptyStore = (account) => ({
  name: '', businessType: '', description: '', email: account.email || '', phone: account.phone || '', isOpen: true,
  address: { line1: '', line2: '', city: '', state: '', pinCode: '' },
  hours: days.map((day) => ({ day, closed: false, opens: '09:00', closes: '18:00' })),
})

export default function StoreFields({ store, onChange }) {
  function field(label, name, options = {}) {
    return <Field label={label} value={store[name]} onChange={(event) => onChange({ ...store, [name]: event.target.value })} required {...options} />
  }
  function address(label, name, options = {}) {
    return <Field label={label} value={store.address[name]}
      onChange={(event) => onChange({ ...store, address: { ...store.address, [name]: event.target.value } })} required {...options} />
  }
  function hour(index, change) {
    onChange({ ...store, hours: store.hours.map((entry, i) => i === index ? { ...entry, ...change } : entry) })
  }

  return <>
    {field('Store name', 'name', { maxLength: 100 })}
    {field('Business type', 'businessType', { maxLength: 80 })}
    {field('Store email', 'email', { type: 'email', maxLength: 254 })}
    {field('Store phone', 'phone', { type: 'tel', maxLength: 24 })}
    <Field label="Store description" full><textarea className="control" rows={3} value={store.description} required maxLength={500}
      onChange={(event) => onChange({ ...store, description: event.target.value })} /></Field>
    {address('Address line 1', 'line1', { maxLength: 180 })}
    {address('Address line 2 (optional)', 'line2', { required: false, maxLength: 180 })}
    {address('City', 'city', { maxLength: 80 })}
    {address('State', 'state', { maxLength: 80 })}
    {address('PIN code', 'pinCode', { inputMode: 'numeric', pattern: '[1-9][0-9]{5}', maxLength: 6 })}
    <label className="flex items-center gap-2 self-end py-2 text-sm font-medium text-ink"><input type="checkbox" className="size-4 accent-accent"
      checked={store.isOpen} onChange={(event) => onChange({ ...store, isOpen: event.target.checked })} /> Shop open</label>
    <section className="border-t border-line pt-5 sm:col-span-2">
      <h3 className="mb-3 text-base font-bold tracking-tight text-ink">Operating hours</h3>
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {store.hours.map((entry, index) => <div key={entry.day}
          className="grid grid-cols-2 items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-canvas/50 sm:grid-cols-[140px_1fr_1fr_auto]">
          <span className="col-span-2 text-sm font-semibold text-ink sm:col-span-1">{entry.day}</span>
          <input aria-label={entry.day + ' opening time'} className="control" type="time" required value={entry.opens}
            disabled={entry.closed} onChange={(event) => hour(index, { opens: event.target.value })} />
          <input aria-label={entry.day + ' closing time'} className="control" type="time" required value={entry.closes}
            disabled={entry.closed} onChange={(event) => hour(index, { closes: event.target.value })} />
          <label className="flex items-center gap-2 px-1 text-sm font-medium text-muted"><input type="checkbox" className="size-4 accent-accent" checked={entry.closed}
            onChange={(event) => hour(index, { closed: event.target.checked })} /> Closed</label>
        </div>)}
      </div>
    </section>
  </>
}
