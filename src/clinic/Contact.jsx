// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useState } from 'react'
import { Check, Clock3, Mail, MapPin, MessageCircle, Phone, Trash2 } from 'lucide-react'
import { useClinicInfo } from './Legal.jsx'
import { api } from './Signup.jsx'
import { t, locale } from './i18n/index.js'

// Petit calcul demandé par le serveur avant l’envoi, pour freiner les envois automatisés.
async function solve() {
  const { challenge, bits } = await api('challenge')
  for (let nonce = 0; ; nonce++) {
    const hash = new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(challenge + ':' + nonce))
    )
    let zeros = 0
    for (const byte of hash) {
      if (byte) {
        zeros += Math.clz32(byte) - 24
        break
      }
      zeros += 8
    }
    if (zeros >= bits) return { challenge, nonce }
  }
}

export function ContactPage({ user, inbox }) {
  const info = useClinicInfo()
  const empty = {
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    subject: '',
    message: '',
    consent: false
  }
  const [form, setForm] = useState(empty),
    [state, setState] = useState(''),
    [error, setError] = useState(''),
    [messages, setMessages] = useState([])
  const set = key => e => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(f => ({ ...f, [key]: value }))
  }
  const load = () =>
    api('messages')
      .then(r => setMessages(r.messages || []))
      .catch(err => setError(err.message))
  useEffect(() => {
    if (inbox) load()
  }, [inbox])
  const submit = async e => {
    e.preventDefault()
    setError('')
    setState('busy')
    try {
      await api('contact', { ...form, ...(await solve()) })
      setState('sent')
      setForm(empty)
      if (inbox) load()
    } catch (err) {
      setError(err.message)
      setState('')
    }
  }
  const act = (path, id) =>
    api(path, { id })
      .then(r => setMessages(r.messages))
      .catch(err => setError(err.message))
  const rows = [
    [MapPin, 'Adresse', info.address],
    [Phone, 'Téléphone', info.phone, info.phone && 'tel:' + info.phone.replace(/\s/g, '')],
    [MessageCircle, 'WhatsApp', info.phone, info.phone && 'https://wa.me/' + info.phone.replace(/\D/g, '')],
    [Mail, 'E-mail', info.email, info.email && 'mailto:' + info.email],
    [Clock3, 'Horaires', info.hours]
  ]
  return (
    <div className="contact">
      <section className="panel contact-info">
        <h3>Nous contacter</h3>
        <p>En cas d’urgence, téléphonez : les messages ne sont pas lus en continu.</p>
        {rows.map(([Icon, label, value, href]) => (
          <div key={label}>
            <Icon size={18} />
            <span>
              <small>{label}</small>
              {href ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {value}
                </a>
              ) : (
                <strong>{value}</strong>
              )}
            </span>
          </div>
        ))}
      </section>
      <form className="panel contact-form signup-grid" onSubmit={submit}>
        <h3 className="signup-wide">Écrire au cabinet</h3>
        <label className="form-field">
          <span>Nom</span>
          <input required maxLength={80} value={form.name} onChange={set('name')} />
        </label>
        <label className="form-field">
          <span>E-mail</span>
          <input required type="email" maxLength={120} value={form.email} onChange={set('email')} />
        </label>
        <label className="form-field">
          <span>Téléphone (facultatif)</span>
          <input maxLength={30} value={form.phone} onChange={set('phone')} />
        </label>
        <label className="form-field">
          <span>Sujet</span>
          <input required maxLength={120} value={form.subject} onChange={set('subject')} />
        </label>
        <label className="form-field signup-wide">
          <span>Message</span>
          <textarea required rows={5} maxLength={2000} value={form.message} onChange={set('message')} />
        </label>
        <label className="signup-check signup-wide">
          <input type="checkbox" required checked={form.consent} onChange={set('consent')} /> J’accepte que ces
          informations servent à répondre à ma demande.
        </label>
        {error && (
          <div className="form-error signup-wide" role="alert">
            {error}
          </div>
        )}
        {state === 'sent' && (
          <div className="contact-sent signup-wide" role="status">
            <Check size={16} strokeWidth={3} /> Message envoyé au cabinet.
          </div>
        )}
        <div className="modal-actions signup-wide">
          <button className="primary-button" disabled={state === 'busy'}>
            Envoyer
          </button>
        </div>
      </form>
      {inbox && (
        <section className="panel places contact-inbox">
          <div className="places-head">
            <div>
              <h3>Messages reçus</h3>
              <p>{messages.filter(m => !m.done).length} à traiter</p>
            </div>
          </div>
          <div className="place-list">
            {messages.map(m => (
              <div className={'place registration' + (m.done ? ' is-done' : '')} key={m.id}>
                <span>
                  <strong translate="no">{m.subject}</strong>
                  <small>
                    {m.name} ·{' '}
                    <a href={'mailto:' + m.email + '?subject=' + encodeURIComponent('Re : ' + m.subject)}>{m.email}</a>
                    {m.phone && ' · ' + m.phone} · {new Date(m.at).toLocaleString(locale)}
                  </small>
                  <p translate="no">{m.message}</p>
                </span>
                {!m.done && (
                  <button className="secondary-button" onClick={() => act('messages/done', m.id)}>
                    <Check size={15} /> Traité
                  </button>
                )}
                <button
                  className="icon-button"
                  aria-label="Supprimer le message"
                  onClick={() => window.confirm(t('Supprimer ce message ?')) && act('messages/delete', m.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          {!messages.length && <p className="places-empty">Aucun message.</p>}
        </section>
      )}
    </div>
  )
}
