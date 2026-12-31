import { useState } from 'react'
import { Boxes, FileText, IndianRupee, Layers, Package, Plus, Scale, Tag, X } from 'lucide-react'
import ImageUploader from '../../components/ImageUploader'
import { Button, Checkbox, Field, Form, SelectField } from '../../components/ui'
import { discount } from '../../services/format'
import { saveProduct } from './products.service'

const newVariant = () => ({ key: crypto.randomUUID(), label: '', price: '', mrp: '', stock: '' })

export default function ProductForm({ product, categories, sellerId, close }) {
  const [gallery, setGallery] = useState(product.gallery || [])
  const [variants, setVariants] = useState(() => (product.variants || []).map((variant) => ({ ...variant, key: crypto.randomUUID() })))
  function save(values) {
    saveProduct(sellerId, {
      ...product, name: values.get('name').trim(), description: values.get('description').trim(),
      categoryId: values.get('categoryId'), unit: values.get('unit').trim(),
      price: Number(values.get('price')), mrp: Number(values.get('mrp')), stock: Number(values.get('stock')),
      inStock: values.has('inStock'), gallery,
      variants: variants.map(({ label, price, mrp, stock }) => ({ label: label.trim(), price: Number(price), mrp: Number(mrp), stock: Number(stock) })),
    })
    close()
  }
  function update(key, change) {
    setVariants((current) => current.map((variant) => variant.key === key ? { ...variant, ...change } : variant))
  }
  return <Form onSave={save} onClose={close}>
    <Field icon={Package} label="Product name" name="name" required defaultValue={product.name} />
    <SelectField icon={Layers} label="Category" name="categoryId" options={categories} placeholder="Choose category" required defaultValue={product.categoryId || ''} />
    <Field icon={Scale} label="Unit" name="unit" required placeholder="500 g" defaultValue={product.unit} />
    <Field icon={Boxes} label="Stock quantity" name="stock" type="number" min="0" step="1" required defaultValue={product.stock ?? 0} />
    <Field icon={IndianRupee} label="Selling price (₹)" name="price" type="number" min="0" step="0.01" required defaultValue={product.price} />
    <Field icon={IndianRupee} label="MRP (₹)" name="mrp" type="number" min="0" step="0.01" required defaultValue={product.mrp} />
    <Field full icon={FileText} label="Description"><textarea className="control" name="description" rows="2" defaultValue={product.description} /></Field>
    <Checkbox label="Available for sale" name="inStock" defaultChecked={product.inStock ?? true} />
    <ImageUploader label="Product images" images={gallery} onChange={setGallery} multiple />
    <div className="sm:col-span-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Variants</h3>
        <Button onClick={() => setVariants((current) => [...current, newVariant()])}><Plus size={15} /> Add variant</Button>
      </div>
      {variants.map((variant) => <div key={variant.key} className="mb-2 grid grid-cols-2 items-end gap-2 rounded-xl border border-line bg-canvas/40 p-3 sm:grid-cols-4">
        <Field icon={Tag} label="Label" required value={variant.label} onChange={(event) => update(variant.key, { label: event.target.value })} />
        <Field icon={IndianRupee} label="Price (₹)" type="number" min="0" step="0.01" required value={variant.price} onChange={(event) => update(variant.key, { price: event.target.value })} />
        <Field icon={IndianRupee} label="MRP (₹)" type="number" min="0" step="0.01" required value={variant.mrp} onChange={(event) => update(variant.key, { mrp: event.target.value })} />
        <Field icon={Boxes} label="Stock" type="number" min="0" step="1" required value={variant.stock} onChange={(event) => update(variant.key, { stock: event.target.value })} />
        <div className="col-span-2 flex items-center justify-between sm:col-span-4">
          <span className="text-xs text-muted">{discount(Number(variant.price), Number(variant.mrp))}% off</span>
          <Button variant="danger" onClick={() => setVariants((current) => current.filter((item) => item.key !== variant.key))}><X size={15} /> Remove variant</Button>
        </div>
      </div>)}
    </div>
  </Form>
}
