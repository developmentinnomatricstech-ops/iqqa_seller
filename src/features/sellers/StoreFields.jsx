import { Briefcase, Building, Building2, Clock, DoorOpen, FileText, Hash, Mail, Map, MapPin, Phone, Store } from 'lucide-react'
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
    {field('Store name', 'name', { maxLength: 100, icon: Store })}
    {field('Business type', 'businessType', { maxLength: 80, icon: Briefcase })}
    {field('Store email', 'email', { type: 'email', maxLength: 254, icon: Mail })}
    {field('Store phone', 'phone', { type: 'tel', maxLength: 24, icon: Phone })}
    <Field label="Store description" icon={FileText} required full><textarea className="control" rows={3} value={store.description} required maxLength={500}
      onChange={(event) => onChange({ ...store, description: event.target.value })} /></Field>
    {address('Address line 1', 'line1', { required: true, maxLength: 180, icon: MapPin })}
    {address('Address line 2 (optional)', 'line2', { required: false, maxLength: 180, icon: Building2 })}
    {address('City', 'city', { maxLength: 80, icon: Building })}
    {address('State', 'state', { maxLength: 80, icon: Map })}
    {address('PIN code', 'pinCode', { inputMode: 'numeric', pattern: '[1-9][0-9]{5}', maxLength: 6, icon: Hash })}
    <label className="flex items-center gap-2 self-end py-2 text-sm font-medium text-ink"><input type="checkbox" className="size-4 accent-accent"
      checked={store.isOpen} onChange={(event) => onChange({ ...store, isOpen: event.target.checked })} />
      <DoorOpen size={15} className="text-muted" aria-hidden="true" /> Shop open</label>
    <section className="border-t border-line pt-5 sm:col-span-2">
      <h3 className="mb-3 flex items-center gap-2 text-base font-bold tracking-tight text-ink">
        <Clock size={16} className="text-accent" aria-hidden="true" /> Operating hours
      </h3>
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {store.hours.map((entry, index) => <div key={entry.day}
          className="grid grid-cols-2 items-center gap-2 px-3 py-3 transition-colors hover:bg-canvas/50 sm:grid-cols-[140px_1fr_1fr_auto] sm:gap-2.5 sm:px-4 sm:py-2.5">
          <div className="col-span-2 flex items-center justify-between sm:col-span-1 sm:block">
            <span className="text-sm font-semibold text-ink">{entry.day}</span>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted sm:hidden"><input type="checkbox" className="size-4 accent-accent" checked={entry.closed}
              onChange={(event) => hour(index, { closed: event.target.checked })} /> Closed</label>
          </div>
          <input aria-label={entry.day + ' opening time'} className="control min-w-0 text-xs sm:text-[14px]" type="time" required value={entry.opens}
            disabled={entry.closed} onChange={(event) => hour(index, { opens: event.target.value })} />
          <input aria-label={entry.day + ' closing time'} className="control min-w-0 text-xs sm:text-[14px]" type="time" required value={entry.closes}
            disabled={entry.closed} onChange={(event) => hour(index, { closes: event.target.value })} />
          <label className="hidden items-center gap-2 px-1 text-sm font-medium text-muted sm:flex"><input type="checkbox" className="size-4 accent-accent" checked={entry.closed}
            onChange={(event) => hour(index, { closed: event.target.checked })} /> Closed</label>
        </div>)}
      </div>
    </section>
  </>
}
