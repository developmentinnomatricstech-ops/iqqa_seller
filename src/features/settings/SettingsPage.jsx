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
      <section className="panel flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-rose-500 p-4 sm:p-6 dark:border-l-rose-400">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <LogOut size={17} aria-hidden="true" />
          </span>
          <h2 className="text-base font-bold tracking-tight text-ink">Session</h2>
        </div>
        <Button onClick={requestSignOut} className="border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/50"><LogOut size={16} /> Log out</Button>
      </section>
    </div>
  </>
}
