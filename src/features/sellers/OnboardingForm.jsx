import { useState } from 'react'
import { Badge, Button, Details, Field, Form } from '../../components/ui'
import { useAuth } from '../auth/AuthContext'
import StoreFields, { emptyStore } from './StoreFields'
import CoverageEditor, { emptyCoverage } from './CoverageEditor'
import FileList, { fileNames } from './FileList'
import { previewFile, submitApplication, uploadFile } from './sellers.service'

const steps = ['Personal details', 'Store details', 'Verification files', 'Location and coverage', 'Review and submit']

export default function OnboardingForm({ record, onDone }) {
  const auth = useAuth()
  const [step, setStep] = useState(0)
  const [store, setStore] = useState(() => record.store || emptyStore(auth.session.user))
  const [coverage, setCoverage] = useState(() => record.coverage || emptyCoverage())
  const [kyc, setKyc] = useState({ pan: record.pan || '', gstin: record.gstin || '' })
  const [files, setFiles] = useState(record.files)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [editingArea, setEditingArea] = useState(false)
  const [dummy, setDummy] = useState(false)
  const contact = auth.session.user
  const policy = record.requirements

  async function next(values) {
    if (step === 0) {
      const profile = { name: values.get('name'), email: values.get('email'), phone: values.get('phone') }
      if (Object.entries(profile).some(([field, value]) => contact[field] !== value)) await auth.updateProfile(profile)
    }
    if (step === 2) {
      if (uploadBusy) throw new Error('Wait for the current upload to finish.')
      const kinds = new Set(files.map(({ purpose }) => purpose))
      const required = [...policy.requiredDocuments, ...(kyc.gstin.trim() ? ['GST_CERTIFICATE'] : [])]
      if (required.some((purpose) => purpose === 'IDENTITY'
        ? !kinds.has('MASKED_AADHAAR') && !kinds.has('ALTERNATIVE_ID') : !kinds.has(purpose))) {
        throw new Error('Upload all required store images and dummy verification files.')
      }
    }
    if (step === 3 && editingArea) throw new Error('Save or cancel the excluded area before continuing.')
    if (step < steps.length - 1) return setStep(step + 1)
    const result = await submitApplication({
      store, coverage, pan: kyc.pan, gstin: kyc.gstin.trim() || null, dummyDocuments: values.has('finalDummy'),
    })
    onDone(result)
  }

  return <section className="panel p-5 sm:p-7">
    <ol aria-label="Application steps" className="mb-6 flex flex-wrap gap-2 border-b border-line pb-5">
      {steps.map((heading, index) => {
        const tone = step === index
          ? 'bg-ink text-page shadow-xs'
          : index < step
            ? 'bg-accent-soft text-accent-text ring-1 ring-inset ring-accent/30'
            : 'border border-line bg-surface text-muted'
        return <li key={heading} aria-current={step === index ? 'step' : undefined}>
          <span className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ${tone}`}>
            {index + 1 + '. ' + heading}
          </span>
        </li>
      })}
    </ol>
    <h2 className="mb-5 text-lg font-bold tracking-tight text-ink">{steps[step]}</h2>
    <Form key={step} label={step === 4 ? 'Submit application' : 'Continue'} success={step === 4 ? 'Submitted for review' : null}
      onSave={next}>
      {step === 0 && <>
        <Field label="Full name" name="name" required maxLength={100} defaultValue={contact.name} />
        <Field label="Email" name="email" type="email" required defaultValue={contact.email || ''} />
        <Field label="Phone" name="phone" type="tel" required maxLength={24} defaultValue={contact.phone || ''} />
      </>}
      {step === 1 && <StoreFields store={store} onChange={setStore} />}
      {step === 2 && <>
        <p className="rounded-lg bg-accent-soft p-3 text-sm sm:col-span-2">Use dummy identifiers and dummy files only. A masked Aadhaar sample must hide the first eight digits. You can use a dummy alternative identity document instead.</p>
        <Field label="Dummy PAN" maxLength={10} value={kyc.pan} required
          pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" onChange={(event) => setKyc({ ...kyc, pan: event.target.value })} />
        <Field label={policy.gstRequired ? 'Dummy GSTIN' : 'Dummy GSTIN (optional)'} maxLength={15} value={kyc.gstin} required={policy.gstRequired}
          pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]"
          onChange={(event) => setKyc({ ...kyc, gstin: event.target.value })} />
        <label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-accent" required checked={dummy}
          onChange={(event) => setDummy(event.target.checked)} /> I am using sample files and identifiers for onboarding evaluation.</label>
        <div className="sm:col-span-2">
          {policy.requiredDocuments.includes('IDENTITY') &&
            <p className="mb-2 text-xs text-muted">Required identity file: masked Aadhaar sample or alternative identity sample.</p>}
          <FileList files={files} onPreview={previewFile} onBusy={setUploadBusy}
            required={[...policy.requiredDocuments, ...(kyc.gstin.trim() ? ['GST_CERTIFICATE'] : [])]}
            onUpload={async (purpose, file) => {
              if (!dummy) throw new Error('Confirm that you are using sample files before uploading.')
              const result = await uploadFile(purpose, file)
              setFiles((current) => [...current.filter((item) => item.purpose !== purpose), result])
            }} />
        </div>
      </>}
      {step === 3 && <CoverageEditor value={coverage} onChange={setCoverage} onEditingChange={setEditingArea} locate />}
      {step === 4 && <>
        <div className="space-y-3 sm:col-span-2">
          <Details entries={[
            ['Seller', contact.name], ['Account contact', [contact.email, contact.phone].filter(Boolean).join(' / ')],
            ['Store', store.name], ['Business type', store.businessType],
            ['Description', store.description], ['Store contact', store.email + ' / ' + store.phone],
            ['Address', [store.address.line1, store.address.line2, store.address.city, store.address.state, store.address.pinCode].filter(Boolean).join(', ')],
            ['Location', coverage.center.latitude + ', ' + coverage.center.longitude],
            ['Delivery radius', coverage.radiusKm + ' km'], ['Excluded areas', coverage.exclusions.map((area) => area.name).join(', ') || 'None'],
            ['Dummy PAN', kyc.pan], ['Dummy GSTIN', kyc.gstin || 'None'],
            ['Uploaded files', files.map(({ purpose }) => fileNames[purpose]).join(', ') || 'None'],
          ]} />
          <p className="text-sm font-semibold">Operating hours</p>
          <ul className="grid gap-1 text-xs text-muted sm:grid-cols-2">
            {store.hours.map((day) => <li key={day.day}>{day.day + ': ' + (day.closed ? 'Closed' : day.opens + ' - ' + day.closes)}</li>)}
          </ul>
        </div>
        <label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-accent" name="finalDummy" required />
          I confirm the application uses dummy identity information and documents.</label>
      </>}
      {step > 0 && <div className="sm:col-span-2">
        <Button disabled={uploadBusy || editingArea} onClick={() => setStep(step - 1)}>Back</Button>
      </div>}
    </Form>
  </section>
}
