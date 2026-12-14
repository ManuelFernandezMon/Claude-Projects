import { AccountCard } from '../components/AccountCard'
import { useAuth } from '../hooks/useAuth'
import { useRef, useState } from 'react'
import { backupFilename, buildBackup, importBackup } from '../storage/backup'
import type { ImportMode } from '../types'
import { useData } from '../hooks/useData'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { isNativeApp } from '../lib/apiBase'
import { saveTextFile } from '../lib/download'
import { INSTALLED_VERSION as APP_VERSION, apkUrl } from '../lib/update'
import { useUpdateCheck } from '../hooks/useUpdateCheck'
import { isIos, isStandalone } from '../lib/platform'
import { errorMessage } from '../lib/format'

type Status = { kind: 'ok' | 'error'; text: string } | null

export function BackupPage() {
  const auth = useAuth()
  useDocumentTitle('Backup')
  const { recipes, refresh } = useData()
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<ImportMode>('merge')
  const [pending, setPending] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const native = isNativeApp()
  const update = useUpdateCheck()
  const onIphone = !native && isIos()
  const installed = native || isStandalone()

  async function doExport() {
    setBusy(true)
    setStatus(null)
    try {
      const blob = await buildBackup()
      const result = await saveTextFile(blob, backupFilename())
      setStatus(
        result === 'cancelled'
          ? { kind: 'ok', text: 'Export cancelled. Nothing was saved.' }
          : { kind: 'ok', text: `Exported ${recipes.length} recipe(s) (${(blob.size / 1024 / 1024).toFixed(2)} MB).` },
      )
    } catch (e) {
      setStatus({ kind: 'error', text: `Export failed: ${errorMessage(e)}` })
    } finally {
      setBusy(false)
    }
  }

  async function doImport(file: File) {
    setBusy(true)
    setStatus(null)
    try {
      const s = await importBackup(file, mode)
      await refresh()
      setStatus({
        kind: 'ok',
        text: `Imported (${mode}): ${s.recipes} recipe(s), ${s.categories} categories, ${s.images} photo(s).`,
      })
    } catch (e) {
      setStatus({ kind: 'error', text: `Import failed: ${errorMessage(e)}` })
    } finally {
      setBusy(false)
    }
  }

  function onPick(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = ''
    if (!file) return
    if (mode === 'replace') setPending(file)
    else void doImport(file)
  }

  return (
    <div className="stack">
      <h1 className="h1">Account &amp; backup</h1>

      <AccountCard />

      {auth.status !== 'signedIn' && (
        <p className="notice notice--warn" role="note">
          Your recipes are stored only {native ? 'in this app' : 'in this browser'}. Export a backup now and then.
        </p>
      )}

      <section className="panel stack stack--tight" aria-labelledby="export-h">
        <h2 id="export-h" className="h2">
          Export
        </h2>
        <div>
          <button type="button" className="btn btn--primary" onClick={() => void doExport()} disabled={busy}>
            Export all data
          </button>
        </div>
      </section>

      <section className="panel stack stack--tight" aria-labelledby="import-h">
        <h2 id="import-h" className="h2">
          Import
        </h2>
        <fieldset className="fieldset fieldset--bare">
          <legend>When recipes already exist</legend>
          <label className="radio">
            <input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
            <span>
              <strong>Merge</strong> with what is here
            </span>
          </label>
          <label className="radio">
            <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
            <span>
              <strong>Replace</strong> everything here
            </span>
          </label>
        </fieldset>
        <div>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>
            Choose backup file…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="import-file-input"
            onChange={(e) => onPick(e.target.files?.[0])}
          />
        </div>
      </section>

      {onIphone && !installed && (
        <section className="panel stack stack--tight" aria-labelledby="ios-h">
          <h2 id="ios-h" className="h2">
            Install on iPhone
          </h2>
          <ol className="steps">
            <li>
              <span>
                Open this page in <strong>Safari</strong>.
              </span>
            </li>
            <li>
              <span>Tap Share (the square with an arrow).</span>
            </li>
            <li>
              <span>
                Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
              </span>
            </li>
          </ol>
        </section>
      )}

      {!installed && !onIphone && (
        <section className="panel stack stack--tight" aria-labelledby="app-h">
          <h2 id="app-h" className="h2">
            Android app
          </h2>
          <div>
            <a className="btn" href="/downloads/recipe-box.apk" download>
              Download Android app (.apk)
            </a>
            <p className="muted small">Latest version: {APP_VERSION}</p>
          </div>
        </section>
      )}

      {status && (
        <p className={status.kind === 'ok' ? 'notice notice--ok' : 'error'} role={status.kind === 'ok' ? 'status' : 'alert'}>
          {status.text}
        </p>
      )}

      <div className="stack stack--tight">
        <p className="muted small" data-testid="app-version">
          recipe-box {native ? 'Android app' : installed ? 'Home Screen app' : 'web'} · version {APP_VERSION}
        </p>
        {native && (
          <div className="row" data-testid="update-status">
            {update.status === 'available' && (
              <>
                <p className="small">
                  <strong>Version {update.latest} is available.</strong>
                </p>
                <a className="btn btn--primary btn--small" href={apkUrl()} target="_blank" rel="noopener noreferrer">
                  Download update
                </a>
              </>
            )}
            {update.status === 'current' && <p className="muted small">You have the latest version.</p>}
            {update.status === 'unknown' && <p className="muted small">Could not check for updates (no connection?).</p>}
            {update.status === 'checking' && <p className="muted small">Checking for updates…</p>}
            <button type="button" className="btn btn--ghost btn--small" onClick={update.recheck} disabled={update.status === 'checking'}>
              Check for updates
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Replace all data?"
        confirmLabel="Replace everything"
        danger
        onConfirm={() => {
          const f = pending
          setPending(null)
          if (f) void doImport(f)
        }}
        onCancel={() => setPending(null)}
      >
        <p>
          All current recipes, categories and photos in this browser will be erased and replaced with the contents of “
          {pending?.name}”. Export first if you are unsure.
        </p>
      </ConfirmDialog>
    </div>
  )
}
