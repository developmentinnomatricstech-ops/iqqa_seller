export default function Tabs({ items, value, onChange, label }) {
  return <div aria-label={label} className="no-scrollbar mb-5 flex w-full gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-xs sm:w-fit">
    {items.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
      className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:px-3.5 sm:text-sm ${value === id ? 'bg-ink text-page shadow-xs' : 'text-muted hover:bg-canvas hover:text-ink'}`}>{name}</button>)}
  </div>
}
