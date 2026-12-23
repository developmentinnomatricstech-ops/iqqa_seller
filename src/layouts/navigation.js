import { ChartNoAxesColumnIncreasing, ClipboardCheck, MapPinned, Package, Settings, ShoppingBag, Store } from 'lucide-react'

export const navigation = [
  { title: 'Overview', items: [{ path: '/', name: 'Dashboard', icon: ChartNoAxesColumnIncreasing }] },
  { title: 'Operations', items: [
    { path: '/products', name: 'Products', icon: Package },
    { path: '/inventory', name: 'Inventory', icon: Package },
    { path: '/orders', name: 'Orders', icon: ShoppingBag },
    { path: '/pickups', name: 'Pickup Verification', icon: ClipboardCheck },
    { path: '/coverage', name: 'Delivery Coverage', icon: MapPinned },
  ] },
  { title: 'Account', items: [
    { path: '/business', name: 'Business Profile', icon: Store },
    { path: '/settings', name: 'Settings', icon: Settings },
  ] },
]
