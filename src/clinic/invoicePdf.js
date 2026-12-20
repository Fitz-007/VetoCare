// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import { find, fullName } from './model.js'
import { invoiceLines } from './operations.js'

export function invoiceData(db, consultation, ops) {
  const pet = find(db.animals, 'num_animal', consultation.num_animal)
  const client = pet && find(db.owners, 'num_client', pet.num_client)
  const vet = find(db.vets, 'cin', consultation.cin)
  const saved = ops?.invoices?.find(i => String(i.num_consultation) === String(consultation.num_consultation))
  return {
    number: 'FAC-' + String(consultation.num_consultation).padStart(4, '0'),
    date: consultation.date_consultation,
    client: { name: client ? fullName(client) : '', city: client?.adresse || '' },
    patient: {
      name: pet?.nom2 || '',
      species: find(db.species, 'code_espece', pet?.code_espece)?.libelle || '',
      vet: vet ? 'Dr ' + fullName(vet) : '',
      date: consultation.date_consultation
    },
    diagnosis: consultation.diagnostic,
    lines: (saved?.lines || invoiceLines(db, consultation)).map((l, i) => ({
      label: i === 0 ? 'Consultation vétérinaire' : /^vaccin/i.test(l.label) ? l.label : 'Vaccin : ' + l.label,
      amount: l.amount
    })),
    paid: saved?.paid || 0
  }
}

async function request(body, format) {
  const response = await fetch('/clinic-api/invoice?format=' + format, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body
  })
  if (!response.ok || !response.headers.get('content-type')?.includes(format))
    throw Error(
      (await response.json().catch(() => ({}))).error || 'Facture indisponible : lancez l’application avec npm run dev.'
    )
  return response.blob()
}

const previews = new Map()
export function previewInvoice(body) {
  if (!previews.has(body))
    previews.set(
      body,
      request(body, 'png').then(
        blob => URL.createObjectURL(blob),
        e => {
          previews.delete(body)
          throw e
        }
      )
    )
  return previews.get(body)
}

export async function downloadInvoice(data) {
  const url = URL.createObjectURL(await request(JSON.stringify(data), 'pdf'))
  const link = Object.assign(document.createElement('a'), { href: url, download: data.number + '.pdf' })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
