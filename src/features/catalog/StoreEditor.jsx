import { useState } from 'react'
import { Checkbox, Form } from '../../components/ui'
import StoreFields, { emptyStore } from '../sellers/StoreFields'
import CoverageEditor, { emptyCoverage } from '../sellers/CoverageEditor'

export default function StoreEditor({ record, account, mode = 'all', onSave, onClose }) {
  const [store, setStore] = useState(() => record?.store ?? emptyStore(account ?? {}))
  const [coverage, setCoverage] = useState(() => record?.coverage ?? emptyCoverage())
  const [area, setArea] = useState(false)
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState(record?.updatedAt)
  return <Form onClose={onClose} onSave={async (fields) => {
    if (area) throw new Error('Save or cancel the exclusion first.')
    if (mode !== 'profile' && (coverage.center.latitude === '' || coverage.center.longitude === '' ||
      Math.abs(Number(coverage.center.latitude)) > 85 || Math.abs(Number(coverage.center.longitude)) > 180)) {
      throw new Error('Select your shop location on the map or use current location.')
    }
    const saved = await onSave({
      store, coverage, active: mode === 'coverage' ? record.active : fields.has('active'), expectedUpdatedAt,
    })
    if (saved?.updatedAt) setExpectedUpdatedAt(saved.updatedAt)
  }}>
    {mode !== 'coverage' && <>
      <StoreFields store={store} onChange={setStore} />
      <Checkbox label="Store active" name="active" defaultChecked={record?.active ?? true} />
    </>}
    {mode !== 'profile' && <CoverageEditor value={coverage} onChange={setCoverage} onEditingChange={setArea} locate />}
  </Form>
}
