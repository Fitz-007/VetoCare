// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useState } from 'react'
import { Check, MapPin, Navigation, Trash2, X } from 'lucide-react'
import { CountrySelect } from './CountrySelect.jsx'
import { CityInput } from './CityInput.jsx'
import { Acceptance } from './Legal.jsx'
import { LEGAL_VERSION } from './legalText.js'
import { t } from './i18n/index.js'
import { country, countryOf, digitsLabel, toE164, typedPhone, formatNational, formatPhone } from './countries.js'
import { sortPlaces, mapsUrl } from './places.js'

export async function api(path, body) {
  const response = await fetch(
    '/clinic-api/' + path,
    body === undefined
      ? undefined
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  )
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Error(result.error || 'Opération impossible. Lancez l’application avec npm run dev.')
  return result
}

export function ProfileForm({ user, profile, onSaved, onCancel, onLogout }) {
  const [first, ...rest] = String(user?.name || '').split(' ')
  const [form, setForm] = useState(() => {
    const from = profile && countryOf(profile.telephone, profile.country)
    return profile
      ? {
          ...profile,
          dialCountry: from?.code || profile.country,
          phone: from ? profile.telephone.slice(1 + from.dial.length) : ''
        }
      : {
          prenom: first || '',
          nom: rest.join(' '),
          country: 'MA',
          dialCountry: 'MA',
          phone: '',
          city: '',
          address: '',
          whatsapp: true,
          sms: false
        }
  })
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [accept, setAccept] = useState(false)
  const set = key => e => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(f => {
      const next = {
        ...f,
        [key]: value,
        ...(key === 'country' && value !== f.country && { dialCountry: value, city: '' })
      }
      return { ...next, phone: typedPhone(next.phone, next.dialCountry) }
    })
  }
  const choose = key => value => set(key)({ target: { value } })
  const dial = country(form.dialCountry)
  // Après la mise en forme, le curseur reste après le même chiffre.
  const typePhone = e => {
    const input = e.target,
      before = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length,
      atEnd = input.selectionStart === input.value.length
    set('phone')(e)
    if (!atEnd)
      requestAnimationFrame(() => {
        let i = 0,
          n = 0
        while (i < input.value.length && n < before) if (/\d/.test(input.value[i++])) n++
        input.setSelectionRange(i, i)
      })
  }
  async function submit(e) {
    e.preventDefault()
    if (!toE164(form.phone, form.dialCountry)) {
      setError(dial.name + ' : le numéro doit avoir ' + digitsLabel(dial) + ' après +' + dial.dial + '.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onSaved((await api('profile', { ...form, accept: accept ? LEGAL_VERSION : undefined })).profile)
    } catch (x) {
      setError(x.message)
      setBusy(false)
    }
  }
  return (
    <form className="panel signup-form" onSubmit={submit}>
      <h2>{profile ? 'Mes informations' : 'Créer votre compte'}</h2>
      <p>{user?.email}</p>
      <div className="signup-grid">
        <label className="form-field">
          <span>Prénom</span>
          <input required maxLength={50} value={form.prenom} onChange={set('prenom')} autoComplete="given-name" />
        </label>
        <label className="form-field">
          <span>Nom</span>
          <input required maxLength={50} value={form.nom} onChange={set('nom')} autoComplete="family-name" />
        </label>
        <div className="form-field">
          <span>Pays</span>
          <CountrySelect label="Pays" value={form.country} onChange={choose('country')} />
        </div>
        <div className="form-field">
          <span>Ville</span>
          <CityInput country={form.country} value={form.city} onChange={city => setForm(f => ({ ...f, city }))} />
        </div>
        <div className="form-field signup-wide">
          <span>Téléphone</span>
          <span className="phone-field">
            <CountrySelect dial label="Indicatif" value={form.dialCountry} onChange={choose('dialCountry')} />
            <input
              aria-label="Numéro de téléphone"
              required
              type="tel"
              inputMode="numeric"
              value={formatNational(form.phone, form.dialCountry)}
              onChange={typePhone}
              placeholder={formatNational('612345678901234'.slice(0, dial.max), form.dialCountry)}
              autoComplete="tel-national"
            />
          </span>
          <small className="phone-hint">
            {toE164(form.phone, form.dialCountry)
              ? formatPhone(toE164(form.phone, form.dialCountry), form.dialCountry)
              : digitsLabel(dial) + ' après +' + dial.dial + (dial.keepsZero ? '' : ', le 0 du début est accepté')}
          </small>
        </div>
        <label className="form-field signup-wide">
          <span>Adresse (facultatif)</span>
          <input maxLength={100} value={form.address} onChange={set('address')} autoComplete="street-address" />
        </label>
      </div>
      <label className="signup-check">
        <input type="checkbox" checked={form.whatsapp} onChange={set('whatsapp')} /> Me prévenir de mes rendez-vous par
        WhatsApp
      </label>
      <label className="signup-check">
        <input type="checkbox" checked={form.sms} onChange={set('sms')} /> Me prévenir par SMS
      </label>
      {!profile && <Acceptance accepted={accept} onChange={setAccept} />}
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <div className="modal-actions">
        {onLogout && (
          <button type="button" className="secondary-button" onClick={onLogout}>
            Déconnexion
          </button>
        )}
        {onCancel && (
          <button type="button" className="secondary-button" onClick={onCancel}>
            Annuler
          </button>
        )}
        <button className="primary-button" disabled={busy}>
          {busy ? 'Envoi…' : profile ? 'Enregistrer' : 'Envoyer mon inscription'}
        </button>
      </div>
    </form>
  )
}

export function Places({ admin, profile }) {
  const [places, setPlaces] = useState(null),
    [error, setError] = useState('')
  const [code, setCode] = useState(profile?.country || ''),
    [position, setPosition] = useState(null)
  const [form, setForm] = useState({
    name: '',
    country: 'MA',
    city: '',
    address: '',
    phone: '',
    link: '',
    position: ''
  })
  useEffect(() => {
    api('places').then(
      r => setPlaces(r.places || []),
      e => {
        setError(e.message)
        setPlaces([])
      }
    )
  }, [])
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))
  const change = (path, body, done) =>
    api(path, body).then(
      r => {
        setPlaces(r.places)
        setError('')
        done?.()
      },
      e => setError(e.message)
    )
  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      p => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude })
        setError('')
      },
      () => setError('Position refusée : les adresses sont classées par ville.')
    )
  const inCountry = (places || []).filter(p => !code || p.country === code)
  const shown = sortPlaces(inCountry.length ? inCountry : places || [], {
    position,
    city: profile?.city,
    country: profile?.country
  })
  return (
    <section className="panel places">
      <div className="places-head">
        <div>
          <h3>{admin ? 'Adresses du cabinet' : 'Nos adresses près de chez vous'}</h3>
          <p>Cliquez sur une adresse pour l’ouvrir dans Google Maps.</p>
        </div>
        <div className="places-tools">
          <CountrySelect label="Pays" all="Tous les pays" value={code} onChange={setCode} />
          <button className="secondary-button" onClick={locate}>
            <Navigation size={15} /> Autour de moi
          </button>
        </div>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {code && places?.length > 0 && !inCountry.length && (
        <p className="places-empty">Aucune adresse dans ce pays. Voici toutes nos adresses.</p>
      )}
      <div className="place-list">
        {shown.map(p => (
          <div className="place" key={p.id}>
            <a href={mapsUrl(p)} target="_blank" rel="noreferrer">
              <MapPin size={18} />
              <span>
                <strong>{p.name}</strong>
                <small>{[p.address, p.city, country(p.country)?.name].filter(Boolean).join(', ')}</small>
                {p.phone && <small>{p.phone}</small>}
              </span>
              {p.km != null && <em>{p.km < 10 ? p.km.toFixed(1) : Math.round(p.km)} km</em>}
            </a>
            {admin && (
              <button
                className="icon-button"
                aria-label={'Supprimer ' + p.name}
                onClick={() =>
                  window.confirm(t('Supprimer') + ' ' + p.name + ' ?') && change('places/delete', { id: p.id })
                }
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      {places && !places.length && <p className="places-empty">Aucune adresse enregistrée pour le moment.</p>}
      {admin && (
        <form
          className="signup-grid place-form"
          onSubmit={e => {
            e.preventDefault()
            change('places', form, () =>
              setForm(f => ({ ...f, name: '', city: '', address: '', phone: '', link: '', position: '' }))
            )
          }}
        >
          <h4 className="signup-wide">Ajouter une adresse</h4>
          <label className="form-field">
            <span>Nom</span>
            <input required value={form.name} onChange={set('name')} />
          </label>
          <div className="form-field">
            <span>Pays</span>
            <CountrySelect
              label="Pays"
              value={form.country}
              onChange={value => setForm(f => ({ ...f, country: value, city: value === f.country ? f.city : '' }))}
            />
          </div>
          <div className="form-field">
            <span>Ville</span>
            <CityInput country={form.country} value={form.city} onChange={city => setForm(f => ({ ...f, city }))} />
          </div>
          <label className="form-field">
            <span>Adresse</span>
            <input value={form.address} onChange={set('address')} />
          </label>
          <label className="form-field">
            <span>Téléphone</span>
            <input value={form.phone} onChange={set('phone')} />
          </label>
          <label className="form-field">
            <span>Lien Google Maps</span>
            <input value={form.link} onChange={set('link')} placeholder="https://maps.app.goo.gl/…" />
          </label>
          <label className="form-field signup-wide">
            <span>Coordonnées (pour calculer la distance)</span>
            <input value={form.position} onChange={set('position')} placeholder="32.2994, -9.2372" />
          </label>
          <div className="modal-actions signup-wide">
            <button className="primary-button">Ajouter</button>
          </div>
        </form>
      )}
    </section>
  )
}

const status = {
  pending: ['En attente', 'orange'],
  approved: ['Validée', 'green'],
  rejected: ['Refusée', 'orange'],
  blocked: ['Bloquée', 'orange']
}
export function ClientHome({ profile, onEdit }) {
  return (
    <>
      <section className="panel client-status">
        <h3>Bonjour {profile.prenom},</h3>
        <p>
          {profile.status === 'blocked'
            ? 'Votre accès est bloqué. Contactez le cabinet.'
            : profile.status === 'rejected'
              ? 'Votre inscription n’a pas été acceptée. Vérifiez vos informations ou contactez le cabinet.'
              : 'Votre inscription est envoyée au cabinet. Votre espace s’ouvrira dès qu’elle sera validée.'}
        </p>
        {profile.status !== 'blocked' && (
          <button className="secondary-button" onClick={onEdit}>
            Modifier mes informations
          </button>
        )}
      </section>
      <Places profile={profile} />
    </>
  )
}

export function Registrations({ list, onDecide, onManage }) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(''),
    [edit, setEdit] = useState(null)
  const plain = v =>
    String(v)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const shown = list.filter(
    p =>
      (!filter || p.status === filter) &&
      plain([p.prenom, p.nom, p.email, p.telephone, p.city].join(' ')).includes(plain(query))
  )
  const set = key => e => setEdit(v => ({ ...v, [key]: e.target.value }))
  const save = async e => {
    e.preventDefault()
    if (await onManage(edit, { edit })) setEdit(null)
  }
  // Les actions qui coupent l’accès ou effacent demandent confirmation.
  const block = p =>
    window.confirm(t('Bloquer') + ' ' + p.prenom + ' ' + p.nom + ' ?') && onManage(p, { status: 'blocked' })
  const remove = p =>
    window.confirm(t('Supprimer') + ' ' + p.prenom + ' ' + p.nom + ' ?') && onManage(p, { remove: true })
  return (
    <section className="panel places">
      <div className="places-head">
        <div>
          <h3>Inscriptions des clients</h3>
          <p>Validez une demande pour créer le dossier propriétaire.</p>
        </div>
      </div>
      <div className="reg-filters">
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Rechercher…"
          aria-label="Rechercher"
        />
        <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Statut">
          <option value="">Tous les statuts</option>
          {Object.entries(status).map(([id, [label]]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="place-list">
        {shown.map(p => (
          <div className="place registration" key={p.email}>
            {edit?.email === p.email ? (
              <form className="reg-edit" onSubmit={save}>
                <div className="form-grid">
                  {[
                    ['prenom', 'Prénom'],
                    ['nom', 'Nom'],
                    ['telephone', 'Téléphone'],
                    ['city', 'Ville'],
                    ['address', 'Adresse']
                  ].map(([key, label]) => (
                    <label className="form-field" key={key}>
                      <span>{label}</span>
                      <input required={key !== 'address'} value={edit[key] || ''} onChange={set(key)} />
                    </label>
                  ))}
                </div>
                <div className="reg-actions">
                  <button type="button" className="secondary-button" onClick={() => setEdit(null)}>
                    Annuler
                  </button>
                  <button className="primary-button">
                    <Check size={15} /> Enregistrer
                  </button>
                </div>
              </form>
            ) : (
              <>
                <span>
                  <strong>
                    {p.prenom} {p.nom}{' '}
                    <span className={'badge ' + status[p.status][1]}>
                      <i />
                      {status[p.status][0]}
                    </span>
                  </strong>
                  <small>
                    {p.email} · {formatPhone(p.telephone, p.country)}
                  </small>
                  <small>{[p.address, p.city, country(p.country)?.name].filter(Boolean).join(', ')}</small>
                </span>
                <div className="reg-actions">
                  {['pending', 'rejected'].includes(p.status) && (
                    <button className="primary-button" onClick={() => onDecide(p, 'approved')}>
                      <Check size={15} /> Valider
                    </button>
                  )}
                  {p.status === 'pending' && (
                    <button className="secondary-button" onClick={() => onDecide(p, 'rejected')}>
                      <X size={15} /> Refuser
                    </button>
                  )}
                  <button className="secondary-button" onClick={() => setEdit(p)}>
                    Modifier
                  </button>
                  {p.status === 'blocked' ? (
                    <button className="secondary-button" onClick={() => onManage(p, { status: p.before || 'pending' })}>
                      Débloquer
                    </button>
                  ) : (
                    <button className="secondary-button" onClick={() => block(p)}>
                      Bloquer
                    </button>
                  )}
                  <a
                    className="secondary-button"
                    href={'https://wa.me/' + String(p.telephone).replace(/\D/g, '')}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                  <a
                    className="secondary-button"
                    href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(p.email)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    E-mail
                  </a>
                  <button className="secondary-button reg-delete" onClick={() => remove(p)}>
                    <Trash2 size={15} /> Supprimer
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      {!shown.length && <p className="places-empty">Aucune inscription pour le moment.</p>}
    </section>
  )
}
