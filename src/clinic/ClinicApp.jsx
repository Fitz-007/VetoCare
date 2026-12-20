// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownToLine,
  Trash2,
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  HeartPulse,
  LayoutDashboard,
  Menu,
  PawPrint,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Stethoscope,
  Syringe,
  UsersRound,
  UserRound,
  X,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  BadgeCheck,
  Pencil,
  Cat,
  Dog
} from 'lucide-react'
import { ThemeButton, useTheme } from './Theme.jsx'
import { OperationsWorkspace, ClientOperations } from './OperationsWorkspace.jsx'
import { applyCommand, emptyOperations, normalizeOperations } from './operations.js'
import { invoiceData, downloadInvoice } from './invoicePdf.js'
import { InvoicePreview } from './InvoicePreview.jsx'
import { ProfileForm, ClientHome, Places, Registrations, api } from './Signup.jsx'
import { formatPhone, toE164 } from './countries.js'
import { LegalPage, Acceptance } from './Legal.jsx'
import { ContactPage } from './Contact.jsx'
import { Team } from './Team.jsx'
import { jobs, canSee, canWrite, can } from './roles.js'
import { LEGAL_VERSION } from './legalText.js'
import { t, lang, locale } from './i18n/index.js'
import { LanguageSelect } from './i18n/LanguageSelect.jsx'
import { Scale, Phone, IdCard } from 'lucide-react'
import { UserPlus, MapPin, Tag } from 'lucide-react'
import { Services, useServices } from './Services.jsx'
import { categories } from './services.js'
import {
  tables,
  dateISO,
  offsetDate,
  keyOf,
  nextId,
  money,
  fullName,
  find,
  invoice,
  validate,
  seed,
  ownerView,
  withSpecies,
  removal
} from './model.js'

const navGroups = [
  {
    label: 'ESPACE CLINIQUE',
    items: [
      ['dashboard', 'Tableau de bord', LayoutDashboard],
      ['appointments', 'Rendez-vous', CalendarDays],
      ['consultations', 'Consultations', Stethoscope],
      ['invoices', 'Facturation', ReceiptText],
      ['registrations', 'Inscriptions', UserPlus]
    ]
  },
  {
    label: 'RÉPERTOIRE',
    items: [
      ['animals', 'Animaux', PawPrint],
      ['owners', 'Propriétaires', UsersRound],
      ['vets', 'Vétérinaires', UserRound],
      ['slots', 'Créneaux', CalendarClock],
      ['vaccines', 'Vaccins', Syringe],
      ['species', 'Espèces', HeartPulse],
      ['places', 'Nos adresses', MapPin],
      ['services', 'Tarifs', Tag]
    ]
  },
  {
    label: 'SUIVI DU CABINET',
    items: [
      ['opsToday', 'Accueil du jour', CalendarCheck],
      ['opsCalendar', 'Calendrier', CalendarDays],
      ['opsPatients', 'Dossiers patients', Stethoscope],
      ['opsConsult', 'Nouvelle consultation', ClipboardList],
      ['opsInvoices', 'Factures', ReceiptText],
      ['opsAdmin', 'Vue du cabinet', LayoutDashboard],
      ['opsMessages', 'Planning des messages', Bell],
      ['opsSettings', 'Paramètres', CalendarClock]
    ]
  },
  { label: 'PORTAIL', items: [['portal', 'Espace propriétaire', UserRound]] },
  {
    label: 'CABINET',
    items: [
      ['team', 'Équipe et rôles', IdCard],
      ['contact', 'Contact', Phone],
      ['legal', 'Documents juridiques', Scale]
    ]
  }
]
const titles = Object.fromEntries(navGroups.flatMap(g => g.items.map(([id, label]) => [id, label])))
const icons = Object.fromEntries(navGroups.flatMap(g => g.items.map(([id, , Icon]) => [id, Icon])))
const numberFields = new Set([
  'num_client',
  'num_animal',
  'num_creneau',
  'num_rdv',
  'num_consultation',
  'poids',
  'prix',
  'prix2',
  'prix_applique'
])
const storageKey = 'vetocare-clinic-demo-v1'
const operationsKey = 'vetocare-clinic-operations-v1'
function readOperations() {
  try {
    return normalizeOperations(JSON.parse(localStorage.getItem(operationsKey)))
  } catch {
    return emptyOperations()
  }
}
const formatDate = (v, options = { day: 'numeric', month: 'short', year: 'numeric' }, where = locale) => {
  if (!v) return '—'
  const d = new Date(String(v).slice(0, 10) + 'T12:00:00')
  return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat(where, options).format(d)
}
const longDate = v => formatDate(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const cap = s => (s ? s[0].toLocaleUpperCase('fr') + s.slice(1) : '')
const time = s => String(s || '').slice(0, 5) || '—'
const by = (db, kind, field, id) => find(db[kind] || [], field, id)
const animal = (db, id) => by(db, 'animals', 'num_animal', id)
const owner = (db, id) => by(db, 'owners', 'num_client', id)
const vet = (db, id) => by(db, 'vets', 'cin', id)
const slot = (db, id) => by(db, 'slots', 'num_creneau', id)
const appointment = (db, id) => by(db, 'appointments', 'num_rdv', id)
const species = (db, id) => by(db, 'species', 'code_espece', id)
const vaccine = (db, id) => by(db, 'vaccines', 'code_vaccin', id)
const consultation = (db, id) => by(db, 'consultations', 'num_consultation', id)
const appointmentSlot = (db, r) => slot(db, r.num_creneau)
const completed = (db, r) => db.consultations.some(c => String(c.num_rdv) === String(r.num_rdv))
const petType = (db, a) => (a ? species(db, a.code_espece)?.libelle || 'Animal' : 'Animal')
const vetName = (db, cin) => {
  const v = vet(db, cin)
  return v ? 'Dr ' + fullName(v) : '—'
}
function readDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved && Object.keys(tables).every(k => Array.isArray(saved[k]))) return withSpecies(saved)
  } catch {}
  return seed()
}
function PetIcon({ type, size = 21 }) {
  const Icon = type?.toLowerCase().includes('chat') ? Cat : type?.toLowerCase().includes('chien') ? Dog : PawPrint
  return <Icon size={size} strokeWidth={1.7} />
}
function BrandMark() {
  return (
    <svg viewBox="0 0 42 42" aria-hidden="true">
      <rect width="42" height="42" rx="13" fill="currentColor" />
      <path d="M17.5 10.5h7v7h7v7h-7v7h-7v-7h-7v-7h7z" fill="#e8f1d4" />
      <circle cx="30" cy="11" r="2" fill="#d5eab0" />
    </svg>
  )
}
const readPref = k => {
  try {
    return localStorage.getItem(k) === '1'
  } catch {
    return false
  }
}
function usePref(k) {
  const [on, setOn] = useState(() => readPref(k))
  return [
    on,
    () =>
      setOn(v => {
        try {
          localStorage.setItem(k, v ? '0' : '1')
        } catch {}
        return !v
      })
  ]
}
function Sidebar({ page, go, mode, open, setOpen, onSettings, groups, db, user, onNew, badges = {}, canBook = true }) {
  const [mini, toggleMini] = usePref('vetocare-nav-mini')
  const { theme, toggle: toggleDark } = useTheme()
  const dark = theme === 'dark'
  const [query, setQuery] = useState('')
  const plain = v =>
    v
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const shownGroups = groups
    .map(g => ({ ...g, items: g.items.filter(([, label]) => mini || plain(t(label)).includes(plain(query))) }))
    .filter(g => g.items.length)
  const today = db.appointments.filter(
    r => String(appointmentSlot(db, r)?.date_creneau).slice(0, 10) === dateISO()
  ).length
  const name = user?.name || 'Cabinet de Safi'
  const sub = user?.email || (mode === 'mysql' ? 'Base de données' : 'Démonstration')
  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w[0])
        .join('')
        .toUpperCase()
    : 'VC'
  const stats = [
    ['Animaux', db.animals.length],
    ['Aujourd’hui', today],
    ...(user?.role === 'owner' ? [] : [['Clients', db.owners.length]])
  ]
  return (
    <>
      {open && <button className="mobile-shade" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}
      <aside className={'sidebar ' + (open ? 'is-open ' : '') + (mini ? 'is-mini ' : '') + (dark ? 'is-dark' : '')}>
        <div className="window-bar">
          <span className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="window-tools">
            <button
              onClick={toggleDark}
              aria-label={dark ? 'Thème clair' : 'Thème sombre'}
              title={dark ? 'Thème clair' : 'Thème sombre'}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              className="mini-toggle"
              onClick={toggleMini}
              aria-label={mini ? 'Agrandir le menu' : 'Réduire le menu'}
              title={mini ? 'Agrandir le menu' : 'Réduire le menu'}
            >
              {mini ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </span>
        </div>
        <button className="brand" onClick={() => go('dashboard')} aria-label="VétoCare, accueil">
          <span className="brand-mark">
            <BrandMark />
          </span>
          <strong>
            VétoCare<span className="brand-dot">.</span>
          </strong>
        </button>
        <label className="nav-search" onClick={() => mini && toggleMini()} title="Rechercher dans le menu">
          <Search size={17} strokeWidth={1.7} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher"
            aria-label="Rechercher dans le menu"
          />
        </label>
        <div className="sidebar-scroll">
          {shownGroups.map(g => (
            <div className="nav-group" key={g.label}>
              <div className="nav-label">{g.label}</div>
              <nav aria-label={g.label}>
                {g.items.map(([id, label, Icon]) => (
                  <button
                    key={id}
                    className={'nav-item ' + (page === id ? 'active' : '')}
                    onClick={() => go(id)}
                    aria-current={page === id ? 'page' : undefined}
                    title={mini ? label : undefined}
                  >
                    <Icon size={20} strokeWidth={1.6} />
                    <span>{label}</span>
                    {badges[id] > 0 && <em className="nav-badge">{badges[id]}</em>}
                  </button>
                ))}
              </nav>
            </div>
          ))}
        </div>
        {canBook && (
          <button
            className="nav-cta"
            onClick={() => {
              setOpen(false)
              onNew('appointments')
            }}
            title="Nouveau rendez-vous"
          >
            <Plus size={18} />
            <span>Nouveau rendez-vous</span>
          </button>
        )}
        <button className="clinic-profile" onClick={onSettings} title={mini ? name : undefined}>
          <span className="profile-head">
            <span className="profile-avatar">{initials}</span>
            <span className="profile-text">
              <strong>{name}</strong>
              <small>{sub}</small>
            </span>
          </span>
          {user?.role !== 'owner' && (
            <span className="profile-stats">
              {stats.map(([label, value]) => (
                <span key={label}>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </span>
              ))}
            </span>
          )}
        </button>
      </aside>
    </>
  )
}
function Badge({ children, tone = 'green' }) {
  return (
    <span className={'badge ' + tone}>
      <i />
      {children}
    </span>
  )
}
function Stat({ icon: Icon, tone, label, value, foot }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className={'stat-icon ' + tone}>
          <Icon size={21} strokeWidth={1.8} />
        </span>
        <span className="stat-mini">
          <Activity size={15} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-foot">{foot}</div>
    </div>
  )
}
function Empty({ text }) {
  return (
    <div className="empty">
      <ClipboardList size={25} />
      <span>{text}</span>
    </div>
  )
}
function AppointmentRows({ db, rows, onOpen }) {
  return (
    <div className="table-scroll">
      <table className="clinic-table appointment-table">
        <thead>
          <tr>
            <th>Heure</th>
            <th>Patient</th>
            <th>Vétérinaire</th>
            <th>Statut</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const a = animal(db, r.num_animal),
              s = appointmentSlot(db, r),
              type = petType(db, a)
            return (
              <tr
                key={r.num_rdv}
                onClick={() => onOpen('appointments', r)}
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter') onOpen('appointments', r)
                }}
              >
                <td>
                  <span className="time-text">{time(s?.heure_debut)}</span>
                  <small className="cell-sub">30 min</small>
                </td>
                <td>
                  <div className="patient-cell">
                    <span className={'pet-avatar pet-' + (i % 4)}>
                      <PetIcon type={type} />
                    </span>
                    <span>
                      <strong>{a?.nom2 || '—'}</strong>
                      <small className="cell-sub">
                        {type} · {fullName(owner(db, a?.num_client))}
                      </small>
                    </span>
                  </div>
                </td>
                <td className="vet-cell">{vetName(db, s?.cin)}</td>
                <td>
                  <Badge tone={completed(db, r) ? 'green' : 'blue'}>{completed(db, r) ? 'Terminé' : 'Planifié'}</Badge>
                </td>
                <td>
                  <ChevronRight size={16} className="row-chevron" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {rows.length === 0 && <Empty text="Aucun rendez-vous pour cette date." />}
    </div>
  )
}
function reminderItems(db) {
  const items = []
  db.appointments.forEach(r => {
    const s = appointmentSlot(db, r),
      a = animal(db, r.num_animal)
    if (s && s.date_creneau >= dateISO() && !completed(db, r)) {
      const d = new Date(s.date_creneau + 'T12:00:00')
      d.setDate(d.getDate() - 1)
      items.push({
        id: 'rdv' + r.num_rdv,
        kind: 'appointments',
        row: r,
        title: 'Rappel de rendez-vous',
        pet: a?.nom2,
        date: dateISO(d),
        tone: 'blue',
        Icon: CalendarClock
      })
    }
  })
  db.administrations.forEach(a => {
    if (!a.date_rappel) return
    const c = consultation(db, a.num_consultation),
      p = animal(db, c?.num_animal),
      d = new Date(String(a.date_rappel).slice(0, 10) + 'T12:00:00')
    d.setDate(d.getDate() - 7)
    items.push({
      id: 'vac' + keyOf('administrations', a),
      kind: 'administrations',
      row: a,
      title: 'Rappel vaccinal',
      pet: p?.nom2,
      date: dateISO(d),
      tone: 'peach',
      Icon: Syringe
    })
  })
  return items.sort((a, b) => a.date.localeCompare(b.date))
}
function Dashboard({ db, go, onNew, onOpen }) {
  const today = dateISO()
  const todays = db.appointments
    .filter(r => appointmentSlot(db, r)?.date_creneau === today)
    .sort((a, b) =>
      String(appointmentSlot(db, a)?.heure_debut).localeCompare(String(appointmentSlot(db, b)?.heure_debut))
    )
  const reminders = reminderItems(db)
    .filter(r => r.date >= today)
    .slice(0, 3)
  const consultToday = db.consultations.filter(c => c.date_consultation === today)
  const revenue = consultToday.reduce((s, c) => s + invoice(db, c), 0)
  return (
    <>
      <section className="hero">
        <div className="hero-pattern" />
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="eyebrow-line" /> ESPACE VÉTÉRINAIRE
          </div>
          <h1>Le soin commence ici.</h1>
          <p>Retrouvez votre planning, vos patients et les prochains soins du cabinet.</p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={() => onNew('appointments')}>
              <Plus size={18} /> Nouveau rendez-vous
            </button>
            <button className="hero-link" onClick={() => go('appointments')}>
              Voir le planning <ArrowRight size={17} />
            </button>
          </div>
        </div>
        <img className="hero-art" src="/clinic-pets.svg" alt="Illustration d’un chien et d’un chat" />
      </section>
      <div className="stats-grid">
        <Stat
          icon={CalendarCheck}
          tone="mint"
          value={todays.length}
          label="Rendez-vous du jour"
          foot="Planning d’aujourd’hui"
        />
        <Stat
          icon={PawPrint}
          tone="lilac"
          value={db.animals.length}
          label="Patients enregistrés"
          foot="Dossiers animaux"
        />
        <Stat
          icon={Stethoscope}
          tone="peach"
          value={consultToday.length}
          label="Consultations du jour"
          foot="Actes enregistrés"
        />
        <Stat
          icon={CircleDollarSign}
          tone="sand"
          value={money(revenue)}
          label="Facturation du jour"
          foot="Consultations et vaccins"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel schedule-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">
                <span /> PLANNING
              </div>
              <h2>Rendez-vous du jour</h2>
              <p>{cap(longDate(today))}</p>
            </div>
            <button className="text-button" onClick={() => go('appointments')}>
              Tout voir <ArrowRight size={15} />
            </button>
          </div>
          <AppointmentRows db={db} rows={todays.slice(0, 5)} onOpen={onOpen} />
          <div className="panel-bottom">
            <button onClick={() => onNew('appointments')}>
              <Plus size={16} /> Ajouter un rendez-vous
            </button>
          </div>
        </section>
        <section className="panel reminder-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">
                <span /> SUIVI
              </div>
              <h2>Rappels à venir</h2>
              <p>Notifications à préparer</p>
            </div>
          </div>
          <div className="reminder-list">
            {reminders.map(r => (
              <button className="reminder-item" key={r.id} onClick={() => onOpen(r.kind, r.row)}>
                <span className={'reminder-icon ' + r.tone}>
                  <r.Icon size={19} />
                </span>
                <span className="reminder-copy">
                  <strong>{r.title}</strong>
                  <small>
                    {r.pet || 'Patient'} · {formatDate(r.date, { day: 'numeric', month: 'short' })}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
            {reminders.length === 0 && <Empty text="Aucun rappel à venir." />}
          </div>
          <div className="reminder-note">
            <Bell size={15} /> Les rappels sont calculés à partir des dates.
          </div>
        </section>
      </div>
    </>
  )
}
const config = {
  owners: {
    singular: 'propriétaire',
    id: 'num_client',
    fields: [
      ['nom', 'Nom', 'text'],
      ['prenom', 'Prénom', 'text'],
      ['adresse', 'Adresse', 'text'],
      ['telephone', 'Téléphone', 'tel'],
      ['email', 'E-mail', 'email']
    ]
  },
  species: {
    singular: 'espèce',
    id: 'code_espece',
    fields: [
      ['code_espece', 'Code de l’espèce', 'text'],
      ['libelle', 'Libellé', 'text']
    ]
  },
  animals: {
    singular: 'animal',
    id: 'num_animal',
    fields: [
      ['nom2', 'Nom de l’animal', 'text'],
      ['num_client', 'Propriétaire', 'owners'],
      ['code_espece', 'Espèce', 'species'],
      ['sexe', 'Sexe', 'sex'],
      ['date_naissance', 'Date de naissance', 'date'],
      ['poids', 'Poids (kg)', 'number']
    ]
  },
  vets: {
    singular: 'vétérinaire',
    id: 'cin',
    fields: [
      ['cin', 'CIN', 'text'],
      ['nom3', 'Nom', 'text'],
      ['prenom2', 'Prénom', 'text'],
      ['telephone2', 'Téléphone', 'tel'],
      ['specialite', 'Spécialité', 'specialty']
    ]
  },
  slots: {
    singular: 'créneau',
    id: 'num_creneau',
    fields: [
      ['cin', 'Vétérinaire', 'vets'],
      ['date_creneau', 'Date', 'date'],
      ['heure_debut', 'Heure de début', 'time']
    ]
  },
  appointments: {
    singular: 'rendez-vous',
    id: 'num_rdv',
    fields: [
      ['ownerContext', 'Propriétaire', 'owners'],
      ['num_animal', 'Animal du propriétaire', 'animalContext'],
      ['vetContext', 'Vétérinaire', 'vets'],
      ['num_creneau', 'Créneau disponible', 'available']
    ]
  },
  consultations: {
    singular: 'consultation',
    id: 'num_consultation',
    fields: [
      ['num_rdv', 'Rendez-vous (facultatif)', 'rdvOptional'],
      ['num_animal', 'Animal', 'animals'],
      ['cin', 'Vétérinaire', 'vets'],
      ['date_consultation', 'Date de consultation', 'date'],
      ['diagnostic', 'Diagnostic', 'textarea'],
      ['prix', 'Prix de consultation (DH)', 'number']
    ]
  },
  vaccines: {
    singular: 'vaccin',
    id: 'code_vaccin',
    fields: [
      ['code_vaccin', 'Code du vaccin', 'text'],
      ['nom4', 'Nom du vaccin', 'text'],
      ['prix2', 'Prix (DH)', 'number']
    ]
  },
  administrations: {
    singular: 'vaccination',
    id: null,
    fields: [
      ['num_consultation', 'Consultation', 'consultations'],
      ['code_vaccin', 'Vaccin', 'vaccines'],
      ['date_rappel', 'Date du prochain rappel', 'date'],
      ['prix_applique', 'Prix appliqué (DH)', 'number']
    ]
  }
}
function defaultRow(db, kind, extras = {}) {
  const c = config[kind],
    r = {}
  if (c.id && c.id.startsWith('num_')) r[c.id] = nextId(db[kind], c.id)
  if (kind === 'appointments')
    r.num_rdv = Math.max(r.num_rdv, 1 + Math.max(0, ...readOperations().history.map(h => Number(h.num_rdv) || 0)))
  if (kind === 'slots') {
    r.date_creneau = dateISO()
    r.heure_debut = '09:00'
  }
  if (kind === 'consultations') r.date_consultation = dateISO()
  if (kind === 'owners') r.mot_de_passe = 'DEMO_PLACEHOLDER'
  if (kind === 'administrations') r.date_rappel = offsetDate(365)
  if (kind === 'animals') r.sexe = 'M'
  return { ...r, ...extras }
}
function optionsFor(type, db, row) {
  const opt = (value, label) => ({ value: String(value), label })
  switch (type) {
    case 'owners':
      return db.owners.map(r =>
        opt(
          r.num_client,
          fullName(r) + (db.owners.some(o => o !== r && fullName(o) === fullName(r)) ? ' · #' + r.num_client : '')
        )
      )
    case 'species':
      return db.species.map(r => opt(r.code_espece, r.libelle))
    case 'animalContext':
      return db.animals
        .filter(r => row.ownerContext && String(r.num_client) === String(row.ownerContext))
        .map(r => opt(r.num_animal, r.nom2 + ' · ' + petType(db, r)))
    case 'animals':
      return db.animals
        .filter(r => !row.ownerContext || String(r.num_client) === String(row.ownerContext))
        .map(r => opt(r.num_animal, r.nom2 + ' · ' + petType(db, r)))
    // Une valeur déjà saisie hors de la liste reste proposée.
    case 'specialty':
      return [...new Set([...specialties, row.specialite].filter(Boolean))].map(n => opt(n, n))
    case 'vets':
      return db.vets.map(r => opt(r.cin, fullName(r) + ' · ' + r.specialite))
    case 'available':
      return db.slots
        .filter(
          s =>
            (s.date_creneau >= dateISO() || String(s.num_creneau) === String(row.num_creneau)) &&
            row.vetContext &&
            s.cin === row.vetContext &&
            !db.appointments.some(
              r => String(r.num_creneau) === String(s.num_creneau) && String(r.num_rdv) !== String(row.num_rdv)
            )
        )
        .map(s =>
          opt(s.num_creneau, formatDate(s.date_creneau) + ' · ' + time(s.heure_debut) + ' · ' + vetName(db, s.cin))
        )
    case 'rdvOptional':
      return db.appointments
        .filter(r => !completed(db, r) || String(r.num_rdv) === String(row.num_rdv))
        .map(r => {
          const s = appointmentSlot(db, r)
          return opt(
            r.num_rdv,
            '#' + r.num_rdv + ' · ' + animal(db, r.num_animal)?.nom2 + ' · ' + formatDate(s?.date_creneau)
          )
        })
    case 'consultations':
      return db.consultations.map(r =>
        opt(r.num_consultation, '#' + r.num_consultation + ' · ' + animal(db, r.num_animal)?.nom2)
      )
    case 'vaccines':
      return db.vaccines.map(r => opt(r.code_vaccin, r.nom4 + ' · ' + money(r.prix2)))
    case 'sex':
      return [opt('M', 'Mâle'), opt('F', 'Femelle')]
    default:
      return []
  }
}
// Classées de la plus courante et essentielle à la plus spécialisée.
const specialties = [
  'Médecine générale',
  'Urgences et soins intensifs',
  'Chirurgie',
  'Médecine interne',
  'Imagerie médicale',
  'Dentisterie',
  'Dermatologie',
  'Cardiologie',
  'Orthopédie',
  'Ophtalmologie',
  'Reproduction',
  'Animaux exotiques (NAC)',
  'Animaux de ferme',
  'Équins'
]
const selectTypes = new Set([
  'specialty',
  'owners',
  'species',
  'animals',
  'animalContext',
  'vets',
  'available',
  'rdvOptional',
  'consultations',
  'vaccines',
  'sex'
])
function Editor({ services = [], db, kind, original, extras, onClose, onSave }) {
  const [row, setRow] = useState(() => {
    if (!original) return defaultRow(db, kind, extras)
    const r = { ...original }
    if (kind === 'appointments') {
      r.ownerContext = animal(db, r.num_animal)?.num_client
      r.vetContext = appointmentSlot(db, r)?.cin
    }
    return r
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const change = (field, value) =>
    setRow(old => {
      const r = { ...old, [field]: value }
      if (field === 'ownerContext') r.num_animal = ''
      if (field === 'vetContext') r.num_creneau = ''
      if (field === 'num_rdv' && kind === 'consultations' && value) {
        const a = appointment(db, value),
          s = a && appointmentSlot(db, a)
        if (a && s) {
          r.num_animal = a.num_animal
          r.cin = s.cin
          r.date_consultation = s.date_creneau
        }
      }
      if (field === 'code_vaccin' && kind === 'administrations') r.prix_applique = vaccine(db, value)?.prix2 ?? ''
      return r
    })
  async function submit(e) {
    e.preventDefault()
    setError('')
    const clean = {}
    for (const f of tables[kind].fields) {
      const val = row[f]
      if (val !== undefined && val !== '') clean[f] = numberFields.has(f) ? Number(val) : val
    }
    if (kind === 'consultations' && !clean.num_rdv) clean.num_rdv = null
    if (kind === 'appointments') {
      const a = animal(db, clean.num_animal),
        s = slot(db, clean.num_creneau)
      if (!a || String(a.num_client) !== String(row.ownerContext) || !s || s.cin !== row.vetContext) {
        setError('Vérifiez le propriétaire, l’animal et le créneau du vétérinaire.')
        return
      }
    }
    const problem = validate(db, kind, clean, original ? keyOf(kind, original) : null)
    if (problem) {
      setError(problem)
      return
    }
    if (kind === 'slots' && !['00', '30'].includes(String(clean.heure_debut).slice(3, 5))) {
      setError('Les créneaux commencent à l’heure ou à la demi-heure.')
      return
    }
    setBusy(true)
    try {
      await onSave(kind, clean, original ? keyOf(kind, original) : null)
    } catch (e) {
      setError(e.message || 'Enregistrement impossible.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label="Formulaire">
        <div className="modal-header">
          <div>
            <div className="section-kicker">
              <span /> DOSSIER CLINIQUE
            </div>
            <h2>
              {original ? 'Modifier' : 'Ajouter'} {config[kind].singular}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Fermer">
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            {config[kind].fields.map(([field, label, type]) => {
              const locked = !!original && tables[kind].keys.includes(field),
                optional = type === 'rdvOptional'
              return (
                <label className={'form-field ' + (type === 'textarea' ? 'wide' : '')} key={field}>
                  <span>{label}</span>
                  {selectTypes.has(type) ? (
                    <select
                      required={!optional}
                      disabled={locked}
                      value={row[field] ?? ''}
                      onChange={e => change(field, e.target.value)}
                    >
                      <option value="">{optional ? 'Aucun rendez-vous' : 'Sélectionner…'}</option>
                      {optionsFor(type, db, row).map(o => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : type === 'textarea' ? (
                    <textarea
                      required
                      value={row[field] ?? ''}
                      onChange={e => change(field, e.target.value)}
                      rows={3}
                    />
                  ) : (
                    <input
                      type={type}
                      required
                      disabled={locked}
                      value={row[field] ?? ''}
                      onChange={e => change(field, e.target.value)}
                      min={type === 'number' ? '0' : undefined}
                      step={type === 'number' ? '0.01' : type === 'time' ? '1800' : undefined}
                      maxLength={field === 'cin' ? 10 : field.startsWith('code_') ? 10 : undefined}
                    />
                  )}
                </label>
              )
            })}
            {kind === 'consultations' && services.length > 0 && (
              <label className="form-field wide">
                <span>Prestation (remplit le prix)</span>
                <select
                  value=""
                  onChange={e => {
                    const s = services.find(x => x.id === e.target.value)
                    if (s) change('prix', s.price)
                  }}
                >
                  <option value="">Choisir dans les tarifs…</option>
                  {categories.map(c => (
                    <optgroup key={c} label={t(c)}>
                      {services
                        .filter(s => s.category === c)
                        .map(s => (
                          <option key={s.id} value={s.id}>
                            {t(s.name) + ' · ' + money(s.price)}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}
          </div>
          {kind === 'appointments' && (
            <div className="form-hint">
              <ShieldCheck size={17} /> Seuls les animaux du propriétaire et les créneaux libres du vétérinaire sont
              proposés.
            </div>
          )}
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Annuler
            </button>
            <button className="primary-button" disabled={busy}>
              <Check size={17} /> {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function pageRows(kind, db) {
  switch (kind) {
    case 'appointments':
      return [...db.appointments].sort((a, b) => {
        const x = appointmentSlot(db, a),
          y = appointmentSlot(db, b)
        return ((x?.date_creneau || '') + (x?.heure_debut || '')).localeCompare(
          (y?.date_creneau || '') + (y?.heure_debut || '')
        )
      })
    case 'invoices':
      return db.consultations
    default:
      return db[kind] || []
  }
}
const columns = {
  owners: ['Propriétaire', 'Téléphone', 'E-mail', 'Adresse'],
  species: ['Code', 'Espèce'],
  animals: ['Patient', 'Espèce', 'Propriétaire', 'Poids'],
  vets: ['Vétérinaire', 'CIN', 'Spécialité', 'Téléphone'],
  slots: ['Date', 'Heure', 'Vétérinaire', 'Disponibilité'],
  consultations: ['Patient', 'Vétérinaire', 'Date', 'Prix'],
  vaccines: ['Vaccin', 'Code', 'Prix'],
  administrations: ['Vaccin', 'Consultation', 'Prochain rappel', 'Prix appliqué'],
  invoices: ['Facture', 'Patient', 'Date', 'Total']
}
function cells(kind, r, db) {
  switch (kind) {
    case 'owners':
      return [fullName(r), r.telephone, r.email, r.adresse]
    case 'species':
      return [r.code_espece, r.libelle]
    case 'animals':
      return [r.nom2, petType(db, r), fullName(owner(db, r.num_client)), String(r.poids) + ' kg']
    case 'vets':
      return [fullName(r), r.cin, r.specialite, r.telephone2]
    case 'slots':
      return [
        formatDate(r.date_creneau),
        time(r.heure_debut),
        vetName(db, r.cin),
        db.appointments.some(a => String(a.num_creneau) === String(r.num_creneau)) ? 'Réservé' : 'Disponible'
      ]
    case 'consultations':
      return [animal(db, r.num_animal)?.nom2, vetName(db, r.cin), formatDate(r.date_consultation), money(r.prix)]
    case 'vaccines':
      return [r.nom4, r.code_vaccin, money(r.prix2)]
    case 'administrations':
      return [
        vaccine(db, r.code_vaccin)?.nom4,
        '#' + r.num_consultation,
        formatDate(r.date_rappel),
        money(r.prix_applique)
      ]
    case 'invoices':
      return [
        'FAC-' + String(r.num_consultation).padStart(4, '0'),
        animal(db, r.num_animal)?.nom2,
        formatDate(r.date_consultation),
        money(invoice(db, r))
      ]
    default:
      return []
  }
}
function ListPage({ page, db, onNew, onOpen, job }) {
  const [query, setQuery] = useState('')
  const [day, setDay] = useState('')
  const rows = pageRows(page, db).filter(r => {
    if (page === 'appointments') {
      const s = appointmentSlot(db, r),
        a = animal(db, r.num_animal)
      return (
        (!day || s?.date_creneau === day) &&
        (!query ||
          [a?.nom2, fullName(owner(db, a?.num_client)), vetName(db, s?.cin)]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase()))
      )
    }
    return (
      (!day || page !== 'slots' || r.date_creneau === day) &&
      (!query || cells(page, r, db).join(' ').toLowerCase().includes(query.toLowerCase()))
    )
  })
  const Icon = icons[page] || Syringe
  const isInvoice = page === 'invoices'
  return (
    <>
      <div className="page-intro">
        <div className="section-kicker">
          <span /> ESPACE CLINIQUE
        </div>
        <h1>{titles[page]}</h1>
        <p>
          {
            {
              appointments: 'Organisez les visites et les créneaux de votre cabinet.',
              consultations: 'Consultez les diagnostics et les actes réalisés.',
              invoices: 'Retrouvez le montant des consultations et des vaccins.',
              animals: 'Les dossiers des patients suivis par le cabinet.',
              owners: 'Les coordonnées des propriétaires de vos patients.',
              vets: 'L’équipe et les spécialités du cabinet.',
              slots: 'Les disponibilités de 30 minutes de chaque vétérinaire.',
              vaccines: 'Le catalogue des vaccins et leurs tarifs.',
              species: 'Les espèces référencées dans le cabinet.'
            }[page]
          }
        </p>
      </div>
      <section className="panel list-panel">
        <div className="list-toolbar">
          <div className="list-title">
            <span className="stat-icon mint">
              <Icon size={20} />
            </span>
            <div>
              <strong>{titles[page]}</strong>
              <small>{rows.length + ' résultat' + (rows.length !== 1 ? 's' : '')}</small>
            </div>
          </div>
          {!isInvoice && canWrite(job, page) && (
            <button className="primary-button" onClick={() => onNew(page)}>
              <Plus size={17} /> Ajouter
            </button>
          )}
        </div>
        <div className="filters">
          <label className="inline-search">
            <Search size={17} />
            <input placeholder="Rechercher dans la liste…" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          {['appointments', 'slots'].includes(page) && (
            <label className="date-filter">
              <CalendarDays size={16} />
              <input aria-label="Filtrer par date" type="date" value={day} onChange={e => setDay(e.target.value)} />
            </label>
          )}
        </div>
        {page === 'appointments' ? (
          <AppointmentRows db={db} rows={rows} onOpen={onOpen} />
        ) : (
          <div className="table-scroll">
            <table className="clinic-table">
              <thead>
                <tr>
                  {columns[page].map(c => (
                    <th key={c}>{c}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={isInvoice ? r.num_consultation : keyOf(page, r)}
                    tabIndex={0}
                    onClick={() => onOpen(isInvoice ? 'invoices' : page, r)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') onOpen(isInvoice ? 'invoices' : page, r)
                    }}
                  >
                    {cells(page, r, db).map((v, j) => (
                      <td key={j}>{j === 0 ? <strong>{v || '—'}</strong> : v || '—'}</td>
                    ))}
                    <td>
                      <ChevronRight className="row-chevron" size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty text="Aucun résultat." />}
          </div>
        )}
      </section>
    </>
  )
}
function GoogleLogin({ clientId, onUser }) {
  const ref = React.useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const start = () => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          const response = await fetch('/clinic-api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential })
          })
          const result = await response.json()
          if (response.ok) onUser(result.user)
          else setError(result.error || 'Connexion refusée.')
        }
      })
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        locale: lang === 'zh' ? 'zh_CN' : lang
      })
    }
    if (window.google?.accounts) {
      start()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = start
    script.onerror = () => setError('Google est inaccessible. Vérifiez la connexion Internet.')
    document.head.appendChild(script)
  }, [clientId])
  return (
    <div className="login-screen">
      <ThemeButton className="icon-button welcome-theme-toggle" />
      <LanguageSelect className="floating-lang" />
      <section className="welcome-card">
        <div className="welcome-form">
          <span className="brand-mark">
            <BrandMark />
          </span>
          <div className="welcome-eyebrow">ESPACE CLINIQUE</div>
          <h1>Bienvenue sur VétoCare</h1>
          <p>
            Connectez-vous pour retrouver votre espace vétérinaire. Nouveau client ? Le même bouton crée votre compte.
          </p>
          <div className="welcome-provider" ref={ref} />
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <nav className="welcome-links">
            <a href="#legal">Conditions et confidentialité</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <svg className="welcome-waves" viewBox="0 0 420 520" preserveAspectRatio="none">
            <defs>
              <linearGradient id="welcome-wave-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#0f766e" />
                <stop offset="1" stopColor="#0d9488" />
              </linearGradient>
            </defs>
            <path d="M0 0H420V520H0C80 460 54 404 116 349S202 244 117 172 40 71 0 0Z" fill="#99e4c9" />
            <path
              d="M48 0H420V520H50C126 450 91 402 165 335S243 231 156 161 90 67 48 0Z"
              fill="url(#welcome-wave-gradient)"
            />
          </svg>
          <div className="welcome-art-copy">
            <PawPrint size={34} strokeWidth={1.5} />
            <h2>Le cabinet, à portée de main.</h2>
            <p>Rendez-vous, dossiers patients et suivi du cabinet réunis dans votre espace.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
function ConsentGate({ onAccept, onLogout }) {
  const [accept, setAccept] = useState(false)
  return (
    <form
      className="panel signup-form"
      onSubmit={e => {
        e.preventDefault()
        if (accept) onAccept()
      }}
    >
      <h2>Avant de continuer</h2>
      <p>Le cabinet a besoin de votre accord sur ses conditions.</p>
      <Acceptance accepted={accept} onChange={setAccept} />
      <div className="modal-actions">
        <button type="button" className="secondary-button" onClick={onLogout}>
          Déconnexion
        </button>
        <button className="primary-button" disabled={!accept}>
          Continuer
        </button>
      </div>
    </form>
  )
}
function communication(db, kind, row) {
  const frDate = (v, options = { day: 'numeric', month: 'short', year: 'numeric' }) => formatDate(v, options, 'fr-FR')
  const frLong = v => frDate(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  let patient, subject, body, channel
  if (kind === 'appointments') {
    patient = animal(db, row.num_animal)
    const s = appointmentSlot(db, row)
    subject = 'Confirmation du rendez-vous'
    body =
      'Bonjour, le rendez-vous de ' +
      (patient?.nom2 || 'votre animal') +
      ' est prévu le ' +
      frDate(s?.date_creneau) +
      ' à ' +
      time(s?.heure_debut) +
      '. Cabinet VétoCare.'
    channel = 'sms'
  } else if (kind === 'administrations') {
    const c = consultation(db, row.num_consultation)
    patient = animal(db, c?.num_animal)
    subject = 'Rappel vaccinal'
    body =
      'Bonjour, le prochain rappel vaccinal de ' +
      (patient?.nom2 || 'votre animal') +
      ' est prévu le ' +
      frDate(row.date_rappel) +
      '. Cabinet VétoCare.'
    channel = 'sms'
  } else if (kind === 'invoices') {
    patient = animal(db, row.num_animal)
    subject = 'Facture de consultation #' + row.num_consultation
    body =
      'Bonjour, la facture de ' +
      (patient?.nom2 || 'votre animal') +
      ' du ' +
      frDate(row.date_consultation) +
      ' est de ' +
      money(invoice(db, row)) +
      '. Cabinet VétoCare.'
    channel = 'email'
  }
  const contact = patient && owner(db, patient.num_client)
  if (!contact || !channel) return null
  const href =
    channel === 'sms'
      ? 'sms:' + encodeURIComponent(contact.telephone || '') + '?body=' + encodeURIComponent(body)
      : 'mailto:' +
        encodeURIComponent(contact.email || '') +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body)
  const reminder =
    kind === 'appointments'
      ? 'Bonjour, rappel du rendez-vous de ' +
        (patient?.nom2 || 'votre animal') +
        ' le ' +
        frDate(appointmentSlot(db, row)?.date_creneau) +
        ' à ' +
        time(appointmentSlot(db, row)?.heure_debut) +
        '. Cabinet VétoCare.'
      : null
  // Envoi réel avec Resend : la veille (rendez-vous) ou 7 jours avant (vaccin), à 9 h.
  const dayBefore = (date, days) => {
    const d = new Date(String(date).slice(0, 10) + 'T09:00:00')
    d.setDate(d.getDate() - days)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  const later =
    kind === 'appointments'
      ? dayBefore(appointmentSlot(db, row)?.date_creneau, 1)
      : kind === 'administrations'
        ? dayBefore(row.date_rappel, 7)
        : null
  const hello = 'Bonjour ' + fullName(contact) + ',\n\n'
  const pet = patient.nom2 || 'votre animal'
  const visit = kind === 'appointments' ? appointmentSlot(db, row) : null
  const visitDetails = visit && [
    ['Animal', pet],
    ['Date', cap(frLong(visit.date_creneau))],
    ['Heure', time(visit.heure_debut)],
    ['Vétérinaire', vetName(db, visit.cin)]
  ]
  const vaccineDetails = kind === 'administrations' && [
    ['Animal', pet],
    ['Vaccin', vaccine(db, row.code_vaccin)?.nom4],
    ['Prochain rappel', cap(frLong(row.date_rappel))]
  ]
  const mail = {
    to: contact.email,
    ...(kind === 'appointments'
      ? {
          subject: 'Rendez-vous de ' + pet + ' le ' + frDate(visit?.date_creneau, { day: 'numeric', month: 'long' }),
          heading: 'Votre rendez-vous est confirmé',
          badge: 'Confirmation',
          text: hello + 'Nous avons bien réservé la visite de ' + pet + '. Merci d’arriver quelques minutes en avance.',
          details: visitDetails
        }
      : kind === 'administrations'
        ? {
            subject: 'Rappel vaccinal de ' + pet,
            heading: 'Un vaccin à renouveler',
            badge: 'Rappel',
            text:
              hello +
              'Le vaccin de ' +
              pet +
              ' est bientôt à refaire. Vous pouvez prendre rendez-vous quand cela vous arrange.',
            details: vaccineDetails
          }
        : {
            subject: 'Facture FAC-' + String(row.num_consultation).padStart(4, '0'),
            heading: 'Votre facture',
            badge: 'Facture',
            text: hello + 'Voici la facture pour la consultation de ' + pet + '.',
            details: [
              ['Date', cap(frLong(row.date_consultation))],
              ['Consultation', money(row.prix)],
              ...db.administrations
                .filter(a => String(a.num_consultation) === String(row.num_consultation))
                .map(a => ['Vaccin ' + (vaccine(db, a.code_vaccin)?.nom4 || a.code_vaccin), money(a.prix_applique)]),
              ['Total', money(invoice(db, row))]
            ]
          })
  }
  const scheduled = later && {
    ...mail,
    scheduledAt: later,
    ...(kind === 'appointments' && {
      subject: pet + ' : rendez-vous demain',
      heading: 'Votre rendez-vous est demain',
      badge: 'Rappel',
      text: hello + 'Nous attendons ' + pet + ' demain.'
    })
  }
  const text = [
    mail.text,
    ...(mail.details || []).filter(d => d[1]).map(([label, value]) => label + ' : ' + value),
    'VétoCare'
  ].join('\n')
  return {
    mail,
    scheduled,
    href,
    phone: contact.telephone,
    text,
    label: channel === 'sms' ? 'Préparer le SMS' : 'Préparer l’e-mail',
    reminderHref: reminder
      ? 'sms:' + encodeURIComponent(contact.telephone || '') + '?body=' + encodeURIComponent(reminder)
      : null
  }
}
function Detail({ db, selection, onClose, onRemove, onEdit, onNew, onMail, onText, messaging, staff, job, ops }) {
  const [pdf, setPdf] = useState('')
  const download = () => {
    setPdf('wait')
    downloadInvoice(invoiceData(db, r, ops)).then(
      () => setPdf(''),
      e => setPdf(e.message)
    )
  }
  const { kind, row: r } = selection
  const isInvoice = kind === 'invoices'
  const kindTitle = isInvoice ? 'Facture' : config[kind]?.singular || 'Dossier'
  const message = communication(db, kind, r)
  let entries = []
  if (kind === 'appointments') {
    const a = animal(db, r.num_animal),
      s = appointmentSlot(db, r)
    entries = [
      ['Patient', a?.nom2],
      ['Propriétaire', fullName(owner(db, a?.num_client))],
      ['Vétérinaire', vetName(db, s?.cin)],
      ['Date', formatDate(s?.date_creneau)],
      ['Heure', time(s?.heure_debut)],
      ['Statut', completed(db, r) ? 'Terminé' : 'Planifié']
    ]
  } else if (isInvoice || kind === 'consultations') {
    entries = [
      ['Patient', animal(db, r.num_animal)?.nom2],
      ['Propriétaire', fullName(owner(db, animal(db, r.num_animal)?.num_client))],
      ['Vétérinaire', vetName(db, r.cin)],
      ['Date', formatDate(r.date_consultation)],
      ['Diagnostic', r.diagnostic],
      ['Consultation', money(r.prix)]
    ]
    const items = db.administrations.filter(a => String(a.num_consultation) === String(r.num_consultation))
    items.forEach(a => entries.push([vaccine(db, a.code_vaccin)?.nom4 + ' · vaccin', money(a.prix_applique)]))
    entries.push(['Total facture', money(invoice(db, r))])
  } else {
    entries = (config[kind]?.fields || []).map(([f, label, type]) => {
      let value = r[f]
      if (type === 'date') value = formatDate(value)
      if (type === 'owners') value = fullName(owner(db, value))
      if (type === 'species') value = species(db, value)?.libelle
      if (type === 'vets') value = vetName(db, value)
      if (type === 'vaccines') value = vaccine(db, value)?.nom4
      if (type === 'number' && f.includes('prix')) value = money(value)
      return [label, value]
    })
  }
  const list = (
    <div className="detail-list">
      {entries.map(([l, v], i) => (
        <div key={i}>
          <span>{l}</span>
          <strong>{v ?? '—'}</strong>
        </div>
      ))}
    </div>
  )
  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={'modal detail-modal' + (isInvoice ? ' invoice-modal' : '')}
        role="dialog"
        aria-modal="true"
        aria-label="Détails"
      >
        <div className="modal-header">
          <div>
            <div className="section-kicker">
              <span /> FICHE CLINIQUE
            </div>
            <h2>{cap(kindTitle)}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Fermer">
            <X size={19} />
          </button>
        </div>
        {isInvoice ? <InvoicePreview data={invoiceData(db, r, ops)} fallback={list} /> : list}
        {pdf && pdf !== 'wait' && <div className="error-banner">{pdf}</div>}
        <div className="modal-actions">
          {message && !onMail && (
            <a className="secondary-button" href={message.href}>
              {message.label}
            </a>
          )}
          {message?.reminderHref && !onMail && (
            <a className="secondary-button" href={message.reminderHref}>
              SMS de rappel
            </a>
          )}
          {message && onMail && (
            <button
              className="secondary-button"
              onClick={() => onMail(isInvoice ? { ...message.mail, invoice: invoiceData(db, r, ops) } : message.mail)}
            >
              Envoyer l’e-mail
            </button>
          )}
          {message?.scheduled && onMail && (
            <button className="secondary-button" onClick={() => onMail(message.scheduled)}>
              Programmer le rappel
            </button>
          )}
          {message && onText && messaging?.sms && (
            <button className="secondary-button" onClick={() => onText({ to: message.phone, body: message.text })}>
              Envoyer un SMS
            </button>
          )}
          {message && onText && toE164(message.phone) && (
            <a
              className="secondary-button"
              href={
                'https://wa.me/' + toE164(message.phone).slice(1) + '?text=' + encodeURIComponent(message.text || '')
              }
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir WhatsApp
            </a>
          )}
          {!staff || (isInvoice ? !canSee(job, 'invoices') : !canWrite(job, kind)) ? null : isInvoice ? (
            <button className="primary-button" disabled={pdf === 'wait'} onClick={download}>
              <ReceiptText size={16} /> {pdf === 'wait' ? 'Préparation…' : 'Facture PDF'}
            </button>
          ) : kind === 'appointments' && completed(db, r) ? null : (
            <button className="secondary-button" onClick={() => onEdit(kind, r)}>
              <Pencil size={16} /> Modifier
            </button>
          )}
          {onRemove && ['owners', 'vets'].includes(kind) && (
            <button className="secondary-button reg-delete" onClick={() => onRemove(kind, r)}>
              <Trash2 size={16} /> Supprimer
            </button>
          )}
          {staff && canWrite(job, 'consultations') && kind === 'appointments' && !completed(db, r) && (
            <button
              className="primary-button"
              onClick={() =>
                onNew('consultations', {
                  num_rdv: r.num_rdv,
                  num_animal: r.num_animal,
                  cin: appointmentSlot(db, r)?.cin,
                  date_consultation: appointmentSlot(db, r)?.date_creneau
                })
              }
            >
              <Plus size={16} /> Consultation
            </button>
          )}
          {staff && canWrite(job, 'administrations') && kind === 'consultations' && (
            <button
              className="primary-button"
              onClick={() => onNew('administrations', { num_consultation: r.num_consultation })}
            >
              <Syringe size={16} /> Ajouter un vaccin
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
function OwnerPortal({ db, mode, onNew, onEdit, onOpen, user, ops, run }) {
  const [client, setClient] = useState('')
  const [password, setPassword] = useState('')
  const [picked, setActive] = useState(null)
  const google = user?.role === 'owner'
  const active = google
    ? (user.num_client ?? db.owners.find(o => String(o.email).toLowerCase() === user.email)?.num_client ?? null)
    : picked
  const [error, setError] = useState('')
  const pets = db.animals.filter(a => String(a.num_client) === String(active))
  const visits = db.appointments.filter(r => pets.some(a => String(a.num_animal) === String(r.num_animal)))
  function enter(e) {
    e.preventDefault()
    if (mode !== 'demo' || password !== 'demo123' || !owner(db, client)) {
      setError('Numéro ou mot de passe de démonstration incorrect.')
      return
    }
    setActive(client)
    setPassword('')
    setError('')
  }
  return (
    <>
      <div className="page-intro">
        <div className="section-kicker">
          <span /> PORTAIL
        </div>
        <h1>Espace propriétaire</h1>
        <p>Simulation de la prise de rendez-vous en ligne.</p>
      </div>
      {google && active == null ? (
        <section className="panel portal-card">
          <h2>Dossier introuvable</h2>
          <p>Aucun dossier propriétaire n’utilise l’adresse {user.email}.</p>
        </section>
      ) : mode !== 'demo' && !google ? (
        <section className="panel portal-card">
          <h2>Portail de démonstration</h2>
          <p>Cette simulation est disponible en mode démonstration locale.</p>
        </section>
      ) : active == null ? (
        <section className="panel portal-card">
          <span className="stat-icon mint">
            <UserRound size={20} />
          </span>
          <h2>Connexion propriétaire</h2>
          <p>
            Utilisez un numéro client de démonstration et le mot de passe <strong>demo123</strong>.
          </p>
          <form onSubmit={enter}>
            <div className="form-grid">
              <label className="form-field">
                <span>Numéro client</span>
                <input type="number" min="1" required value={client} onChange={e => setClient(e.target.value)} />
              </label>
              <label className="form-field">
                <span>Mot de passe de démonstration</span>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} />
              </label>
            </div>
            {error && <div className="form-error">{error}</div>}
            <div className="modal-actions">
              <button className="primary-button">
                Entrer <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="panel portal-card">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">
                <span /> MON DOSSIER
              </div>
              <h2>{fullName(owner(db, active))}</h2>
              <p>{`${pets.length} animal(aux) enregistré(s)`}</p>
            </div>
            {!google && (
              <button className="secondary-button" onClick={() => setActive(null)}>
                Quitter
              </button>
            )}
          </div>
          <div className="portal-pets">
            {pets.map(a =>
              google ? (
                <button
                  type="button"
                  key={a.num_animal}
                  className="portal-pet"
                  title="Modifier les informations"
                  onClick={() => onEdit('animals', a)}
                >
                  <PetIcon type={petType(db, a)} />
                  {a.nom2}
                  <Pencil size={13} />
                </button>
              ) : (
                <span key={a.num_animal} className="portal-pet">
                  <PetIcon type={petType(db, a)} />
                  {a.nom2}
                </span>
              )
            )}
          </div>
          <div className="modal-actions portal-book">
            {google && (
              <button className="secondary-button" onClick={() => onNew('animals')}>
                <PawPrint size={16} /> Ajouter mon animal
              </button>
            )}
            <button className="primary-button" onClick={() => onNew('appointments', { ownerContext: active })}>
              <Plus size={16} /> Prendre rendez-vous
            </button>
          </div>
          <ClientOperations db={db} ops={ops} active={active} run={run} />
        </section>
      )}
    </>
  )
}
function SearchBox({ db, onOpen }) {
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState(false)
  const ref = React.useRef(null)
  useEffect(() => {
    const handler = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        ref.current?.focus()
      }
      if (e.key === 'Escape') {
        setFocus(false)
        ref.current?.blur()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  const results = useMemo(() => {
    if (query.trim().length < 2) return []
    return ['animals', 'owners', 'vets', 'appointments', 'consultations', 'vaccines']
      .flatMap(kind =>
        db[kind].map(row => {
          const label =
            kind === 'appointments'
              ? 'Rendez-vous #' + row.num_rdv + ' · ' + animal(db, row.num_animal)?.nom2
              : kind === 'consultations'
                ? 'Consultation #' + row.num_consultation + ' · ' + animal(db, row.num_animal)?.nom2
                : cells(kind, row, db).join(' · ')
          return { kind, row, label }
        })
      )
      .filter(r => r.label.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 7)
  }, [query, db])
  return (
    <div className="search-wrap">
      <label className="global-search">
        <Search size={18} />
        <input
          ref={ref}
          placeholder="Rechercher…"
          value={query}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          onChange={e => {
            setQuery(e.target.value)
            setFocus(true)
          }}
        />
        <kbd>⌘ K</kbd>
      </label>
      {focus && query.trim().length >= 2 && (
        <div className="search-results">
          {results.length ? (
            results.map(({ kind, row, label }, i) => (
              <button
                key={i}
                onClick={() => {
                  onOpen(kind, row)
                  setQuery('')
                  setFocus(false)
                }}
              >
                <span>{label}</span>
                <small>{titles[kind]}</small>
              </button>
            ))
          ) : (
            <div className="search-none">Aucun résultat</div>
          )}
        </div>
      )}
    </div>
  )
}
function exportSQL(db) {
  const literal = v =>
    v == null
      ? 'NULL'
      : typeof v === 'number'
        ? String(v)
        : "'" + String(v).replaceAll('\\', '\\\\').replaceAll("'", "''") + "'"
  const statements = Object.entries(tables).flatMap(([kind, t]) =>
    db[kind].map(
      r =>
        'INSERT INTO ' +
        t.table +
        ' (' +
        t.fields.join(', ') +
        ') VALUES (' +
        t.fields.map(f => literal(r[f])).join(', ') +
        ');'
    )
  )
  const url = URL.createObjectURL(new Blob([statements.join('\n') + '\n'], { type: 'text/sql;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'vetocare_donnees.sql'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export default function ClinicApp() {
  const [db, setDb] = useState(readDemo)
  const [ops, setOps] = useState(readOperations)
  const [mode, setMode] = useState('demo')
  const [page, setPage] = useState(() => (titles[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard'))
  const [modal, setModal] = useState(null)
  const [mobile, setMobile] = useState(false)
  const [toast, setToast] = useState('')
  const [loadError, setLoadError] = useState('')
  const [services, setServices] = useState(null)
  const [user, setUser] = useState(null)
  const [account, setAccount] = useState(null)
  const [editProfile, setEditProfile] = useState(false)
  const [prices, setPrices] = useServices()
  const [registrations, setRegistrations] = useState([])
  const [newcomer, setNewcomer] = useState(null)
  const seen = React.useRef(null)
  // Un client validé devient un propriétaire du cabinet (mode démonstration : dans ce navigateur).
  // Ses modifications suivantes mettent à jour le même dossier.
  const addClient = p =>
    setDb(current => {
      const old = current.owners.find(o => String(o.email).toLowerCase() === p.email)
      const info = {
        nom: p.nom,
        prenom: p.prenom,
        adresse: [p.address, p.city].filter(Boolean).join(', '),
        telephone: p.telephone
      }
      if (old && Object.keys(info).every(k => old[k] === info[k])) return current
      const owners = old
        ? current.owners.map(o => (o === old ? { ...o, ...info } : o))
        : [
            ...current.owners,
            { num_client: nextId(current.owners, 'num_client'), ...info, email: p.email, mot_de_passe: 'GOOGLE' }
          ]
      const next = { ...current, owners }
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {}
      return next
    })
  const isClient = user?.role === 'owner'
  useEffect(() => {
    if (!isClient) return
    let live = true
    const load = () =>
      api('profile').then(
        r => live && setAccount(r),
        e => live && setLoadError(e.message)
      )
    load()
    const timer = setInterval(load, 20000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [isClient])
  useEffect(() => {
    if (services?.mode !== 'mysql' && isClient && account?.profile?.status === 'approved') addClient(account.profile)
  }, [services, isClient, account])
  useEffect(() => {
    if (user?.role !== 'staff') return
    let live = true
    const load = () =>
      api('registrations').then(
        ({ registrations: list = [] }) => {
          if (!live) return
          const waiting = list.filter(p => p.status === 'pending')
          const fresh = waiting.find(p => !seen.current?.has(p.email))
          if (fresh) setNewcomer(fresh)
          seen.current = new Set(waiting.map(p => p.email))
          setRegistrations(list)
        },
        () => {}
      )
    load()
    const timer = setInterval(load, 15000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [user?.role])
  useEffect(() => {
    let live = true
    fetch('/clinic-api/mode')
      .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : { mode: 'demo' }))
      .catch(() => ({ mode: 'demo' }))
      .then(m => {
        if (live) {
          setServices(m)
          setUser(m.user || null)
        }
      })
    const hash = () => {
      const p = location.hash.slice(1)
      if (titles[p]) setPage(p)
    }
    window.addEventListener('hashchange', hash)
    return () => {
      live = false
      window.removeEventListener('hashchange', hash)
    }
  }, [])
  useEffect(() => {
    if (services?.mode !== 'mysql' || (services.googleClientId && !user)) return
    let live = true
    fetch('/clinic-api/data')
      .then(async response => {
        const data = await response.json()
        if (!response.ok || !data.owners) throw Error()
        const saved = await api('operations')
        if (live) {
          setDb(data)
          setOps(normalizeOperations(saved.ops))
          setMode('mysql')
          setLoadError('')
        }
      })
      .catch(() => {
        if (live) setLoadError('La base de données est indisponible. Vérifiez la configuration du serveur.')
      })
    return () => {
      live = false
    }
  }, [services, user, account?.profile?.status])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const fn = e => {
      if (e.key === 'Escape') {
        setModal(null)
        setMobile(false)
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])
  const go = p => {
    setPage(p)
    location.hash = p
    setMobile(false)
    setModal(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function refresh() {
    try {
      const [data, saved] = await Promise.all([api('data'), api('operations')])
      if (data.owners) {
        setDb(data)
        setOps(normalizeOperations(saved.ops))
      }
    } catch (e) {
      setToast(e.message)
    }
  }
  function runOperation(command) {
    try {
      const result = applyCommand(db, ops, command)
      if (mode === 'mysql') {
        // L’écran change tout de suite, puis reprend ce que la base a réellement enregistré.
        setDb(result.db)
        setOps(result.ops)
        api('operations', { command })
          .then(
            () => setToast('Suivi enregistré.'),
            e => setToast(e.message)
          )
          .then(refresh)
        return true
      }
      localStorage.setItem(storageKey, JSON.stringify(result.db))
      localStorage.setItem(operationsKey, JSON.stringify(result.ops))
      setDb(result.db)
      setOps(result.ops)
      setToast('Suivi enregistré.')
      return true
    } catch (e) {
      setToast(e.message || 'Enregistrement impossible.')
      return false
    }
  }
  // Aucun formulaire ne s’ouvre sans le droit correspondant.
  const allowed = kind =>
    user?.role !== 'staff' ||
    canWrite(user.job, kind) ||
    (setToast('Votre rôle (' + jobs[user.job]?.label + ') ne permet pas cette action.'), false)
  // Un client ne voit et ne choisit que son propre dossier.
  const mine =
    user?.role === 'owner'
      ? (user.num_client ?? db.owners.find(o => String(o.email).toLowerCase() === user.email)?.num_client ?? null)
      : null
  const view = user?.role === 'owner' ? ownerView(db, mine) : db
  const onNew = (kind, extras = {}) =>
    allowed(kind) &&
    setModal({
      type: 'edit',
      kind,
      extras:
        mine == null ? extras : { ...extras, ...(kind === 'animals' ? { num_client: mine } : { ownerContext: mine }) }
    })
  const onOpen = (kind, row) => setModal({ type: 'detail', kind, row })
  async function save(kind, row, oldKey) {
    if (mode === 'mysql') {
      const response = await fetch('/clinic-api/row', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, row, oldKey })
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error || 'Enregistrement impossible.')
      if (result.num_rdv) {
        row = { ...row, num_rdv: result.num_rdv }
      }
      const fresh = await fetch('/clinic-api/data')
      const data = await fresh.json()
      if (!fresh.ok || !data.owners) throw Error('Enregistré, mais actualisation impossible. Rechargez la page.')
      setDb(data)
      api('operations')
        .then(saved => setOps(normalizeOperations(saved.ops)))
        .catch(() => {})
    } else {
      // Le formulaire d’un client ne voit que ses lignes : le numéro est attribué sur la base complète.
      if (mine != null && oldKey == null && kind === 'appointments')
        row = { ...row, num_rdv: nextId(db.appointments, 'num_rdv') }
      if (mine != null && oldKey == null && kind === 'animals')
        row = { ...row, num_animal: nextId(db.animals, 'num_animal'), num_client: mine }
      if (mine != null && oldKey != null && kind === 'animals') row = { ...row, num_client: mine }
      const rows = oldKey == null ? [...db[kind], row] : db[kind].map(r => (keyOf(kind, r) === oldKey ? row : r))
      const next = { ...db, [kind]: rows }
      setDb(next)
      if (kind === 'appointments' && oldKey == null) {
        const result = applyCommand(next, ops, { type: 'booked', num_rdv: row.num_rdv })
        setOps(result.ops)
        try {
          localStorage.setItem(operationsKey, JSON.stringify(result.ops))
        } catch {}
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        setToast('Stockage local indisponible.')
      }
    }
    // Nouveau rendez-vous saisi par le cabinet : le client inscrit est prévenu (WhatsApp / SMS selon son choix).
    if (kind === 'appointments' && oldKey == null && user?.role === 'staff') {
      const pet = animal(db, row.num_animal),
        visit = slot(db, row.num_creneau),
        email = pet && owner(db, pet.num_client)?.email
      if (email && visit)
        api('notify', {
          email,
          body:
            'VétoCare : rendez-vous confirmé pour ' +
            pet.nom2 +
            ' le ' +
            formatDate(visit.date_creneau) +
            ' à ' +
            time(visit.heure_debut) +
            '.'
        }).catch(() => {})
    }
    setModal(kind === 'appointments' && oldKey == null ? { type: 'detail', kind, row } : null)
    setToast(mode === 'mysql' && user?.role === 'owner' ? 'Rendez-vous enregistré.' : 'Données enregistrées.')
  }
  async function sendMail(mail) {
    setToast('Envoi en cours…')
    try {
      const response = await fetch('/clinic-api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mail)
      })
      const result = await response.json()
      setToast(response.ok ? (mail.scheduledAt ? 'Rappel programmé.' : 'E-mail envoyé.') : result.error)
    } catch {
      setToast('Envoi impossible.')
    }
  }
  async function sendText(message) {
    setToast('Envoi en cours…')
    try {
      await api('message', message)
      setToast('SMS envoyé.')
    } catch (e) {
      setToast(e.message)
    }
  }
  async function decide(profile, status) {
    try {
      const result = await api('registrations', { email: profile.email, status })
      setRegistrations(list => list.map(p => (p.email === profile.email ? result.profile : p)))
      setNewcomer(null)
      if (status === 'approved') {
        if (mode === 'mysql') {
          const fresh = await api('data')
          if (fresh.owners) setDb(fresh)
        } else addClient(result.profile)
      }
      setToast(
        status === 'approved'
          ? 'Inscription validée.' +
              (result.notified?.length ? ' Client prévenu : ' + result.notified.join(', ') + '.' : '')
          : 'Inscription refusée.'
      )
    } catch (e) {
      setToast(e.message)
    }
  }
  async function manage(profile, change) {
    try {
      const result = await api('registrations', { email: profile.email, ...change })
      setRegistrations(list =>
        result.removed
          ? list.filter(p => p.email !== result.removed)
          : list.map(p => (p.email === profile.email ? result.profile : p))
      )
      setNewcomer(null)
      if (change.edit) {
        if (mode === 'mysql') {
          const fresh = await api('data')
          if (fresh.owners) setDb(fresh)
        } else if (result.profile.status === 'approved') addClient(result.profile)
      }
      setToast(result.removed ? 'Inscription supprimée.' : 'Données enregistrées.')
      return true
    } catch (e) {
      setToast(e.message)
      return false
    }
  }
  async function removeRecord(kind, row) {
    const id = row[tables[kind].keys[0]],
      result = removal(db, kind, id)
    if (result.error) {
      setToast(result.error)
      return
    }
    const c = result.counts
    const detail =
      kind === 'owners'
        ? '\n' +
          t('Animaux') +
          ' : ' +
          c.animals +
          '\n' +
          t('Rendez-vous') +
          ' : ' +
          c.appointments +
          '\n' +
          t('Consultations') +
          ' : ' +
          c.consultations
        : ''
    if (!window.confirm(t('Supprimer') + ' ' + fullName(row) + ' ?' + detail)) return
    try {
      if (mode === 'mysql') {
        await api('remove', { kind, id })
        setDb(await api('data'))
      } else {
        setDb(result.data)
        try {
          localStorage.setItem(storageKey, JSON.stringify(result.data))
        } catch {}
      }
      // Un client retiré perd aussi son inscription, sinon son dossier serait recréé.
      const email = String(row.email || '').toLowerCase()
      if (kind === 'owners' && registrations.some(p => p.email === email)) {
        await api('registrations', { email, remove: true })
        setRegistrations(list => list.filter(p => p.email !== email))
      }
      setModal(null)
      setToast('Suppression effectuée.')
    } catch (e) {
      setToast(e.message)
    }
  }
  async function acceptTerms() {
    try {
      await api('accept', { version: LEGAL_VERSION })
      setAccount(a => ({ ...a, accepted: true }))
    } catch (e) {
      setToast(e.message)
    }
  }
  async function logout() {
    await fetch('/clinic-api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    location.reload()
  }
  const reminders = reminderItems(view).filter(r => r.date >= dateISO())
  if (services?.googleClientId && !user) {
    // Documents et contact restent consultables sans compte.
    if (['legal', 'contact'].includes(page))
      return (
        <div className="public-screen">
          <LanguageSelect className="floating-lang" />
          <button
            className="secondary-button"
            onClick={() => {
              location.hash = ''
              setPage('dashboard')
            }}
          >
            ← Retour à la connexion
          </button>
          {page === 'legal' ? <LegalPage /> : <ContactPage />}
        </div>
      )
    return <GoogleLogin clientId={services.googleClientId} onUser={setUser} />
  }
  const staff = user?.role !== 'owner'
  const job = staff ? user?.job : null
  const profile = account?.profile
  if (isClient && !account)
    return (
      <div className="signup-screen">
        <p>{loadError || 'Chargement…'}</p>
      </div>
    )
  if (isClient && !profile && !account.known)
    return (
      <div className="signup-screen">
        <LanguageSelect className="floating-lang" />
        <ProfileForm user={user} onSaved={p => setAccount({ profile: p, known: false })} onLogout={logout} />
      </div>
    )
  if (isClient && (profile || account.known) && !account.accepted)
    return (
      <div className="signup-screen">
        <LanguageSelect className="floating-lang" />
        <ConsentGate onAccept={acceptTerms} onLogout={logout} />
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    )
  const open = staff || (profile?.status !== 'blocked' && (account.known || profile?.status === 'approved'))
  const common = ['legal', 'contact', 'services']
  const shown = staff ? (canSee(job, page) ? page : 'dashboard') : common.includes(page) ? page : 'portal'
  const groups = navGroups
    .map(g => ({
      ...g,
      items: g.items.filter(([id]) =>
        staff ? canSee(job, id) && (id !== 'team' || user?.admin) : id === 'portal' || common.includes(id)
      )
    }))
    .filter(g => g.items.length)
  const visibleOps = ops
  const onMail = services?.email && user?.role === 'staff' && can(job, 'contact') ? sendMail : null
  return (
    <div className="app-shell">
      <Sidebar
        badges={{ registrations: registrations.filter(p => p.status === 'pending').length }}
        canBook={open && (!staff || canWrite(job, 'appointments'))}
        groups={groups}
        page={shown}
        go={go}
        mode={mode}
        open={mobile}
        setOpen={setMobile}
        onSettings={() => {
          if (isClient && open) {
            go('portal')
            setEditProfile(true)
          } else setModal({ type: 'settings' })
        }}
        db={view}
        user={isClient && profile ? { ...user, name: profile.prenom + ' ' + profile.nom } : user}
        onNew={onNew}
      />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <button className="menu-button" onClick={() => setMobile(true)} aria-label="Ouvrir le menu">
              <Menu size={21} />
            </button>
            <span>Espace clinique</span>
            <ChevronRight size={15} />
            <strong>{titles[shown]}</strong>
          </div>
          <div className="top-tools">
            <LanguageSelect />
            <ThemeButton />
            {user && (
              <button className="secondary-button" onClick={logout} title={user.email}>
                Déconnexion
              </button>
            )}
            {staff && (
              <>
                <SearchBox db={db} onOpen={onOpen} />
                <button
                  className="bell-button"
                  aria-label="Voir les rappels"
                  onClick={() => setModal({ type: 'reminders' })}
                >
                  <Bell size={20} />
                  {reminders.length > 0 && <i />}
                </button>
                <span className="top-avatar" title="Équipe clinique">
                  VC
                </span>
              </>
            )}
          </div>
        </header>
        <div className="content">
          {loadError && <div className="error-banner">{loadError}</div>}
          {isClient &&
            (editProfile ? (
              <ProfileForm
                user={user}
                profile={profile}
                onSaved={p => {
                  setAccount({ ...account, profile: p })
                  setEditProfile(false)
                }}
                onCancel={() => setEditProfile(false)}
              />
            ) : !open ? (
              <ClientHome profile={profile} onEdit={() => setEditProfile(true)} />
            ) : null)}
          {shown === 'legal' ? (
            <LegalPage />
          ) : shown === 'contact' ? (
            <ContactPage user={user} inbox={user?.role === 'staff' && can(job, 'messages')} />
          ) : shown === 'services' ? (
            <Services services={prices} onChange={setPrices} admin={staff && (!user || !!user.admin)} />
          ) : isClient && (!open || editProfile) ? null : shown === 'team' ? (
            <Team />
          ) : shown === 'registrations' ? (
            <Registrations list={registrations} onDecide={decide} onManage={manage} />
          ) : shown === 'places' ? (
            <Places admin={!!user?.admin} />
          ) : shown === 'dashboard' ? (
            <Dashboard db={db} go={go} onNew={onNew} onOpen={onOpen} />
          ) : shown === 'portal' ? (
            <OwnerPortal
              onEdit={(kind, row) => setModal({ type: 'edit', kind, row })}
              user={user}
              db={view}
              mode={mode}
              onNew={onNew}
              onOpen={onOpen}
              ops={visibleOps}
              run={runOperation}
            />
          ) : shown.startsWith('ops') ? (
            <OperationsWorkspace
              key={shown}
              page={shown}
              db={db}
              ops={visibleOps}
              run={runOperation}
              onOpen={onOpen}
              onNew={onNew}
            />
          ) : (
            <ListPage key={shown} job={job} page={shown} db={db} onNew={onNew} onOpen={onOpen} />
          )}
          {isClient && open && !editProfile && shown === 'portal' && (
            <>
              <button className="secondary-button client-edit" onClick={() => setEditProfile(true)}>
                Modifier mes informations
              </button>
              <Places profile={profile} />
            </>
          )}
          <footer className="content-footer">
            <span>VétoCare · Cabinet vétérinaire</span>
            {mode === 'mysql' && <span translate="no">{services?.database || 'MySQL'} ✓</span>}
          </footer>
        </div>
      </main>
      {modal?.type === 'edit' && (
        <Editor
          services={prices}
          key={modal.kind + String(modal.row ? keyOf(modal.kind, modal.row) : 'new')}
          db={view}
          kind={modal.kind}
          original={modal.row}
          extras={modal.extras}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
      {modal?.type === 'detail' && (
        <Detail
          onRemove={staff && (!user || user.admin) ? removeRecord : null}
          staff={staff}
          job={job}
          onText={user?.role === 'staff' && can(job, 'contact') ? sendText : null}
          messaging={services?.messaging}
          onMail={onMail}
          ops={visibleOps}
          db={view}
          selection={modal}
          onClose={() => setModal(null)}
          onNew={onNew}
          onEdit={(kind, row) => allowed(kind) && setModal({ type: 'edit', kind, row })}
        />
      )}
      {['settings', 'reminders'].includes(modal?.type) && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(null)
          }}
        >
          <div className="modal detail-modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <div>
                <div className="section-kicker">
                  <span /> VÉTOCARE
                </div>
                <h2>{modal.type === 'settings' ? 'Espace clinique' : 'Rappels à venir'}</h2>
              </div>
              <button className="icon-button" onClick={() => setModal(null)} aria-label="Fermer">
                <X size={19} />
              </button>
            </div>
            {modal.type === 'settings' ? (
              <>
                <div className="detail-list">
                  <div>
                    <span>Cabinet</span>
                    <strong>Cabinet de Safi</strong>
                  </div>
                  <div>
                    <span>Mode</span>
                    <strong>{mode === 'mysql' ? services?.database || 'MySQL' : 'Démonstration locale'}</strong>
                  </div>
                </div>
                {staff && (
                  <div className="modal-actions">
                    <button className="secondary-button" onClick={() => exportSQL(db)}>
                      <ArrowDownToLine size={16} /> Exporter les données SQL
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="reminder-list">
                  {reminders.map(r => (
                    <button key={r.id} className="reminder-item" onClick={() => onOpen(r.kind, r.row)}>
                      <span className={'reminder-icon ' + r.tone}>
                        <r.Icon size={19} />
                      </span>
                      <span className="reminder-copy">
                        <strong>{r.title}</strong>
                        <small>
                          {r.pet} · {formatDate(r.date)}
                        </small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                  {!reminders.length && <Empty text="Aucun rappel à venir." />}
                </div>
                <p className="form-hint">
                  Aperçu des dates d’envoi SMS. Aucun message n’est envoyé par cette démonstration.
                </p>
              </>
            )}
          </div>
        </div>
      )}
      {newcomer && staff && (
        <div className="newcomer" role="alert">
          <strong>Nouvelle inscription</strong>
          <span>
            {newcomer.prenom} {newcomer.nom} · {newcomer.city} · {formatPhone(newcomer.telephone, newcomer.country)}
          </span>
          <div>
            <button className="secondary-button" onClick={() => setNewcomer(null)}>
              Plus tard
            </button>
            <button
              className="primary-button"
              onClick={() => {
                setNewcomer(null)
                go('registrations')
              }}
            >
              Voir
            </button>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <BadgeCheck size={18} />
          {toast}
        </div>
      )}
    </div>
  )
}
