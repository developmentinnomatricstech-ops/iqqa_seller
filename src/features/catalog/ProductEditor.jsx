import { useEffect, useState } from 'react'
import { Boxes, FileText, FolderTree, IndianRupee, Layers, Package, Plus, Scale, Store, Tag, Trash2 } from 'lucide-react'
import { FormSkeleton, Skeleton } from '../../components/Skeletons'
import { Badge, Button, Checkbox, Field, Form, SelectField } from '../../components/ui'
import { getSellerCommission, inr, read, saveProductEditor } from './api'
import ProductPhotos from './ProductPhotos'

const units = ['kg', 'g', 'litre', 'ml', 'pack', 'piece']
const freshVariant = () => ({ id: crypto.randomUUID(), label: '', unit: 'piece' })
const inventoryKey = (storeId, variantId) => storeId + ':' + variantId
const DIETARY_STORAGE_KEY = 'iqqa-product-dietary'

function readDietaryMap() {
  try {
    const raw = localStorage.getItem(DIETARY_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function getSavedDietaryType(product) {
  if (!product) return ''
  const fromApi = product.dietaryType || product.foodType || (product.isVeg === true ? 'VEG' : product.isVeg === false ? 'NON_VEG' : '')
  if (fromApi === 'VEG' || fromApi === 'NON_VEG') return fromApi
  const stored = product.id ? readDietaryMap()[product.id] : ''
  return stored === 'VEG' || stored === 'NON_VEG' ? stored : ''
}

function writeDietaryType(productId, value) {
  if (!productId) return
  try {
    const next = readDietaryMap()
    if (value === 'VEG' || value === 'NON_VEG') next[productId] = value
    else delete next[productId]
    localStorage.setItem(DIETARY_STORAGE_KEY, JSON.stringify(next))
  } catch {}
}

export function DietaryMark({ type, className = '' }) {
  if (type !== 'VEG' && type !== 'NON_VEG') return null
  const isVeg = type === 'VEG'
  return <span
    aria-label={isVeg ? 'Veg' : 'Non-Veg'}
    title={isVeg ? 'Veg' : 'Non-Veg'}
    className={`inline-grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px] bg-white dark:bg-surface ${isVeg
      ? 'border-[#0f8a43] dark:border-[#22c55e]'
      : 'border-[#d93025] dark:border-[#ef4444]'} ${className}`}>
    {isVeg
      ? <span className="size-2 rounded-full bg-[#0f8a43] dark:bg-[#22c55e]" />
      : <svg viewBox="0 0 10 10" className="size-2.5 fill-[#d93025] dark:fill-[#ef4444]" aria-hidden="true">
          <polygon points="5,1.4 8.8,8.4 1.2,8.4" />
        </svg>}
  </span>
}

function storeValues(variant, existing, storeId) {
  const prices = existing ?? variant
  return {
    storeId, variantId: variant.id,
    price: prices.pricePaise ? String(prices.pricePaise / 100) : '',
    mrp: prices.mrpPaise ? String(prices.mrpPaise / 100) : '',
    quantity: String(existing?.quantity ?? 0),
    lowStockAt: existing?.lowStockAt ?? 5,
    available: existing?.available ?? true,
  }
}

function moneyInPaise(value) {
  return /^\d{1,7}(\.\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value) * 100) : 0
}

function inventoryPayload(row) {
  const pricePaise = moneyInPaise(row.price)
  const mrpPaise = moneyInPaise(row.mrp)
  const quantity = Number(row.quantity)
  if (pricePaise < 1 || pricePaise > mrpPaise || mrpPaise > 100_000_000) {
    throw new Error('Enter a valid selling price and MRP. Selling price cannot exceed MRP.')
  }
  if (!/^\d+$/.test(row.quantity) || quantity > 1_000_000) throw new Error('Stock must be a whole number from 0 to 1,000,000.')
  return { storeId: row.storeId, variantId: row.variantId, pricePaise, mrpPaise, quantity, lowStockAt: row.lowStockAt, available: row.available }
}

function includeCurrent(options, id, name) {
  return id && !options.some((option) => option.id === id)
    ? [...options, { id, name: (name || 'Current selection') + ' (inactive)' }]
    : options
}

export default function ProductEditor({ record, stores, selectedStore, onSave, onClose, onSaving }) {
  const id = record?.id
  const [initial, setInitial] = useState(null)
  const [failure, setFailure] = useState('')
  const [attempt, retry] = useState(0)
  const [commissionBps, setCommissionBps] = useState(null)
  const [commissionError, setCommissionError] = useState(false)
  const [commissionAttempt, retryCommission] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([read('taxonomy'), id ? read('products/' + id + '/editor') : null])
      .then(([taxonomy, product]) => { if (active) setInitial({ taxonomy, product }) })
      .catch((error) => { if (active) setFailure(error.message) })
    return () => { active = false }
  }, [id, attempt])

  useEffect(() => {
    let active = true
    getSellerCommission()
      .then((result) => { if (active) { setCommissionBps(result.commissionBps); setCommissionError(false) } })
      .catch(() => { if (active) { setCommissionBps(null); setCommissionError(true) } })
    return () => { active = false }
  }, [id, commissionAttempt])

  if (failure) return <div className="space-y-3"><p role="alert" className="alert-error">{failure}</p>
    <Button onClick={() => { setFailure(''); retry((value) => value + 1) }}>Retry</Button>
  </div>
  if (!initial) return <FormSkeleton fields={6} label="Loading product form…" />

  return <ProductForm {...initial} commissionBps={commissionBps} commissionError={commissionError}
    onRetryCommission={() => { setCommissionError(false); retryCommission((value) => value + 1) }} stores={stores} selectedStore={selectedStore} onSave={onSave} onClose={onClose} onSaving={onSaving} />
}

function ProductForm({ product, taxonomy, stores, selectedStore, onSave, onClose, onSaving,
  commissionBps, commissionError, onRetryCommission }) {
  const [draftId] = useState(() => crypto.randomUUID())
  const [categoryId, setCategory] = useState(product?.categoryId ?? '')
  const [subcategoryId, setSubcategory] = useState(product?.subcategoryId ?? '')
  const [storeId, setStoreId] = useState(selectedStore?.id ?? stores[0]?.id ?? '')
  const [dietaryType, setDietaryType] = useState(() => getSavedDietaryType(product))
  const [variants, setVariants] = useState(() => product?.variants.length ? product.variants : [freshVariant()])
  const [photos, setPhotos] = useState(() => (product?.images ?? []).map((image) => ({ ...image, key: image.id })))
  const [initialInventory] = useState(() => new Map((product?.inventory ?? []).map((row) => [inventoryKey(row.storeId, row.variantId), row])))
  const [draftStock, setDraftStock] = useState({})
  const categories = includeCurrent(taxonomy.categories, product?.categoryId, product?.categoryName)
  const subcategories = includeCurrent(taxonomy.subcategories.filter((row) => row.parentId === categoryId),
    categoryId === product?.categoryId ? product?.subcategoryId : null, product?.subcategoryName)

  const editVariant = (id, values) =>
    setVariants((current) => current.map((variant) => variant.id === id ? { ...variant, ...values } : variant))

  async function save(fields) {
    const activeIds = new Set(variants.map(({ id }) => id))
    const inventory = Object.values(draftStock).filter((row) => activeIds.has(row.variantId)).map((row) => {
      try { return inventoryPayload(row) }
      catch (error) {
        const store = stores.find(({ id }) => id === row.storeId)?.store.name ?? 'Store'
        const variant = variants.find(({ id }) => id === row.variantId)?.label.trim() || 'Default variant'
        throw new Error(`${store} · ${variant}: ${error.message}`)
      }
    })
    const labels = new Set()
    const basePayload = {
      ...(product ? { expectedUpdatedAt: product.updatedAt } : { draftId }),
      name: fields.get('name'), brand: fields.get('brand'), description: fields.get('description'),
      categoryId, subcategoryId: subcategoryId || null, available: fields.has('available'),
      variants: variants.map((variant) => {
        const label = variant.label.trim() || (variants.length === 1 ? 'Standard' : '')
        if (!label || labels.has(label.toLowerCase())) throw new Error('Enter a distinct pack size or label for each variant.')
        labels.add(label.toLowerCase())
        const pricing = variant.pricePaise ? variant : inventory.find((row) => row.variantId === variant.id)
        if (!pricing) throw new Error(`Set a price and stock for “${label}” at a store.`)
        return { id: variant.id, label, unit: variant.unit, pricePaise: pricing.pricePaise, mrpPaise: pricing.mrpPaise }
      }),
      inventory,
      images: photos.map(({ id, key }) => id ? { id } : { uploadKey: key }),
    }
    const payload = (dietaryType || 'dietaryType' in (product ?? {}))
      ? { ...basePayload, dietaryType: dietaryType || null }
      : basePayload
    onSaving(true)
    try {
      let saved
      try {
        saved = await saveProductEditor(product?.id, payload, photos)
      } catch (failure) {
        const msg = String(failure?.message || '').toLowerCase()
        if ('dietaryType' in payload && (msg.includes('dietarytype') || msg.includes('unrecognized'))) {
          saved = await saveProductEditor(product?.id, basePayload, photos)
        } else {
          throw failure
        }
      }
      writeDietaryType(saved?.id ?? product?.id, dietaryType)
      onSave()
    } finally {
      onSaving(false)
    }
  }

  const resubmit = ['REJECTED', 'INACTIVE'].includes(product?.status)
  return <Form onClose={onClose} onSave={save} lockWhileSaving
    label={resubmit ? 'Resubmit for approval' : product ? 'Save changes' : 'Submit for approval'}
    success={!product || resubmit ? 'Product submitted for approval' : 'Product saved'}>
    <h3 className="flex items-center gap-2.5 text-base font-bold tracking-tight text-ink sm:col-span-2">
      <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent"><Package size={16} aria-hidden="true" /></span>
      Product details
    </h3>
    {!categories.length && <p className="rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-muted sm:col-span-2">An admin must activate a category before you can add a product.</p>}
    <Field icon={Package} label="Product name" name="name" maxLength={150} required defaultValue={product?.name} />
    <Field icon={Tag} label="Brand" name="brand" maxLength={100} defaultValue={product?.brand} />
    <SelectField icon={Layers} label="Category" required value={categoryId} placeholder="Choose a category" options={categories}
      onChange={(event) => { setCategory(event.target.value); setSubcategory('') }} />
    <SelectField icon={FolderTree} label="Subcategory" value={subcategoryId} placeholder="No subcategory" disabled={!categoryId}
      options={subcategories} onChange={(event) => setSubcategory(event.target.value)} />
    <Field icon={FileText} label="Description" required full><textarea className="control" name="description" rows={3} maxLength={1500} required defaultValue={product?.description} /></Field>
    <div className="space-y-3 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-canvas/45 px-4 py-2.5 text-sm font-medium text-ink">
          <input name="available" type="checkbox" defaultChecked={product?.available ?? true} className="size-4 accent-accent" />
          Available in catalog
        </label>
        <div role="group" aria-label="Food preference (optional)" className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Food type <span className="font-normal">(optional)</span></span>
          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-canvas/45 p-1">
            <button type="button" onClick={() => setDietaryType('')} aria-pressed={dietaryType === ''}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${dietaryType === ''
                ? 'bg-ink text-page shadow-xs'
                : 'text-muted hover:bg-surface hover:text-ink'}`}>
              None
            </button>
            <button type="button" onClick={() => setDietaryType((current) => current === 'VEG' ? '' : 'VEG')} aria-pressed={dietaryType === 'VEG'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${dietaryType === 'VEG'
                ? 'border-[#0f8a43] bg-[#eaf7ef] text-[#0b6b33] shadow-2xs dark:border-[#22c55e] dark:bg-[#102b1c] dark:text-[#4ade80]'
                : 'border-transparent text-ink hover:bg-surface'}`}>
              <DietaryMark type="VEG" />
              <span>Veg</span>
            </button>
            <button type="button" onClick={() => setDietaryType((current) => current === 'NON_VEG' ? '' : 'NON_VEG')} aria-pressed={dietaryType === 'NON_VEG'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${dietaryType === 'NON_VEG'
                ? 'border-[#d93025] bg-[#fdeceb] text-[#b32017] shadow-2xs dark:border-[#ef4444] dark:bg-[#2d1212] dark:text-[#f87171]'
                : 'border-transparent text-ink hover:bg-surface'}`}>
              <DietaryMark type="NON_VEG" />
              <span>Non-Veg</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <ProductPhotos photos={photos} onChange={setPhotos} />

    <section className="space-y-4 border-t border-line pt-5 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2.5 text-base font-bold tracking-tight text-ink">
          <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent"><Boxes size={16} aria-hidden="true" /></span>
          Variants, prices and stock
        </h3>
        <Button disabled={variants.length >= 12} onClick={() => setVariants((current) => [...current, freshVariant()])}><Plus size={15} aria-hidden="true" /> Add variant</Button>
      </div>
      <div className="space-y-2.5 rounded-xl border border-line bg-canvas/50 p-4">
        <SelectField icon={Store} label="Store for pricing and stock" options={stores.map(({ id, store }) => ({ id, name: store.name }))}
          value={storeId} placeholder="Choose a store" onChange={(event) => setStoreId(event.target.value)} />
        <p className="text-xs text-muted">Pack sizes are shared across stores. Prices and stock are saved separately for each store.</p>
      </div>
      {commissionError ? <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-4 py-3 text-sm">
        <p role="alert" className="text-ink">Commission estimates are unavailable.</p>
        <Button className="min-h-8 px-3 py-1 text-xs" onClick={onRetryCommission}>Retry commission</Button>
      </div> : commissionBps == null && <div role="status" className="flex items-center gap-2">
        <Skeleton className="h-4 w-44" />
        <span className="sr-only">Loading commission rate…</span>
      </div>}
      {!storeId && <p className="rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-muted">Select a store to set prices and stock.</p>}
      {variants.map((variant, index) => {
        const key = inventoryKey(storeId, variant.id)
        const saved = initialInventory.get(key)
        const draft = draftStock[key]
        const values = draft ?? storeValues(variant, saved, storeId)
        const changeStock = (fields) => setDraftStock((current) => ({
          ...current, [key]: { ...(current[key] ?? values), ...fields },
        }))
        return <div key={variant.id} className="overflow-hidden rounded-xl border border-line bg-canvas/40">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5">
            <h4 className="text-sm font-semibold text-ink">{variants.length === 1 ? 'Default variant' : `Variant ${index + 1}`}</h4>
            {variants.length > 1 && <Button variant="danger" className="min-h-8 px-2.5 py-1 text-xs"
              onClick={() => setVariants((current) => current.filter(({ id }) => id !== variant.id))}><Trash2 size={13} aria-hidden="true" /> Remove variant</Button>}
          </div>
          <div className="space-y-4 p-3.5 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field icon={Tag} label="Pack size / variant label" maxLength={80} placeholder={variants.length === 1 ? 'Standard, or 500 g' : 'e.g. 500 g'}
                value={variant.label} required={variants.length > 1} onChange={(event) => editVariant(variant.id, { label: event.target.value })} />
              <SelectField icon={Scale} label="Unit" options={units} value={variant.unit} onChange={(event) => editVariant(variant.id, { unit: event.target.value })} />
            </div>
            {storeId && <StoreFields values={values} configured={Boolean(saved || draft)} onChange={changeStock} commissionBps={commissionBps} />}
          </div>
        </div>
      })}
    </section>
  </Form>
}

function StoreFields({ values, configured, onChange, commissionBps }) {
  const price = moneyInPaise(values.price)
  const commission = commissionBps == null || price < 1 ? null : Math.floor((price * commissionBps + 5000) / 10000)
  const mrp = moneyInPaise(values.mrp)
  const discount = price > 0 && mrp >= price ? Math.round((mrp - price) / mrp * 100) : null
  const quantity = Number(values.quantity)
  const status = !configured ? 'Inventory not set' : !values.available ? 'Unavailable'
    : quantity === 0 ? 'Out of stock' : quantity <= values.lowStockAt ? 'Low stock' : 'In stock'
  return <>
    <div className="grid gap-3 min-[460px]:grid-cols-3">
      <Field icon={IndianRupee} label="MRP (₹)" inputMode="decimal" placeholder="0.00" value={values.mrp} onChange={(event) => onChange({ mrp: event.target.value })} />
      <Field icon={IndianRupee} label="Selling price (₹)" inputMode="decimal" placeholder="0.00" value={values.price} onChange={(event) => onChange({ price: event.target.value })} />
      <Field icon={Boxes} label="Stock quantity" inputMode="numeric" placeholder="0" value={values.quantity} onChange={(event) => onChange({ quantity: event.target.value })} />
    </div>
    {commission != null && <dl className="grid gap-2.5 min-[460px]:grid-cols-3 sm:gap-3">
      <div className="rounded-xl border border-line bg-surface p-3 text-sm">
        <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">Selling price</dt>
        <dd className="mt-1 font-semibold tabular-nums text-ink">{inr(price)}</dd>
      </div>
      <div className="rounded-xl border border-line bg-surface p-3 text-sm">
        <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">IQQA commission ({commissionBps / 100}%)</dt>
        <dd className="mt-1 font-semibold tabular-nums text-ink">{inr(commission)}</dd>
      </div>
      <div className="rounded-xl border border-accent/25 bg-accent-soft/45 p-3 text-sm">
        <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">Estimated seller earnings</dt>
        <dd className="mt-1 font-bold tabular-nums text-accent-text">{inr(price - commission)}</dd>
      </div>
    </dl>}
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <label className="flex cursor-pointer items-center gap-2 font-medium text-ink">
        <input className="size-4 accent-accent" type="checkbox" checked={values.available}
          onChange={(event) => onChange({ available: event.target.checked })} />
        Available at this store
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{status}</Badge>
        <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-semibold tabular-nums text-muted">{discount == null ? 'Discount —' : `${discount}% discount`}</span>
        {!configured && <Button className="min-h-8 border-accent/30 bg-accent-soft/60 px-3 py-1 text-xs text-accent-text hover:bg-accent-soft" onClick={() => onChange({})}>Add inventory</Button>}
      </div>
    </div>
  </>
}

