import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Button, ConfirmDialog, PageHeader } from '../../components/ui'
import AccountProfile from '../auth/AccountProfile'
import BankProfile from '../catalog/BankProfile'
import { useAuth } from '../auth/AuthContext'

export default function SettingsPage() {
  const { signOut } = useAuth()
  const [confirming, setConfirming] = useState(false)
  return <>
    <PageHeader title="Settings" description="Manage your seller account and session." />
    <AccountProfile />
    <BankProfile />
    <section className="panel mt-4 flex max-w-3xl items-center justify-between gap-3 p-5 sm:p-6">
      <h2 className="text-sm font-bold">Session</h2>
      <Button onClick={() => setConfirming(true)}><LogOut size={16} /> Log out</Button>
    </section>
    {confirming && <ConfirmDialog title="Log out?" message="You’ll need to sign in again to access your seller workspace."
      action="Log out" onClose={() => setConfirming(false)} onConfirm={signOut} />}
  </>
}
