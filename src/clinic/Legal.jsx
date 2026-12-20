// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, FileText, Printer, X } from 'lucide-react'
import { legalDocuments, REQUIRED, translations } from './legalText.js'
import { lang } from './i18n/index.js'

const ui = translations[lang]?.ui
// Une traduction rappelle que la version française fait foi.
const Notice = () =>
  ui && (
    <div className="legal-summary" translate="no">
      <p>{ui.notice}</p>
    </div>
  )

export function useClinicInfo() {
  const [info, setInfo] = useState({})
  useEffect(() => {
    fetch('/clinic-api/info')
      .then(r => (r.ok ? r.json() : {}))
      .then(setInfo)
      .catch(() => {})
  }, [])
  return info
}
const Body = ({ doc }) => (
  <article className="legal-doc" lang={ui ? lang : 'fr'} dir={lang === 'ar' ? 'rtl' : 'ltr'} translate="no">
    <h2>{doc.title}</h2>
    {doc.sections.map(([heading, parts]) => (
      <section key={heading}>
        <h3>{heading}</h3>
        {parts.map((p, i) =>
          Array.isArray(p) ? (
            <ul key={i}>
              {p.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{p}</p>
          )
        )}
      </section>
    ))}
    {doc.sign && (
      <div className="legal-sign">
        <span>{ui?.date || 'Date '}: ____ / ____ / ______</span>
        <span>{ui?.sign || 'Signature du propriétaire, précédée de « lu et approuvé » :'}</span>
      </div>
    )}
  </article>
)

// Les PDF sont composés par le serveur avec XeLaTeX.
const pdfUrl = id => '/clinic-api/legal?doc=' + id + '&lang=' + lang
function PrintButtons({ id, label, icon = true }) {
  const [state, setState] = useState('')
  const print = async () => {
    setState('wait')
    try {
      const response = await fetch(pdfUrl(id))
      if (!response.ok || !response.headers.get('content-type')?.includes('pdf')) throw Error()
      document.querySelector('iframe.print-frame')?.remove()
      const frame = document.createElement('iframe')
      frame.className = 'print-frame'
      frame.src = URL.createObjectURL(await response.blob())
      frame.onload = () => {
        setState('')
        frame.contentWindow.focus()
        frame.contentWindow.print()
      }
      document.body.appendChild(frame)
    } catch {
      setState('error')
    }
  }
  return (
    <>
      <button type="button" className="secondary-button" disabled={state === 'wait'} onClick={print}>
        {icon && <Printer size={15} />} {state === 'wait' ? 'Préparation…' : label}
      </button>
      {state === 'error' && (
        <small className="form-error" role="alert">
          Le PDF n’a pas pu être composé.
        </small>
      )}
    </>
  )
}
const PdfLink = ({ id, label }) => (
  <a className="secondary-button" href={pdfUrl(id)} target="_blank" rel="noreferrer">
    <FileText size={15} /> {label}
  </a>
)

export function LegalPage() {
  const documents = legalDocuments(useClinicInfo(), lang)
  const [id, setId] = useState('cgu')
  const doc = documents.find(d => d.id === id)
  return (
    <section className="panel legal">
      <div className="legal-tabs" role="tablist">
        {documents.map(d => (
          <button type="button" key={d.id} role="tab" aria-selected={d.id === id} onClick={() => setId(d.id)}>
            {d.title}
          </button>
        ))}
      </div>
      <div className="legal-tools">
        <PrintButtons key={id} id={id} label="Imprimer ce document" />
        <PrintButtons id="all" label="Tout imprimer" />
        <PdfLink id={id} label="Ouvrir le PDF" />
      </div>
      <Notice />
      <Body doc={doc} />
    </section>
  )
}

// Lecture obligatoire : le bouton « J’ai lu » s’active une fois le bas du texte atteint.
function Reader({ doc, onRead, onClose }) {
  const box = useRef(null),
    [end, setEnd] = useState(false)
  const check = () => {
    const el = box.current
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 12) setEnd(true)
  }
  useEffect(check, [])
  return createPortal(
    <div className="modal-backdrop">
      <div className="modal legal-reader" role="dialog" aria-modal="true" aria-label={doc.title}>
        <div className="modal-header">
          <div className="section-kicker">
            <span /> À LIRE AVANT DE CONTINUER
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fermer">
            <X size={19} />
          </button>
        </div>
        <div className="legal-scroll" ref={box} onScroll={check} tabIndex={0}>
          <Notice />
          <Body doc={doc} />
        </div>
        <div className="modal-actions">
          {!end && <small>Faites défiler jusqu’à la fin.</small>}
          <PrintButtons id={doc.id} label="Imprimer" />
          <button type="button" className="primary-button" disabled={!end} onClick={onRead}>
            <Check size={16} /> J’ai lu
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export function Acceptance({ accepted, onChange }) {
  const documents = legalDocuments(useClinicInfo(), lang).filter(d => REQUIRED.includes(d.id))
  const [read, setRead] = useState([]),
    [open, setOpen] = useState(null)
  const all = REQUIRED.every(id => read.includes(id))
  return (
    <div className="acceptance">
      <p>Ouvrez et lisez chaque document :</p>
      <div>
        {documents.map(d => (
          <button
            type="button"
            key={d.id}
            className={'legal-link' + (read.includes(d.id) ? ' is-read' : '')}
            onClick={() => setOpen(d.id)}
          >
            {read.includes(d.id) && <Check size={14} strokeWidth={3} />}
            {d.title}
          </button>
        ))}
      </div>
      <label className="signup-check">
        <input type="checkbox" required disabled={!all} checked={accepted} onChange={e => onChange(e.target.checked)} />{' '}
        J’ai lu et j’accepte ces conditions, et je consens au traitement de mes données décrit dans la politique de
        confidentialité.
      </label>
      {open && (
        <Reader
          doc={documents.find(d => d.id === open)}
          onClose={() => setOpen(null)}
          onRead={() => {
            setRead(r => [...new Set([...r, open])])
            setOpen(null)
          }}
        />
      )}
    </div>
  )
}
