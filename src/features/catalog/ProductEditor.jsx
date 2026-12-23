import { useEffect, useState } from 'react'
import { Button, Checkbox, Field, Form, SelectField } from '../../components/ui'
import { create, read, update } from './api'

const units = ['kg', 'g', 'litre', 'ml', 'pack', 'piece']
const emptyVariant = () => ({ key: crypto.randomUUID(), label: '', unit: 'piece', pricePaise: 0, mrpPaise: 0 })

export default function ProductEditor({ record, onSave, onClose }) {
  const [taxonomy, setTaxonomy] = useState(null)
  const [failure, setFailure] = useState('')
  const [attempt, retry] = useState(0)
  const [categoryId, setCategory] = useState(record?.categoryId ?? '')
  const [subcategoryId, setSubcategory] = useState(record?.subcategoryId ?? '')
  const [variants, setVariants] = useState(() => record?.variants.map((item) => ({ ...item, key: item.id })) ?? [emptyVariant()])
  useEffect(() => {
    let active = true
    read('taxonomy').then((value) => { if (active) setTaxonomy(value) })
      .catch((error) => { if (active) setFailure(error.message) })
    return () => { active = false }
  }, [attempt])
  const change = (key, fields) => setVariants((current) => current.map((item) => item.key === key ? { ...item, ...fields } : item))
  if (failure) return <div><p role="alert">{failure}</p><Button onClick={() => { setFailure(''); retry(attempt + 1) }}>Retry</Button></div>
  if (!taxonomy) return <p role="status">Loading categories...</p>
  if (!taxonomy.categories.length) return <p className="text-sm">No active categories. Ask Admin to publish one.</p>

  return <Form onClose={onClose} onSave={async (fields) => {
    const data = {
      name: fields.get('name'), brand: fields.get('brand'), description: fields.get('description'),
      categoryId, subcategoryId: subcategoryId || null, available: fields.has('available'),
      variants: variants.map(({ key, ...item }) => item),
    }
    await (record ? update('products/' + record.id, data) : create('products', data))
    onSave()
  }}>
    <Field label="Product name" name="name" maxLength={150} required defaultValue={record?.name} />
    <Field label="Brand" name="brand" maxLength={100} defaultValue={record?.brand} />
    <SelectField label="Category" required value={categoryId} placeholder="Choose a category" options={taxonomy.categories}
      onChange={(event) => { setCategory(event.target.value); setSubcategory('') }} />
    <SelectField label="Subcategory" value={subcategoryId} placeholder="No subcategory"
      options={taxonomy.subcategories.filter((row) => row.parentId === categoryId)} onChange={(event) => setSubcategory(event.target.value)} />
    <Field label="Description" full><textarea className="control" name="description" maxLength={1500} required defaultValue={record?.description} /></Field>
    <Checkbox label="Available in catalog" name="available" defaultChecked={record?.available ?? true} />
    <div className="space-y-3 sm:col-span-2">
      <p className="text-sm text-muted">Product details and images require approval. Set stock and store prices in Inventory.</p>
      {variants.map((item) => <div key={item.key} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2">
        <Field label="Variant label" maxLength={80} required value={item.label} onChange={(event) => change(item.key, { label: event.target.value })} />
        <SelectField label="Unit" options={units} value={item.unit} onChange={(event) => change(item.key, { unit: event.target.value })} />
        <Field label="Default selling price (INR)" type="number" step="0.01" min="0.01" required
          value={item.pricePaise ? item.pricePaise / 100 : ''} onChange={(event) => change(item.key, { pricePaise: Math.round(Number(event.target.value) * 100) })} />
        <Field label="Default MRP (INR)" type="number" step="0.01" min="0.01" required
          value={item.mrpPaise ? item.mrpPaise / 100 : ''} onChange={(event) => change(item.key, { mrpPaise: Math.round(Number(event.target.value) * 100) })} />
        <Button variant="danger" disabled={variants.length === 1} onClick={() => setVariants(variants.filter((row) => row.key !== item.key))}>Remove variant</Button>
      </div>)}
      <Button disabled={variants.length >= 12} onClick={() => setVariants([...variants, emptyVariant()])}>Add variant</Button>
    </div>
  </Form>
}
