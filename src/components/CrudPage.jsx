import { useState } from 'react'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { matches } from '../services/format'
import { Button, ConfirmDialog, Dialog, PageHeader, SearchBox, Table, Toolbar } from './ui'

export function RowActions({ onView, onEdit, onDelete }) {
  return <div className="flex justify-end gap-1">
    {onView && <Button variant="ghost" className="p-2" aria-label="View details" onClick={onView}><Eye size={16} /></Button>}
    {onEdit && <Button variant="ghost" className="p-2" aria-label="Edit record" onClick={onEdit}><Pencil size={16} /></Button>}
    {onDelete && <Button variant="danger" className="p-2" aria-label="Delete record" onClick={onDelete}><Trash2 size={16} /></Button>}
  </div>
}

export function CrudPage({
  title, description, noun, rows, columns, searchFields, onDelete, renderForm,
  renderDetail, filters, filterKey = '', extra, wide = false,
}) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const filtered = rows.filter((row) => matches(query, ...searchFields(row)))
  const close = () => setEditing(null)
  const actions = {
    key: 'actions', label: 'Actions', align: 'right', render: (row) => <RowActions
      onView={renderDetail ? () => setViewing(row) : undefined}
      onEdit={renderForm ? () => setEditing(row) : undefined}
      onDelete={onDelete ? () => setDeleting(row) : undefined} />,
  }
  return <>
    <PageHeader title={title} description={description} action={renderForm &&
      <Button variant="primary" onClick={() => setEditing({})}><Plus size={16} /> Add {noun}</Button>} />
    {extra}
    <section className="panel overflow-hidden">
      <Toolbar><SearchBox value={query} onChange={setQuery} placeholder={`Search ${title.toLowerCase()}…`} />{filters}</Toolbar>
      <Table rows={filtered} columns={[...columns, actions]} resetKey={`${query}|${filterKey}`} />
    </section>
    {editing && <Dialog title={`${editing.id ? 'Edit' : 'Add'} ${noun}`} onClose={close} wide={wide}>{renderForm(editing, close)}</Dialog>}
    {viewing && <Dialog title={viewing.name || viewing.id} onClose={() => setViewing(null)} wide={wide}>{renderDetail(viewing)}</Dialog>}
    {deleting && <ConfirmDialog title={`Delete ${noun}?`} message={`Remove “${deleting.name || deleting.id}” from IQQA Seller?`}
      onClose={() => setDeleting(null)} onConfirm={() => { onDelete(deleting.id); toast.success('Record deleted') }} />}
  </>
}
