import { useState } from 'react'
import { ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { Button } from '../components/ui'
import { useAuth } from '../features/auth/AuthContext'
import { navigation } from './navigation'

function Sidebar({ collapsed = false, onNavigate }) {
  return <div className="flex h-full flex-col bg-white">
    <NavLink to="/" onClick={onNavigate} className={`flex h-[68px] shrink-0 items-center gap-3 border-b border-line ${collapsed ? 'justify-center' : 'px-5'}`}>
      <img src="/images/iqqa-logo.png" alt="IQQA" className="size-9 shrink-0 rounded-[9px]" />
      {!collapsed && <div><p className="text-sm font-bold">IQQA Seller</p><p className="text-[11px] text-muted">Seller workspace</p></div>}
    </NavLink>
    <nav aria-label="Main" className={`flex-1 overflow-y-auto py-4 ${collapsed ? 'px-2' : 'px-3'}`}>
      {navigation.map((group) => <div key={group.title} className="mb-4 last:mb-0">
        {collapsed ? <div className="mx-3 mb-2 border-t border-line" /> : <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{group.title}</p>}
        {group.items.map(({ path, name, icon: Icon }) => <NavLink key={path} to={path} end onClick={onNavigate} title={collapsed ? name : undefined}
          className={({ isActive }) => `mb-0.5 flex min-h-9 items-center gap-3 rounded-lg text-[13px] transition-colors ${collapsed ? 'justify-center' : 'px-3'} ${isActive ? 'bg-accent-soft font-bold text-[#984318]' : 'font-medium text-[#4e4c49] hover:bg-canvas hover:text-ink'}`}>
          <Icon size={17} strokeWidth={1.8} aria-hidden="true" />{collapsed ? <span className="sr-only">{name}</span> : name}
        </NavLink>)}
      </div>)}
    </nav>
    {!collapsed && <div className="border-t border-line px-5 py-3 text-[11px] text-muted">IQQA · Seller workspace</div>}
  </div>
}

export default function SellerLayout() {
  const sellerAccess = useOutletContext()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { session, signOut } = useAuth()
  const account = session.user
  const initials = account.name.split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()
  const { pathname } = useLocation()
  const page = navigation.flatMap((group) => group.items).find((item) => item.path === pathname)
  return <div className="min-h-dvh lg:flex">
    <aside className={`sticky top-0 hidden h-dvh shrink-0 border-r border-line transition-[width] lg:block ${collapsed ? 'w-16' : 'w-[218px]'}`}><Sidebar collapsed={collapsed} /></aside>
    {mobileOpen && <div className="fixed inset-0 z-30 lg:hidden">
      <button aria-label="Close navigation" className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
      <aside className="absolute inset-y-0 w-[240px] shadow-2xl">
        <Button variant="ghost" aria-label="Close menu" className="absolute right-2 top-4 z-10 p-2" onClick={() => setMobileOpen(false)}><X size={18} /></Button>
        <Sidebar onNavigate={() => setMobileOpen(false)} />
      </aside>
    </div>}
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-7">
        <div className="flex min-w-0 items-center gap-2 text-sm sm:gap-3">
          <Button variant="ghost" aria-label="Open navigation" aria-expanded={mobileOpen} className="p-2 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={19} /></Button>
          <Button variant="ghost" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} className="hidden p-2 lg:inline-flex" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </Button>
          <span className="hidden text-muted sm:inline">Workspace</span><ChevronRight className="hidden text-muted sm:block" size={13} />
          <span className="truncate font-semibold">{page?.name || 'Seller'}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <select aria-label="Selected store" className="control w-28 sm:w-44"
            value={sellerAccess.selectedStore?.id ?? ''} onChange={(event) => sellerAccess.selectStore(event.target.value)}>
            {!sellerAccess.stores.length && <option value="">No stores</option>}
            {sellerAccess.stores.map((store) => <option key={store.id} value={store.id}>{store.store.name}</option>)}
          </select>
          <div className="grid size-8 place-items-center rounded-full bg-accent-soft text-xs font-bold text-[#984318]">{initials}</div>
          <div className="hidden text-xs sm:block"><p className="font-semibold">{account.name}</p><p className="text-muted">Seller</p></div>
          <Button variant="ghost" aria-label="Log out" title="Log out" className="p-2" onClick={signOut}><LogOut size={17} /></Button>
        </div>
      </header>
      <main key={pathname} className="enter mx-auto max-w-[1550px] px-4 py-6 sm:px-7 sm:py-7"><Outlet context={sellerAccess} /></main>
    </div>
  </div>
}
