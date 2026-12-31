import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button, Field, Form } from '../../components/ui'
import { useAuth } from './AuthContext'

export default function AccountProfile() {
  const auth = useAuth()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { loadProfile } = auth
  useEffect(() => {
    let active = true
    loadProfile().then((user) => { if (active) setProfile(user) })
      .catch((failure) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [loadProfile, attempt])

  return <section className="panel p-6">
    {error ? <>
      <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      <Button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Retry profile</Button>
    </> : !profile ? <div role="status" className="flex items-center gap-2 text-sm text-muted">
      <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading profile…
    </div> :
      <Form onSave={(values) => auth.updateProfile({
        name: values.get('name').trim(), email: values.get('email').trim(), phone: values.get('phone').trim() || null,
      })}>
        <h2 className="border-b border-line pb-3 text-base font-bold tracking-tight text-ink sm:col-span-2">Account details</h2>
        <Field label="Display name" name="name" required maxLength={100} defaultValue={profile.name} />
        <Field label="Account email" name="email" type="email" required maxLength={254} defaultValue={profile.email || ''} />
        <Field label="Account phone" name="phone" type="tel" maxLength={24} defaultValue={profile.phone || ''} />
      </Form>}
  </section>
}
