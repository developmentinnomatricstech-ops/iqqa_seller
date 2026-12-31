import { LogOut } from 'lucide-react'
import { Button, PageHeader } from '../../components/ui'
import AccountProfile from '../auth/AccountProfile'
import BankProfile from '../catalog/BankProfile'
import { useAuth } from '../auth/AuthContext'

export default function SettingsPage() {
  const { requestSignOut } = useAuth()
  return <>
    <PageHeader title="Settings" description="Manage your seller account and session." />
    <div className="max-w-4xl space-y-5">
      <AccountProfile />
      <BankProfile />
      <section className="panel flex items-center justify-between gap-3 p-6">
        <h2 className="text-base font-bold tracking-tight text-ink">Session</h2>
        <Button onClick={requestSignOut}><LogOut size={16} /> Log out</Button>
      </section>
    </div>
  </>
}
