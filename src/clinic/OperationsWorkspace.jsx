// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import { locale } from './i18n/index.js'
import React, { useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  FileText,
  HeartPulse,
  Mail,
  Plus,
  Printer,
  Scale,
  Settings,
  Stethoscope,
  Wallet
} from 'lucide-react'
import { dateISO, fullName, money } from './model.js'
import {
  canChange,
  clinicInstant,
  invoiceLines,
  slotFor,
  statusFor,
  todayAt,
  totalOf,
  weekStart,
  shiftDay
} from './operations.js'
import { invoiceData, downloadInvoice } from './invoicePdf.js'
import { InvoicePreview } from './InvoicePreview.jsx'
import './operations.css'

const labels = {
  booked: 'Réservé',
  arrived: 'Arrivé',
  in_progress: 'En consultation',
  completed: 'Terminé',
  missed: 'Absent'
}
const messageLabels = {
  appointment_booked: 'Confirmation',
  appointment_moved: 'Déplacement',
  appointment_cancelled: 'Annulation',
  appointment_reminder: 'Rappel rendez-vous',
  vaccine_reminder: 'Rappel vaccinal',
  invoice: 'Facture'
}
const find = (rows, k, v) => rows.find(r => String(r[k]) === String(v))
const pet = (db, r) => find(db.animals, 'num_animal', r.num_animal)
const vet = (db, cin) => find(db.vets, 'cin', cin)
const owner = (db, a) => a && find(db.owners, 'num_client', a.num_client)
const dateLabel = d =>
  d
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(d + 'T12:00:00Z')
      )
    : '—'
const slotLabel = s => (s ? dateLabel(s.date_creneau) + ' · ' + String(s.heure_debut).slice(0, 5) : '—')
const sortVisits = (db, rows) =>
  [...rows].sort((a, b) => {
    const x = slotFor(db, a),
      y = slotFor(db, b)
    return (x?.date_creneau + ' ' + x?.heure_debut).localeCompare(y?.date_creneau + ' ' + y?.heure_debut)
  })
function Pill({ status }) {
  return <span className={'op-pill ' + status}>{labels[status] || status}</span>
}
function Heading({ eyebrow, title, children }) {
  return (
    <div className="op-heading">
      <div>
        <div className="section-kicker">
          <span /> {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  )
}
function Panel({ title, subtitle, children }) {
  return (
    <section className="panel op-panel">
      <div className="op-panel-title">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}
function VisitList({ db, ops, rows, staff, run, onOpen, readOnly }) {
  const [edit, setEdit] = useState(null),
    [chosen, setChosen] = useState('')
  const free = db.slots.filter(
    s =>
      clinicInstant(s.date_creneau, s.heure_debut) > Date.now() &&
      !db.appointments.some(r => String(r.num_creneau) === String(s.num_creneau))
  )
  return (
    <div className="op-list">
      {sortVisits(db, rows).map(r => {
        const s = slotFor(db, r),
          a = pet(db, r),
          status = statusFor(db, ops, r),
          problem = canChange(db, ops, r, Date.now(), staff)
        return (
          <div className="op-item" key={r.num_rdv}>
            <div className="op-item-main">
              <div className="op-icon">
                <CalendarDays size={20} />
              </div>
              <div>
                <strong>
                  {a?.nom2 || 'Animal'} · #{r.num_rdv}
                </strong>
                <small>
                  {slotLabel(s)} · {fullName(vet(db, s?.cin))}
                </small>
                {staff && <small>{fullName(owner(db, a))}</small>}
              </div>
            </div>
            <Pill status={status} />
            <div className="op-actions">
              {staff && (
                <button className="secondary-button" onClick={() => onOpen('appointments', r)}>
                  Détails
                </button>
              )}
              {!readOnly && staff && status === 'booked' && (
                <button
                  className="secondary-button"
                  onClick={() => run({ type: 'status', num_rdv: r.num_rdv, status: 'arrived' })}
                >
                  Arrivé
                </button>
              )}
              {!readOnly && staff && status === 'arrived' && (
                <button
                  className="secondary-button"
                  onClick={() => run({ type: 'status', num_rdv: r.num_rdv, status: 'in_progress' })}
                >
                  Commencer
                </button>
              )}
              {!readOnly && staff && ['booked', 'arrived'].includes(status) && (
                <button
                  className="secondary-button"
                  onClick={() => run({ type: 'status', num_rdv: r.num_rdv, status: 'missed' })}
                >
                  Absent
                </button>
              )}
              {!readOnly && !problem && (
                <>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setEdit(edit === r.num_rdv ? null : r.num_rdv)
                      setChosen('')
                    }}
                  >
                    Déplacer
                  </button>
                  <button className="secondary-button" onClick={() => setEdit('cancel:' + r.num_rdv)}>
                    Annuler
                  </button>
                </>
              )}
            </div>
            {edit === r.num_rdv && (
              <form
                className="op-inline"
                onSubmit={e => {
                  e.preventDefault()
                  if (run({ type: 'move', num_rdv: r.num_rdv, num_creneau: chosen, staff })) setEdit(null)
                }}
              >
                <select required value={chosen} onChange={e => setChosen(e.target.value)}>
                  <option value="">Nouveau créneau</option>
                  {free.map(x => (
                    <option key={x.num_creneau} value={x.num_creneau}>
                      {slotLabel(x)} · {fullName(vet(db, x.cin))}
                    </option>
                  ))}
                </select>
                <button className="primary-button">Confirmer</button>
                <button type="button" className="secondary-button" onClick={() => setEdit(null)}>
                  Retour
                </button>
              </form>
            )}
            {edit === 'cancel:' + r.num_rdv && (
              <div className="op-inline">
                <span>Libérer ce créneau ?</span>
                <button
                  className="primary-button"
                  onClick={() => {
                    if (run({ type: 'cancel', num_rdv: r.num_rdv, staff })) setEdit(null)
                  }}
                >
                  Confirmer l’annulation
                </button>
                <button className="secondary-button" onClick={() => setEdit(null)}>
                  Retour
                </button>
              </div>
            )}
            {!staff && problem && status === 'booked' && <small>{problem}</small>}
          </div>
        )
      })}
      {!rows.length && <p className="op-muted">Aucun rendez-vous pour cette période.</p>}
    </div>
  )
}
function InvoiceCard({ db, invoice, run, readOnly, staff }) {
  const [amount, setAmount] = useState('')
  const [view, setView] = useState(false)
  const visit = find(db.consultations, 'num_consultation', invoice.num_consultation)
  const a = find(db.owners, 'num_client', invoice.num_client)
  return (
    <div className="op-invoice">
      <div className="op-invoice-print">
        <div className="op-panel-title">
          <h3>Facture #{invoice.id}</h3>
          <p>
            {fullName(a)} · {new Date(invoice.createdAt).toLocaleDateString(locale)}
          </p>
        </div>
        {invoice.lines.map((l, i) => (
          <div className="op-line" key={i}>
            <span>{l.label}</span>
            <strong>{money(l.amount)}</strong>
          </div>
        ))}
        <div className="op-line op-total">
          <strong>Total</strong>
          <strong>{money(invoice.total)}</strong>
        </div>
        <div className="op-line">
          <span>Payé</span>
          <strong>{money(invoice.paid)}</strong>
        </div>
        <div className="op-line">
          <span>Reste</span>
          <strong>{money(invoice.total - invoice.paid)}</strong>
        </div>
      </div>
      {view && visit && <InvoicePreview data={invoiceData(db, visit, { invoices: [invoice] })} />}
      {visit && (
        <div className="op-actions">
          <button className="secondary-button" onClick={() => setView(!view)}>
            {view ? 'Masquer la facture' : 'Voir la facture'}
          </button>
          <button
            className="secondary-button"
            onClick={() =>
              downloadInvoice(invoiceData(db, visit, { invoices: [invoice] })).catch(e => alert(e.message))
            }
          >
            <Printer size={16} /> Facture PDF
          </button>
        </div>
      )}
      {staff && !readOnly && invoice.paid < invoice.total && (
        <form
          className="op-inline"
          onSubmit={e => {
            e.preventDefault()
            if (run({ type: 'payment', id: invoice.id, amount })) setAmount('')
          }}
        >
          <input
            type="number"
            min="0.01"
            step="0.01"
            max={invoice.total - invoice.paid}
            required
            placeholder="Paiement en DH"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
          <button className="primary-button">Noter le paiement</button>
        </form>
      )}
    </div>
  )
}
export function ClientOperations({ db, ops, active, run, readOnly }) {
  const pets = db.animals.filter(a => String(a.num_client) === String(active))
  const visits = db.appointments.filter(r => pets.some(a => String(a.num_animal) === String(r.num_animal)))
  const invoices = ops.invoices.filter(i => String(i.num_client) === String(active))
  return (
    <div className="op-workspace">
      {readOnly && (
        <div className="op-notice">
          Le suivi des modifications et les factures finalisées sont disponibles en démonstration locale uniquement.
        </div>
      )}
      <Panel title="Gestion des rendez-vous" subtitle="Déplacement et annulation jusqu’à 24 heures avant la visite.">
        <VisitList db={db} ops={ops} rows={visits} run={run} readOnly={readOnly} />
      </Panel>
      <Panel title="Historique des changements">
        {ops.history
          .filter(h => h.num_animal != null && pets.some(a => String(a.num_animal) === String(h.num_animal)))
          .map(h => (
            <div className="op-line" key={h.id}>
              <span>
                Rendez-vous #{h.num_rdv} · {h.action === 'cancel' ? 'Annulé' : 'Déplacé'}
              </span>
              <small>{new Date(h.at).toLocaleString(locale)}</small>
            </div>
          ))}
        {!ops.history.some(
          h => h.num_animal != null && pets.some(a => String(a.num_animal) === String(h.num_animal))
        ) && <p className="op-muted">Aucun changement enregistré.</p>}
      </Panel>
      <Panel title="Mes factures">
        {invoices.map(i => (
          <InvoiceCard key={i.id} db={db} invoice={i} run={run} readOnly={readOnly} />
        ))}
        {!invoices.length && <p className="op-muted">Aucune facture finalisée dans cet espace.</p>}
      </Panel>
      <Panel title="Mes animaux · rappels">
        {pets.map(a => {
          const due = db.administrations
            .filter(
              x =>
                db.consultations.some(
                  c =>
                    String(c.num_consultation) === String(x.num_consultation) &&
                    String(c.num_animal) === String(a.num_animal)
                ) && x.date_rappel
            )
            .map(x => x.date_rappel)
            .sort()
          return (
            <div className="op-line" key={a.num_animal}>
              <strong>{a.nom2}</strong>
              <span>{due.length ? 'Prochain rappel : ' + dateLabel(due[0]) : 'Aucun rappel enregistré'}</span>
            </div>
          )
        })}
      </Panel>
    </div>
  )
}
function ConsultationForm({ db, ops, run, readOnly }) {
  const [rdv, setRdv] = useState(''),
    [diagnostic, setDiagnostic] = useState(''),
    [price, setPrice] = useState(''),
    [vaccines, setVaccines] = useState({})
  const available = db.appointments.filter(r => !['completed', 'missed'].includes(statusFor(db, ops, r)))
  function toggle(v, checked) {
    setVaccines(old => {
      const next = { ...old }
      if (checked) next[v.code_vaccin] = { code: v.code_vaccin, price: v.prix2, due: shiftDay(todayAt(), 365) }
      else delete next[v.code_vaccin]
      return next
    })
  }
  function update(code, field, value) {
    setVaccines(old => ({ ...old, [code]: { ...old[code], [field]: value } }))
  }
  return (
    <Panel
      title="Clôturer une consultation"
      subtitle="Enregistrer le diagnostic, les vaccins et la facture en une étape."
    >
      <form
        className="op-settings"
        onSubmit={e => {
          e.preventDefault()
          if (run({ type: 'complete_visit', num_rdv: rdv, diagnostic, price, vaccines: Object.values(vaccines) })) {
            setRdv('')
            setDiagnostic('')
            setPrice('')
            setVaccines({})
          }
        }}
      >
        <label className="form-field">
          <span>Rendez-vous</span>
          <select required disabled={readOnly} value={rdv} onChange={e => setRdv(e.target.value)}>
            <option value="">Choisir</option>
            {sortVisits(db, available).map(r => (
              <option key={r.num_rdv} value={r.num_rdv}>
                #{r.num_rdv} · {pet(db, r)?.nom2} · {slotLabel(slotFor(db, r))}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Prix de consultation (DH)</span>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            disabled={readOnly}
            value={price}
            onChange={e => setPrice(e.target.value)}
          />
        </label>
        <label className="form-field wide">
          <span>Diagnostic</span>
          <textarea
            required
            maxLength={2000}
            rows={4}
            disabled={readOnly}
            value={diagnostic}
            onChange={e => setDiagnostic(e.target.value)}
          />
        </label>
        <div className="wide">
          <h3>Vaccinations administrées</h3>
          {db.vaccines.map(v => (
            <div className="op-line" key={v.code_vaccin}>
              <label>
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={!!vaccines[v.code_vaccin]}
                  onChange={e => toggle(v, e.target.checked)}
                />{' '}
                {v.nom4}
              </label>
              {vaccines[v.code_vaccin] && (
                <>
                  <label>
                    Prix DH{' '}
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={vaccines[v.code_vaccin].price}
                      onChange={e => update(v.code_vaccin, 'price', e.target.value)}
                    />
                  </label>
                  <label>
                    Rappel{' '}
                    <input
                      type="date"
                      required
                      value={vaccines[v.code_vaccin].due}
                      onChange={e => update(v.code_vaccin, 'due', e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>
          ))}
        </div>
        {!readOnly && (
          <button className="primary-button">
            <Check size={16} /> Finaliser et facturer
          </button>
        )}
      </form>
    </Panel>
  )
}
export function OperationsWorkspace({ page, db, ops, run, onOpen, onNew, readOnly }) {
  const [week, setWeek] = useState(() => weekStart(todayAt())),
    [selected, setSelected] = useState(''),
    [weight, setWeight] = useState(''),
    [day, setDay] = useState(todayAt()),
    [cin, setCin] = useState(db.vets[0]?.cin || ''),
    [settings, setSettings] = useState(ops.settings)
  const today = todayAt(),
    visitsToday = db.appointments.filter(r => slotFor(db, r)?.date_creneau === today)
  const petSelected = find(db.animals, 'num_animal', selected)
  const revenue = ops.invoices.reduce((n, i) => n + i.paid, 0)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - 5 + i)
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
    return {
      key,
      label: d.toLocaleDateString(locale, { month: 'short' }),
      amount: ops.invoices.filter(v => v.createdAt.slice(0, 7) === key).reduce((n, v) => n + v.paid, 0)
    }
  })
  const maxMonth = Math.max(1, ...months.map(m => m.amount))
  const dueVaccines = db.administrations.filter(
    a => a.date_rappel && a.date_rappel >= today && a.date_rappel <= shiftDay(today, 30)
  )
  const heading = {
    opsConsult: ['Vétérinaire', 'Nouvelle consultation', 'Diagnostic, vaccinations et facture.'],
    opsToday: ['Équipe', 'Aujourd’hui', 'Accueil, arrivées et suivi des consultations.'],
    opsCalendar: ['Réception', 'Calendrier de la semaine', 'Créneaux de 30 minutes et rendez-vous.'],
    opsPatients: ['Vétérinaire', 'Dossier patient', 'Historique clinique et suivi du poids.'],
    opsAdmin: ['Administration', 'Vue du cabinet', 'Indicateurs et activité du cabinet.'],
    opsInvoices: ['Facturation', 'Factures et paiements', 'Factures finalisées et paiements manuels.'],
    opsMessages: ['Communication', 'Planning des messages', 'Préparation des confirmations et rappels.'],
    opsSettings: ['Administration', 'Paramètres du cabinet', 'Horaires et heure des rappels.']
  }[page]
  if (!heading) return null
  return (
    <div className="op-workspace">
      <Heading eyebrow={heading[0]} title={heading[1]}>
        {heading[2]}
      </Heading>
      {readOnly && (
        <div className="op-notice">
          Vue consultable. Les nouvelles actions de suivi sont disponibles en démonstration locale uniquement.
        </div>
      )}
      {page === 'opsConsult' && <ConsultationForm db={db} ops={ops} run={run} readOnly={readOnly} />}
      {page === 'opsToday' && (
        <>
          <div className="op-metrics">
            <div>
              <CalendarDays />
              <strong>{visitsToday.length}</strong>
              <span>Rendez-vous aujourd’hui</span>
            </div>
            <div>
              <Check />
              <strong>{visitsToday.filter(r => statusFor(db, ops, r) === 'arrived').length}</strong>
              <span>Arrivés</span>
            </div>
            <div>
              <Stethoscope />
              <strong>{visitsToday.filter(r => statusFor(db, ops, r) === 'completed').length}</strong>
              <span>Terminés</span>
            </div>
          </div>
          <Panel title="Liste du jour">
            <VisitList db={db} ops={ops} rows={visitsToday} staff run={run} onOpen={onOpen} readOnly={readOnly} />
          </Panel>
          <button className="primary-button" onClick={() => onNew('appointments')}>
            <Plus size={16} /> Nouveau rendez-vous
          </button>
        </>
      )}
      {page === 'opsCalendar' && (
        <>
          <div className="op-toolbar">
            <button className="secondary-button" onClick={() => setWeek(shiftDay(week, -7))}>
              <ArrowLeft size={16} /> Semaine
            </button>
            <strong>
              {dateLabel(week)} – {dateLabel(shiftDay(week, 6))}
            </strong>
            <button className="secondary-button" onClick={() => setWeek(shiftDay(week, 7))}>
              Semaine <ArrowRight size={16} />
            </button>
          </div>
          <div className="op-calendar">
            {Array.from({ length: 7 }, (_, i) => shiftDay(week, i)).map(d => (
              <section key={d}>
                <h3>{dateLabel(d)}</h3>
                {db.slots
                  .filter(s => s.date_creneau === d)
                  .sort((a, b) => String(a.heure_debut).localeCompare(String(b.heure_debut)))
                  .map(s => {
                    const r = db.appointments.find(a => String(a.num_creneau) === String(s.num_creneau))
                    return (
                      <button
                        key={s.num_creneau}
                        className={'op-slot ' + (r ? 'occupied' : '')}
                        onClick={() =>
                          r
                            ? onOpen('appointments', r)
                            : onNew('appointments', { num_creneau: s.num_creneau, vetContext: s.cin })
                        }
                      >
                        <strong>{String(s.heure_debut).slice(0, 5)}</strong>
                        <small>{fullName(vet(db, s.cin))}</small>
                        <span>{r ? pet(db, r)?.nom2 : 'Libre'}</span>
                      </button>
                    )
                  })}
                {!db.slots.some(s => s.date_creneau === d) && <p className="op-muted">Aucun créneau</p>}
              </section>
            ))}
          </div>
          {!readOnly && (
            <Panel
              title="Créer une semaine de créneaux"
              subtitle="Du lundi au vendredi, selon les horaires du cabinet. Les créneaux existants sont conservés."
            >
              <form
                className="op-inline"
                onSubmit={e => {
                  e.preventDefault()
                  run({ type: 'slots', cin, day: week })
                }}
              >
                <select value={cin} onChange={e => setCin(e.target.value)}>
                  {db.vets.map(v => (
                    <option key={v.cin} value={v.cin}>
                      {fullName(v)}
                    </option>
                  ))}
                </select>
                <button className="primary-button">Créer les créneaux</button>
              </form>
            </Panel>
          )}
        </>
      )}
      {page === 'opsPatients' && (
        <Panel title="Choisir un animal">
          <select className="op-select" value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">Sélectionner un animal</option>
            {db.animals.map(a => (
              <option key={a.num_animal} value={a.num_animal}>
                {a.nom2} · {fullName(owner(db, a))}
              </option>
            ))}
          </select>
          {petSelected && (
            <>
              <div className="op-line">
                <strong>Poids actuel</strong>
                <span>{petSelected.poids} kg</span>
              </div>
              <h3>Consultations</h3>
              {db.consultations
                .filter(c => String(c.num_animal) === String(selected))
                .map(c => (
                  <div className="op-line" key={c.num_consultation}>
                    <span>
                      {dateLabel(c.date_consultation)} · {c.diagnostic || 'Consultation'}
                    </span>
                    <button className="secondary-button" onClick={() => onOpen('consultations', c)}>
                      Ouvrir
                    </button>
                  </div>
                ))}
              <h3>Vaccinations</h3>
              {db.administrations
                .filter(a =>
                  db.consultations.some(
                    c =>
                      String(c.num_consultation) === String(a.num_consultation) &&
                      String(c.num_animal) === String(selected)
                  )
                )
                .map(a => (
                  <div className="op-line" key={a.code_vaccin + ':' + a.num_consultation}>
                    <span>{find(db.vaccines, 'code_vaccin', a.code_vaccin)?.nom4}</span>
                    <span>Rappel {dateLabel(a.date_rappel)}</span>
                  </div>
                ))}
              <h3>Historique du poids</h3>
              {ops.weights
                .filter(w => String(w.num_animal) === String(selected))
                .map(w => (
                  <div className="op-line" key={w.id}>
                    <span>{dateLabel(w.day)}</span>
                    <strong>{w.weight} kg</strong>
                  </div>
                ))}
              {!readOnly && (
                <form
                  className="op-inline"
                  onSubmit={e => {
                    e.preventDefault()
                    if (run({ type: 'weight', num_animal: selected, weight, day })) setWeight('')
                  }}
                >
                  <input
                    required
                    type="number"
                    min="0.01"
                    max="99999"
                    step="0.01"
                    placeholder="Poids (kg)"
                    value={weight}
                    onChange={e => setWeight(e.target.value)}
                  />
                  <input required type="date" value={day} onChange={e => setDay(e.target.value)} />
                  <button className="primary-button">
                    <Scale size={16} /> Ajouter
                  </button>
                </form>
              )}
              <button
                className="secondary-button"
                onClick={() => onNew('consultations', { num_animal: Number(selected) })}
              >
                Nouvelle consultation
              </button>
            </>
          )}
        </Panel>
      )}
      {page === 'opsInvoices' && (
        <>
          <Panel title="Finaliser une consultation">
            <div className="op-list">
              {db.consultations
                .filter(c => !ops.invoices.some(i => String(i.num_consultation) === String(c.num_consultation)))
                .map(c => (
                  <div className="op-line" key={c.num_consultation}>
                    <span>
                      #{c.num_consultation} · {pet(db, c)?.nom2} · {money(totalOf(invoiceLines(db, c)))}
                    </span>
                    {!readOnly && (
                      <button
                        className="secondary-button"
                        onClick={() => run({ type: 'invoice', num_consultation: c.num_consultation })}
                      >
                        Créer la facture
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </Panel>
          <Panel title="Factures enregistrées">
            {ops.invoices.map(i => (
              <InvoiceCard key={i.id} db={db} invoice={i} run={run} staff readOnly={readOnly} />
            ))}
            {!ops.invoices.length && <p className="op-muted">Aucune facture finalisée.</p>}
          </Panel>
        </>
      )}
      {page === 'opsAdmin' && (
        <>
          <div className="op-metrics">
            <div>
              <Wallet />
              <strong>{money(revenue)}</strong>
              <span>Paiements enregistrés</span>
            </div>
            <div>
              <FileText />
              <strong>{ops.invoices.length}</strong>
              <span>Factures finalisées</span>
            </div>
            <div>
              <HeartPulse />
              <strong>{db.animals.length}</strong>
              <span>Patients</span>
            </div>
          </div>
          <Panel title="Encaissements sur six mois">
            <div className="op-chart">
              {months.map(m => (
                <div key={m.key}>
                  <small>{money(m.amount)}</small>
                  <i style={{ height: Math.max(3, (100 * m.amount) / maxMonth) + 'px' }} />
                  <strong>{m.label}</strong>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Consultations par vétérinaire">
            {db.vets.map(v => (
              <div className="op-line" key={v.cin}>
                <span>{fullName(v)}</span>
                <strong>{db.consultations.filter(c => c.cin === v.cin).length}</strong>
              </div>
            ))}
          </Panel>
          <Panel title="Rappels vaccinaux dans les 30 jours">
            {dueVaccines.map(a => (
              <div className="op-line" key={a.code_vaccin + ':' + a.num_consultation}>
                <span>
                  {find(db.vaccines, 'code_vaccin', a.code_vaccin)?.nom4} ·{' '}
                  {pet(db, find(db.consultations, 'num_consultation', a.num_consultation) || {})?.nom2 || 'Animal'}
                </span>
                <small>{dateLabel(a.date_rappel)}</small>
              </div>
            ))}
            {!dueVaccines.length && <p className="op-muted">Aucun rappel prévu.</p>}
          </Panel>
          <Panel title="Activité récente">
            {ops.journal.slice(0, 30).map(j => (
              <div className="op-line" key={j.id}>
                <Activity size={16} />
                <span>{j.detail}</span>
                <small>{new Date(j.at).toLocaleString(locale)}</small>
              </div>
            ))}
            {!ops.journal.length && <p className="op-muted">Aucune activité de suivi enregistrée.</p>}
          </Panel>
        </>
      )}
      {page === 'opsMessages' && (
        <Panel
          title="Messages prévus"
          subtitle="Le planning prépare les messages. Aucun envoi automatique n’est effectué ici."
        >
          {!readOnly && (
            <button className="primary-button" onClick={() => run({ type: 'plan_reminders' })}>
              <Mail size={16} /> Calculer les rappels
            </button>
          )}
          {ops.messages.map(m => (
            <div className="op-line" key={m.id}>
              <strong>{messageLabels[m.kind] || m.kind}</strong>
              <span>{new Date(m.dueAt).toLocaleString(locale)}</span>
              <span className="op-pill booked">En attente</span>
            </div>
          ))}
          {!ops.messages.length && <p className="op-muted">Aucun message préparé.</p>}
        </Panel>
      )}
      {page === 'opsSettings' && (
        <Panel title="Horaires et rappels">
          <form
            className="op-settings"
            onSubmit={e => {
              e.preventDefault()
              run({ type: 'settings', ...settings })
            }}
          >
            {[
              ['clinicName', 'Nom du cabinet', 'text'],
              ['opens', 'Ouverture', 'time'],
              ['closes', 'Fermeture', 'time'],
              ['reminderTime', 'Heure de rappel', 'time']
            ].map(([k, label, type]) => (
              <label className="form-field" key={k}>
                <span>{label}</span>
                <input
                  type={type}
                  required
                  value={settings[k]}
                  disabled={readOnly}
                  onChange={e => setSettings({ ...settings, [k]: e.target.value })}
                />
              </label>
            ))}
            {!readOnly && (
              <button className="primary-button">
                <Settings size={16} /> Enregistrer
              </button>
            )}
          </form>
        </Panel>
      )}
    </div>
  )
}
