'use client'

import { Bold, ImagePlus, Sparkles, Table } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { InlineText, RichContent } from '@/components/study/RichContent'
import { imageMarkdown, insertBlock, parseContent, tableMarkdown, toggleBold } from '@/lib/rich-content'

const lines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)
const imageSources = (text: string) => parseContent(text).flatMap((b) => (b.type === 'image' ? [b.src] : [])).join()

export function RichFieldEditor({ label, field, value, onChange, context, rows, required = true }: {
  required?: boolean;
  label: string; field: 'stem' | 'choices' | 'why'; value: string; onChange: (value: string) => void; context: string; rows: number
}) {
  const id = useId()
  const area = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const latest = useRef(value)
  latest.current = value
  const [grid, setGrid] = useState<string[][] | null>(null)
  const [working, setWorking] = useState('')
  const [error, setError] = useState('')
  const [suggestion, setSuggestion] = useState('')
  const [preview, setPreview] = useState(false)

  const placed = useRef(false)
  const caret = () => (placed.current ? area.current?.selectionEnd : undefined) ?? latest.current.length

  function bold() {
    const el = area.current
    if (!el) return
    const next = toggleBold(value, el.selectionStart, el.selectionEnd)
    onChange(next.value)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(next.start, next.end) })
  }

  async function upload(file: File) {
    setError('')
    setWorking('image')
    const at = caret()
    try {
      const form = new FormData()
      form.set('image', file)
      const r = await fetch('/api/explanation-image', { method: 'POST', body: form })
      const d = (await r.json().catch(() => ({}))) as { name?: string; error?: string }
      if (!r.ok || !d.name) throw new Error(d.error || 'Could not save that picture.')
      onChange(insertBlock(latest.current, at, imageMarkdown(field === 'stem' ? 'Question picture' : 'Explanation picture', d.name)))
      setPreview(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that picture.')
    } finally { setWorking('') }
  }

  async function improve() {
    setError('')
    setSuggestion('')
    setWorking('wording')
    try {
      const r = await fetch('/api/admin/wording', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field, text: value, context }) })
      const d = (await r.json().catch(() => ({}))) as { text?: string; error?: string }
      if (!r.ok || !d.text) throw new Error(d.error || 'Could not suggest wording.')
      if (field === 'choices' && lines(d.text).length !== lines(value).length) throw new Error('The suggestion changed the number of choices, so it was discarded.')
      if (imageSources(d.text) !== imageSources(value)) throw new Error('The suggestion changed a picture, so it was discarded.')
      setSuggestion(d.text)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not suggest wording.')
    } finally { setWorking('') }
  }

  const show = (text: string) => field === 'why' || field === 'stem' ? <RichContent source={text} /> : <p className="pb-rich__text"><InlineText text={text} /></p>

  return (
    <div className="pb-editor-field">
      <label htmlFor={id}>{label}</label>
      <div className="pb-actions" role="toolbar" aria-label={`${label} tools`}>
        <button type="button" className="pb-button-ghost" onMouseDown={(e) => e.preventDefault()} onClick={bold}><Bold aria-hidden="true" /> Bold</button>
        {field === 'why' && <button type="button" className="pb-button-ghost" onClick={() => setGrid([['Heading 1', 'Heading 2'], ['', ''], ['', '']])}><Table aria-hidden="true" /> Add table</button>}
        {(field === 'why' || field === 'stem') && <>
          <button type="button" className="pb-button-ghost" disabled={!!working} onClick={() => picker.current?.click()}><ImagePlus aria-hidden="true" /> {working === 'image' ? 'Uploading…' : 'Add picture'}</button>
          <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (file) void upload(file) }} />
        </>}
        <button type="button" className="pb-button-ghost" disabled={!!working || !value.trim()} onClick={() => void improve()}><Sparkles aria-hidden="true" /> {working === 'wording' ? 'Improving…' : 'Improve wording'}</button>
        <button type="button" className="pb-button-ghost" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview'}</button>
      </div>
      <textarea id={id} ref={area} className="pb-textarea" rows={rows} value={value} required={required} onFocus={() => { placed.current = true }} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); bold() } }} />
      {error && <p className="pb-alert" role="alert">{error}</p>}
      {grid && <div className="pb-editor-box" onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
        <div className="pb-rich__table"><table><tbody>
          {grid.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>
            <input className="pb-input" aria-label={r === 0 ? `Column ${c + 1} heading` : `Row ${r}, column ${c + 1}`} value={cell}
              onChange={(e) => setGrid(grid.map((line, i) => i === r ? line.map((v, j) => j === c ? e.target.value : v) : line))} />
          </td>)}</tr>)}
        </tbody></table></div>
        <div className="pb-actions">
          <button type="button" className="pb-button-ghost" onClick={() => setGrid([...grid, grid[0].map(() => '')])}>Add row</button>
          <button type="button" className="pb-button-ghost" disabled={grid.length <= 2} onClick={() => setGrid(grid.slice(0, -1))}>Remove row</button>
          <button type="button" className="pb-button-ghost" onClick={() => setGrid(grid.map((row, r) => [...row, r === 0 ? `Heading ${row.length + 1}` : '']))}>Add column</button>
          <button type="button" className="pb-button-ghost" disabled={grid[0].length <= 1} onClick={() => setGrid(grid.map((row) => row.slice(0, -1)))}>Remove column</button>
        </div>
        <div className="pb-actions">
          <button type="button" className="pb-button-primary" onClick={() => { onChange(insertBlock(value, caret(), tableMarkdown(grid))); setGrid(null); setPreview(true) }}>Insert table</button>
          <button type="button" className="pb-button-ghost" onClick={() => setGrid(null)}>Cancel</button>
        </div>
      </div>}
      {suggestion && <div className="pb-editor-box">
        <p><strong>Suggested wording</strong> <span className="pb-helper">Check that the clinical meaning is unchanged.</span></p>
        {show(suggestion)}
        <div className="pb-actions">
          <button type="button" className="pb-button-primary" onClick={() => { onChange(suggestion); setSuggestion('') }}>Use this wording</button>
          <button type="button" className="pb-button-ghost" onClick={() => setSuggestion('')}>Discard</button>
        </div>
      </div>}
      {preview && <div className="pb-editor-box"><p className="pb-eyebrow">Student preview</p>{show(value)}</div>}
    </div>
  )
}
