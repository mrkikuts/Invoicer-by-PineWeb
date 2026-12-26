import { useEffect, useRef, useState } from 'react'
import {
  AiError, applyExtraction, chatPrompt, CLAUDE_MODEL, extract, loadAiSettings, parseExtraction, saveAiSettings,
  type AiSettings, type Extraction,
} from '../lib/ai'
import type { Invoice, Party, Supplier } from '../lib/invoice'
import { Area, Field } from './fields'

interface Props {
  invoice: Invoice
  supplier: Supplier
  recipients: Party[]
  onFill: (invoice: Invoice, checks: string[]) => void
}

export function AiPanel({ invoice, supplier, recipients, onFill }: Props) {
  const [conversation, setConversation] = useState('')
  const [reply, setReply] = useState('')
  const [settings, setSettings] = useState(loadAiSettings)
  const [route, setRoute] = useState<'chat' | 'key'>(settings.apiKey || settings.provider === 'compatible' ? 'key' : 'chat')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [running, setRunning] = useState<AbortController | null>(null)
  // The answer is applied to the draft as it is when the answer arrives, not when it was asked for.
  const current = useRef({ invoice, supplier, recipients })
  current.current = { invoice, supplier, recipients }

  useEffect(() => () => running?.abort(), [running])

  const update = (patch: Partial<AiSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveAiSettings(next)
  }

  const fill = (extraction: Extraction) => {
    const c = current.current
    const { invoice: filled, checks } = applyExtraction(extraction, c.invoice, c.supplier, c.recipients)
    onFill(filled, checks)
  }

  const copy = async () => {
    setError('')
    try {
      await navigator.clipboard.writeText(chatPrompt(conversation, supplier))
      setCopied(true)
    } catch {
      setError('Pārlūks neļāva kopēt. Atļauj piekļuvi starpliktuvei un mēģini vēlreiz.')
    }
  }

  const useReply = () => {
    setError('')
    try {
      fill(parseExtraction(reply))
      setReply('')
    } catch {
      setError('Šajā atbildē nav rēķina datu. Nokopē visu MI atbildi, ieskaitot figūriekavas { }.')
    }
  }

  const run = async () => {
    const controller = new AbortController()
    setError('')
    setRunning(controller)
    try {
      fill(await extract(conversation, supplier, settings, controller.signal))
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof AiError ? e.message : 'Kaut kas neizdevās. Pamēģini vēlreiz.')
    } finally {
      setRunning(null)
    }
  }

  const ready = settings.provider === 'claude' ? settings.apiKey : settings.model && settings.baseUrl

  return (
    <section className="card ai">
      <h2>Aizpildīt no sarakstes</h2>
      <Area
        label="Ielīmē saraksti, e-pastu vai piezīmes"
        rows={6}
        placeholder={'Sveiki! Vienojāmies par mājaslapas izmaiņām, 185 €, apmaksa nedēļas laikā…'}
        value={conversation}
        onValue={(v) => { setConversation(v); setCopied(false) }}
      />

      <div className="tabs" role="group" aria-label="Kā izmantot MI">
        <button type="button" aria-pressed={route === 'chat'} onClick={() => { setRoute('chat'); setError('') }}>Ar savu MI čatu</button>
        <button type="button" aria-pressed={route === 'key'} onClick={() => { setRoute('key'); setError('') }}>Ar API atslēgu</button>
      </div>

      {route === 'chat' ? (
        <>
          <p className="muted">Der ChatGPT, Claude, Gemini vai cits čats. Atslēga nav vajadzīga.</p>
          <ol className="steps">
            <li>
              <button type="button" className="primary" disabled={!conversation.trim()} onClick={copy}>
                {copied ? 'Nokopēts' : 'Kopēt uzdevumu'}
              </button>
              <span>un ielīmē to savā MI čatā.</span>
            </li>
            <li>
              <Area label="Ielīmē šeit MI atbildi" rows={3} value={reply} onValue={setReply} />
              <button type="button" className="primary" disabled={!reply.trim()} onClick={useReply}>Aizpildīt rēķinu</button>
            </li>
          </ol>
        </>
      ) : (
        <>
          <details open={!ready || undefined}>
            <summary>MI iestatījumi</summary>
            <div className="grid">
              <label className="field wide">
                <span>Pakalpojums</span>
                <select
                  value={settings.provider}
                  onChange={(e) => {
                    const provider = e.target.value as AiSettings['provider']
                    // A key is only ever sent to the service it was entered for.
                    update({ provider, apiKey: '', model: provider === 'claude' ? CLAUDE_MODEL : '' })
                  }}
                >
                  <option value="claude">Claude (Anthropic)</option>
                  <option value="compatible">Cits, ar OpenAI saderīgs API</option>
                </select>
              </label>
              {settings.provider === 'compatible' && (
                <Field className="wide" label="API adrese" type="url" value={settings.baseUrl} onValue={(baseUrl) => update({ baseUrl })} />
              )}
              <Field label="API atslēga" type="password" value={settings.apiKey} onValue={(v) => update({ apiKey: v.trim() })} />
              <Field label="Modelis" value={settings.model} onValue={(v) => update({ model: v.trim() })} />
              <label className="check wide">
                <input type="checkbox" checked={settings.remember} onChange={(e) => update({ remember: e.target.checked })} />
                <span>Atcerēties atslēgu šajā ierīcē. Neatzīmē, ja datoru lieto arī citi.</span>
              </label>
            </div>
          </details>
          <div className="actions">
            <button type="button" className="primary" disabled={!conversation.trim() || !ready || !!running} onClick={run}>
              {running ? 'Lasa saraksti…' : 'Aizpildīt rēķinu'}
            </button>
            {running && <button type="button" onClick={() => running.abort()}>Pārtraukt</button>}
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">Ielīmētais teksts nonāk pie tevis izvēlētā MI pakalpojuma. Izdzēs no tā visu, ko nevēlies ar to dalīties.</p>
    </section>
  )
}
