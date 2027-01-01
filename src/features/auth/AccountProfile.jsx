import { useEffect, useState } from 'react'
import { Mail, Phone, User } from 'lucide-react'
import { FormSkeleton } from '../../components/Skeletons'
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

  return <section className="panel border-t-4 border-t-accent p-4 sm:p-6">
    {error ? <>
      <p role="alert" className="alert-error mb-3">{error}</p>
      <Button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Retry profile</Button>
    </> : !profile ? <FormSkeleton fields={3} label="Loading profile…" /> :
      <Form onSave={(values) => auth.updateProfile({
        name: values.get('name').trim(), email: values.get('email').trim(), phone: values.get('phone').trim() || null,
      })}>
        <h2 className="flex items-center gap-2.5 border-b border-line pb-3 text-base font-bold tracking-tight text-ink sm:col-span-2">
          <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent"><User size={16} aria-hidden="true" /></span>
          Account details
        </h2>
        <Field icon={User} label="Display name" name="name" required maxLength={100} defaultValue={profile.name} />
        <Field icon={Mail} label="Account email" name="email" type="email" required maxLength={254} defaultValue={profile.email || ''} />
        <Field full icon={Phone} label="Account phone" name="phone" type="tel" maxLength={24} defaultValue={profile.phone || ''} />
      </Form>}
  </section>
}
