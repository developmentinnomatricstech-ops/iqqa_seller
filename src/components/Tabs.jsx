export default function Tabs({ items, value, onChange, label }) {
  return <div aria-label={label} className="mb-5 flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs sm:w-fit">
    {items.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
      className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-all ${value === id ? 'bg-ink text-page shadow-xs' : 'text-muted hover:bg-canvas hover:text-ink'}`}>{name}</button>)}
  </div>
}
