import { useState } from 'react'
import { ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, ClipboardCheck, LayoutGrid, LogOut, Menu, Package, ShoppingBag, Store, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { Button } from '../components/ui'
import { useAuth } from '../features/auth/AuthContext'
import { RealtimeBadge } from '../services/realtime'
import { ThemeToggle } from '../services/ThemeContext'
import { navigation } from './navigation'

const mobileQuickNav = [
  { path: '/', name: 'Home', icon: ChartNoAxesColumnIncreasing },
  { path: '/orders', name: 'Orders', icon: ShoppingBag },
  { path: '/pickups', name: 'Pickups', icon: ClipboardCheck },
  { path: '/products', name: 'Products', icon: Package },
]

function Sidebar({ collapsed = false, onNavigate, footer }) {
  return <div className="flex h-full flex-col bg-surface">
    <NavLink to="/" onClick={onNavigate} className={`flex h-[68px] shrink-0 items-center gap-3 border-b border-line ${collapsed ? 'justify-center px-2' : 'px-5'}`}>
      <img src="/images/iqqa-logo.png" alt="IQQA" className="size-9 shrink-0 rounded-[9px] ring-1 ring-line" />
      {!collapsed && <p className="min-w-0 truncate text-sm font-bold tracking-tight text-ink">IQQA Seller</p>}
    </NavLink>
    <nav aria-label="Main" className={`no-scrollbar flex-1 space-y-4 overflow-y-auto py-4 ${collapsed ? 'px-2.5' : 'px-3.5'}`}>
      {navigation.map((group) => <div key={group.title}>
        {collapsed ? <div className="mx-2 mb-2.5 border-t border-line" /> : <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{group.title}</p>}
        <div className="space-y-1">
          {group.items.map(({ path, name, icon: Icon }) => <NavLink key={path} to={path} end onClick={onNavigate} title={collapsed ? name : undefined}
            className={({ isActive }) => `btn-animated group flex min-h-10 items-center gap-3 rounded-xl text-[13.5px] lg:min-h-9.5 lg:text-[13px] ${collapsed ? 'justify-center px-2' : 'px-3 py-2'} ${isActive ? 'bg-ink font-semibold text-page shadow-xs' : 'font-medium text-muted hover:bg-canvas hover:text-ink'}`}>
            {({ isActive }) => <>
              <Icon size={17} strokeWidth={isActive ? 2.1 : 1.8} className={`shrink-0 transition-colors ${isActive ? 'text-accent' : 'text-muted group-hover:text-accent'}`} aria-hidden="true" />
              {collapsed ? <span className="sr-only">{name}</span> : <span className="truncate">{name}</span>}
            </>}
          </NavLink>)}
        </div>
      </div>)}
    </nav>
    {footer ? footer : !collapsed && <div className="border-t border-line bg-surface px-5 py-3.5 text-[11px] font-medium text-muted">IQQA · Seller workspace</div>}
  </div>
}

export default function SellerLayout() {
  const sellerAccess = useOutletContext()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { session, requestSignOut } = useAuth()
  const account = session.user
  const initials = account.name.split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()
  const { pathname } = useLocation()
  const page = navigation.flatMap((group) => group.items).find((item) => item.path === pathname)
  return <div className="min-h-dvh bg-page lg:flex">
    <aside className={`sticky top-0 z-30 hidden h-dvh shrink-0 border-r border-line bg-surface transition-[width] duration-200 lg:block ${collapsed ? 'w-[68px]' : 'w-[244px]'}`}>
      <div className="relative h-full w-full">
        <Sidebar collapsed={collapsed} />
        <div className="absolute -right-3.5 top-1/2 z-30 -translate-y-1/2">
            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsed(!collapsed)}
              className="btn-animated grid size-7 place-items-center rounded-full border border-line bg-surface text-muted shadow-[0_2px_8px_rgba(15,23,42,0.08)] hover:border-accent hover:bg-accent hover:text-white hover:shadow-md dark:shadow-[0_2px_10px_rgba(0,0,0,0.5)] focus-visible:outline-2 focus-visible:outline-accent">
              {collapsed ? <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" /> : <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" />}
            </button>
        </div>
      </div>
    </aside>
    {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden">
      <button aria-label="Close navigation" className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
      <aside className="absolute inset-y-0 left-0 w-[min(84vw,296px)] shadow-2xl">
        <Button variant="ghost" aria-label="Close menu" className="absolute right-3 top-4 z-10 min-h-9 p-2" onClick={() => setMobileOpen(false)}><X size={18} /></Button>
        <Sidebar onNavigate={() => setMobileOpen(false)} footer={<div className="space-y-3 border-t border-line bg-canvas/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid size-8.5 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white shadow-xs">{initials}</div>
              <div className="min-w-0 text-xs leading-tight">
                <p className="truncate font-semibold text-ink">{account.name}</p>
                <p className="mt-0.5 text-muted">Seller account</p>
              </div>
            </div>
            <RealtimeBadge />
          </div>
          <Button className="w-full justify-center border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/50"
            onClick={() => { setMobileOpen(false); requestSignOut() }}>
            <LogOut size={15} /> Log out
          </Button>
        </div>} />
      </aside>
    </div>}
    <div className="flex min-w-0 flex-1 flex-col bg-page">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-line border-t-2 border-t-accent bg-surface/95 px-3 backdrop-blur-sm sm:h-[68px] sm:gap-3 sm:px-7">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm sm:gap-2.5">
          <Button variant="ghost" aria-label="Open navigation" aria-expanded={mobileOpen} className="min-h-9 min-w-9 shrink-0 p-2 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={18} /></Button>
          <span className="truncate text-sm font-bold text-ink sm:text-[15px] sm:font-semibold">{page?.name || 'Seller'}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <div className="relative flex w-24 items-center sm:w-40 lg:w-48">
            <Store size={14} className="pointer-events-none absolute left-2.5 text-muted sm:left-3" aria-hidden="true" />
            <select aria-label="Selected store" className="control w-full truncate pl-7.5 pr-5 text-xs font-medium sm:pl-8.5 sm:pr-7 sm:text-sm"
              value={sellerAccess.selectedStore?.id ?? ''} onChange={(event) => sellerAccess.selectStore(event.target.value)}>
              {!sellerAccess.stores.length && <option value="">No stores</option>}
              {sellerAccess.stores.map((store) => <option key={store.id} value={store.id}>{store.store.name}</option>)}
            </select>
          </div>
          <RealtimeBadge className="hidden md:inline-flex" />
          <ThemeToggle />
          <div className="hidden h-5 w-px bg-line lg:block" aria-hidden="true" />
          <div className="hidden items-center gap-2.5 lg:flex">
            <div className="grid size-8.5 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white shadow-xs">{initials}</div>
            <div className="text-xs leading-tight">
              <p className="font-semibold text-ink">{account.name}</p>
              <p className="mt-0.5 text-muted">Seller</p>
            </div>
          </div>
          <Button variant="ghost" aria-label="Log out" title="Log out" className="min-h-9 min-w-9 shrink-0 p-2" onClick={requestSignOut}><LogOut size={16} /></Button>
        </div>
      </header>
      <main key={pathname} className="enter mx-auto w-full max-w-[1550px] flex-1 px-3.5 pt-5 pb-24 sm:px-7 sm:py-7 lg:pb-7"><Outlet context={sellerAccess} /></main>
      <nav aria-label="Mobile quick navigation" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.12)] backdrop-blur-md lg:hidden">
        {mobileQuickNav.map(({ path, name, icon: Icon }) => <NavLink key={path} to={path} end
          className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] transition-all duration-150 active:scale-95 ${isActive ? 'font-bold text-accent' : 'font-medium text-muted hover:text-ink'}`}>
          {({ isActive }) => <>
            <span className={`grid h-6 w-10 place-items-center rounded-full transition-transform duration-200 ${isActive ? 'scale-105 bg-accent-soft text-accent' : ''}`}>
              <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
            </span>
            <span className="truncate">{name}</span>
          </>}
        </NavLink>)}
        <button type="button" onClick={() => setMobileOpen(true)}
          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium transition-all duration-150 active:scale-95 ${mobileOpen || !mobileQuickNav.some((item) => item.path === pathname) ? 'font-bold text-accent' : 'text-muted hover:text-ink'}`}>
          <span className={`grid h-6 w-10 place-items-center rounded-full transition-transform duration-200 ${mobileOpen || !mobileQuickNav.some((item) => item.path === pathname) ? 'scale-105 bg-accent-soft text-accent' : ''}`}>
            <LayoutGrid size={17} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <span>More</span>
        </button>
      </nav>
    </div>
  </div>
}
