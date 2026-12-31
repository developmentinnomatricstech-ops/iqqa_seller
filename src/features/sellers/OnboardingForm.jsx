import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Clock, FileCheck2, FileText, IdCard, Mail, MapPin, Phone, ShieldAlert, Store, User } from 'lucide-react'
import { Button, Details, Field, Form } from '../../components/ui'
import { useAuth } from '../auth/AuthContext'
import StoreFields, { emptyStore } from './StoreFields'
import CoverageEditor, { emptyCoverage } from './CoverageEditor'
import FileList, { fileNames } from './FileList'
import { deleteFile, previewFile, submitApplication, uploadFile } from './sellers.service'

const steps = ['Personal details', 'Store details', 'Verification files', 'Location and coverage', 'Review and submit']
const stepIcons = [User, Store, FileCheck2, MapPin, ClipboardCheck]

function draftKey(userId, revision) {
  return `iqqa-onboarding-draft:${userId ?? 'seller'}:${revision ?? 0}`
}

function readDraft(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function OnboardingForm({ record, onDone }) {
  const auth = useAuth()
  const contact = auth.session.user
  const policy = record.requirements
  const storageKey = draftKey(contact.id, record.revision)
  const [initialDraft] = useState(() => readDraft(storageKey))

  const [step, setStep] = useState(() => {
    const saved = initialDraft?.step
    return Number.isInteger(saved) && saved >= 0 && saved < steps.length ? saved : 0
  })
  const [maxStep, setMaxStep] = useState(() => {
    const saved = initialDraft?.maxStep
    return Number.isInteger(saved) && saved >= 0 && saved < steps.length ? Math.max(saved, step) : step
  })
  const [personal, setPersonal] = useState(() => ({
    name: initialDraft?.personal?.name ?? contact.name ?? '',
    email: initialDraft?.personal?.email ?? contact.email ?? '',
    phone: initialDraft?.personal?.phone ?? contact.phone ?? '',
  }))
  const [store, setStore] = useState(() => {
    const base = record.store || emptyStore(contact)
    const saved = initialDraft?.store
    if (!saved) return base
    return {
      ...base,
      ...saved,
      address: { ...base.address, ...saved.address },
      hours: Array.isArray(saved.hours) && saved.hours.length === base.hours.length ? saved.hours : base.hours,
    }
  })
  const [coverage, setCoverage] = useState(() => {
    const base = record.coverage || emptyCoverage()
    const saved = initialDraft?.coverage
    if (!saved) return base
    return {
      ...base,
      ...saved,
      center: { ...base.center, ...saved.center },
      exclusions: Array.isArray(saved.exclusions) ? saved.exclusions : base.exclusions,
    }
  })
  const [kyc, setKyc] = useState(() => ({
    pan: initialDraft?.kyc?.pan ?? record.pan ?? '',
    gstin: initialDraft?.kyc?.gstin ?? record.gstin ?? '',
  }))
  const [files, setFiles] = useState(record.files)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [editingArea, setEditingArea] = useState(false)
  const [dummy, setDummy] = useState(() => Boolean(initialDraft?.dummy))
  const [finalDummy, setFinalDummy] = useState(() => Boolean(initialDraft?.finalDummy))
  const StepIcon = stepIcons[step]

  useEffect(() => {
    setMaxStep((current) => Math.max(current, step))
  }, [step])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        step,
        maxStep: Math.max(maxStep, step),
        personal,
        store,
        coverage,
        kyc,
        dummy,
        finalDummy,
      }))
    } catch {}
  }, [storageKey, step, maxStep, personal, store, coverage, kyc, dummy, finalDummy])

  async function next() {
    if (step === 0) {
      const profile = { name: personal.name, email: personal.email, phone: personal.phone }
      if (Object.entries(profile).some(([field, value]) => contact[field] !== value)) await auth.updateProfile(profile)
    }
    if (step === 2) {
      if (uploadBusy) throw new Error('Wait for the current upload to finish.')
      const kinds = new Set(files.map(({ purpose }) => purpose))
      const required = [...policy.requiredDocuments.filter((purpose) => purpose !== 'LOGO'), ...(kyc.gstin.trim() ? ['GST_CERTIFICATE'] : [])]
      if (required.some((purpose) => purpose === 'IDENTITY'
        ? !kinds.has('MASKED_AADHAAR') && !kinds.has('ALTERNATIVE_ID') : !kinds.has(purpose))) {
        throw new Error('Upload all required store images and verification files.')
      }
    }
    if (step === 3) {
      if (editingArea) throw new Error('Save or cancel the excluded area before continuing.')
      const lat = Number(coverage.center.latitude)
      const lng = Number(coverage.center.longitude)
      if (coverage.center.latitude === '' || coverage.center.longitude === '' || Math.abs(lat) > 85 || Math.abs(lng) > 180) {
        throw new Error('Select your shop location on the map or use current location.')
      }
    }
    if (step < steps.length - 1) return setStep(step + 1)
    const result = await submitApplication({
      store, coverage, pan: kyc.pan, gstin: kyc.gstin.trim() || null, dummyDocuments: finalDummy,
    })
    try { localStorage.removeItem(storageKey) } catch {}
    onDone(result)
  }

  return <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
    <aside className="panel overflow-hidden lg:sticky lg:top-6">
      <div className="h-1.5 w-full bg-canvas">
        <div className="h-full bg-accent transition-all duration-300" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <img src="/images/iqqa-logo.png" alt="IQQA" className="size-7 rounded-lg ring-1 ring-line" />
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-muted">IQQA Seller</span>
        </div>
        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink">{step + 1} / {steps.length}</span>
      </div>
      <ol aria-label="Application steps" className="flex gap-2 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:p-3.5">
        {steps.map((heading, index) => {
          const done = index < step
          const current = index === step
          const visited = index <= maxStep
          const clickable = visited && !current && !uploadBusy && !editingArea
          return <li key={heading} aria-current={current ? 'step' : undefined} className="shrink-0 lg:shrink">
            <button type="button" disabled={!clickable} onClick={() => clickable && setStep(index)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all disabled:cursor-default ${current
                ? 'bg-ink font-semibold text-page shadow-xs'
                : visited
                  ? 'font-medium text-ink hover:bg-canvas'
                  : 'font-medium text-muted opacity-75'}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold transition-colors ${current
                ? 'bg-accent text-white'
                : done
                  ? 'bg-accent-soft text-accent-text ring-1 ring-accent/25'
                  : 'border border-line bg-canvas text-muted'}`}>
                {done ? <Check size={14} strokeWidth={2.5} aria-hidden="true" /> : index + 1}
              </span>
              <span className="truncate">{heading}</span>
            </button>
          </li>
        })}
      </ol>
    </aside>

    <section className="panel overflow-hidden border-t-4 border-t-accent">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/50 px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-accent/20">
            <StepIcon size={19} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted tabular-nums">{step + 1} / {steps.length}</p>
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">{steps[step]}</h2>
          </div>
        </div>
      </div>

      <div key={step} className="enter p-6 sm:p-8">
        <Form
          label={step === 4 ? 'Submit application' : <>Continue <ArrowRight size={15} aria-hidden="true" /></>}
          success={step === 4 ? 'Submitted for review' : null}
          onSave={next}
          footerLeft={step > 0 && <Button disabled={uploadBusy || editingArea} onClick={() => setStep(step - 1)}>
            <ArrowLeft size={15} aria-hidden="true" /> Back
          </Button>}>
          {step === 0 && <>
            <Field full icon={User} label="Full name" name="name" required maxLength={100} value={personal.name}
              onChange={(event) => setPersonal((current) => ({ ...current, name: event.target.value }))} />
            <Field icon={Mail} label="Email" name="email" type="email" required value={personal.email}
              onChange={(event) => setPersonal((current) => ({ ...current, email: event.target.value }))} />
            <Field icon={Phone} label="Phone" name="phone" type="tel" required maxLength={24} value={personal.phone}
              onChange={(event) => setPersonal((current) => ({ ...current, phone: event.target.value }))} />
          </>}
          {step === 1 && <StoreFields store={store} onChange={setStore} />}
          {step === 2 && <>
            <div className="flex items-start gap-3 rounded-xl border border-accent/25 bg-accent-soft/75 p-4 text-sm text-ink sm:col-span-2">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <p>A masked Aadhaar must hide the first eight digits. You can use an alternative identity document instead.</p>
            </div>
            <Field icon={IdCard} label="PAN" maxLength={10} value={kyc.pan} required
              pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" onChange={(event) => setKyc({ ...kyc, pan: event.target.value })} />
            <Field icon={FileText} label={policy.gstRequired ? 'GSTIN' : 'GSTIN (optional)'} maxLength={15} value={kyc.gstin} required={policy.gstRequired}
              pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]"
              onChange={(event) => setKyc({ ...kyc, gstin: event.target.value })} />
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-canvas/50 px-4 py-3 text-sm font-medium text-ink sm:col-span-2">
              <input type="checkbox" className="size-4 accent-accent" required checked={dummy}
                onChange={(event) => setDummy(event.target.checked)} />
              I confirm these files and identifiers are accurate for onboarding review.
            </label>
            <div className="sm:col-span-2">
              {policy.requiredDocuments.includes('IDENTITY') &&
                <p className="mb-2.5 text-xs text-muted">Required identity file: masked Aadhaar or alternative identity document.</p>}
              <FileList files={files} onPreview={previewFile} onBusy={setUploadBusy}
                required={[...policy.requiredDocuments.filter((purpose) => purpose !== 'LOGO'), ...(kyc.gstin.trim() ? ['GST_CERTIFICATE'] : [])]}
                onUpload={async (purpose, file) => {
                  if (!dummy) throw new Error('Confirm the verification statement above before uploading.')
                  const result = await uploadFile(purpose, file)
                  setFiles((current) => [...current.filter((item) => item.purpose !== purpose), result])
                }}
                onDelete={async (purpose) => {
                  await deleteFile(purpose)
                  setFiles((current) => current.filter((item) => item.purpose !== purpose))
                }} />
            </div>
          </>}
          {step === 3 && <CoverageEditor value={coverage} onChange={setCoverage} onEditingChange={setEditingArea} locate />}
          {step === 4 && <>
            <div className="space-y-4 sm:col-span-2">
              <Details entries={[
                ['Seller', personal.name], ['Account contact', [personal.email, personal.phone].filter(Boolean).join(' / ')],
                ['Store', store.name], ['Business type', store.businessType],
                ['Description', store.description], ['Store contact', store.email + ' / ' + store.phone],
                ['Address', [store.address.line1, store.address.line2, store.address.city, store.address.state, store.address.pinCode].filter(Boolean).join(', ')],
                ['Location', coverage.center.latitude + ', ' + coverage.center.longitude],
                ['Delivery radius', coverage.radiusKm + ' km'], ['Excluded areas', coverage.exclusions.map((area) => area.name).join(', ') || 'None'],
                ['PAN', kyc.pan], ['GSTIN', kyc.gstin || 'None'],
                ['Uploaded files', files.map(({ purpose }) => fileNames[purpose]).join(', ') || 'None'],
              ]} />
              <div className="overflow-hidden rounded-xl border border-line bg-surface">
                <p className="flex items-center gap-2 border-b border-line bg-canvas px-4 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-muted">
                  <Clock size={14} className="text-accent" aria-hidden="true" /> Operating hours
                </p>
                <ul className="grid divide-y divide-line text-xs sm:grid-cols-2 sm:divide-y-0">
                  {store.hours.map((day) => <li key={day.day} className="flex items-center justify-between gap-2 border-line px-4 py-2.5 sm:border-b sm:odd:border-r">
                    <span className="font-semibold text-ink">{day.day}</span>
                    <span className="tabular-nums text-muted">{day.closed ? 'Closed' : day.opens + ' - ' + day.closes}</span>
                  </li>)}
                </ul>
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-accent/25 bg-accent-soft/45 px-4 py-3 text-sm font-medium text-ink sm:col-span-2">
              <input type="checkbox" className="size-4 accent-accent" name="finalDummy" required checked={finalDummy}
                onChange={(event) => setFinalDummy(event.target.checked)} />
              I confirm the application information and documents are accurate.
            </label>
          </>}
        </Form>
      </div>
    </section>
  </div>
}
