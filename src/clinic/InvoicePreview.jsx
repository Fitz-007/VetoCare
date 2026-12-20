// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { previewInvoice } from './invoicePdf.js'

const Status = ({ ok, children }) => (
  <div className={'invoice-status ' + (ok ? 'is-done' : 'is-failed')} role="status">
    <span>{ok ? <Check size={18} strokeWidth={3} /> : <X size={18} strokeWidth={3} />}</span>
    <strong>{children}</strong>
  </div>
)

// La facture affichée est le document XeLaTeX lui-même, converti en image.
export function InvoicePreview({ data, fallback = null }) {
  const body = JSON.stringify(data)
  const [shown, setShown] = useState({})
  useEffect(() => {
    let live = true
    previewInvoice(body).then(
      url => live && setShown({ body, url }),
      e => live && setShown({ body, error: e.message })
    )
    return () => {
      live = false
    }
  }, [body])
  if (shown.body !== body) return <p className="invoice-wait">Préparation de la facture…</p>
  if (shown.error)
    return (
      <>
        <Status>Facture non générée</Status>
        <p className="invoice-reason">{shown.error}</p>
        {fallback}
      </>
    )
  return (
    <>
      <Status ok>Facture générée</Status>
      <img
        className="invoice-preview"
        src={shown.url}
        alt={'Facture ' + data.number}
        onError={() => setShown({ body, error: 'L’image reçue est illisible. Rechargez la page.' })}
      />
    </>
  )
}
