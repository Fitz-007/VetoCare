// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { categories } from './services.js'
import { money } from './model.js'
import { api } from './Signup.jsx'
import { t } from './i18n/index.js'

export function useServices() {
  const [services, setServices] = useState([])
  useEffect(() => {
    api('services')
      .then(r => setServices(r.services || []))
      .catch(() => {})
  }, [])
  return [services, setServices]
}

export function Services({ services, onChange, admin }) {
  const [query, setQuery] = useState(''),
    [draft, setDraft] = useState({}),
    [error, setError] = useState('')
  const [added, setAdded] = useState({ name: '', category: categories[0], price: '' })
  const plain = v =>
    String(v)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const send = (body, done) =>
    api('services', body)
      .then(r => {
        onChange(r.services)
        setError('')
        done?.()
      })
      .catch(e => setError(e.message))
  const found = services.filter(s => plain(s.name + ' ' + t(s.name)).includes(plain(query)))
  return (
    <section className="panel places">
      <div className="places-head">
        <div>
          <h3>Tarifs des services</h3>
          <p>Prix indicatifs en dirhams. Un devis est proposé avant tout acte coûteux.</p>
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
      </div>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {categories.map(category => {
        const list = found.filter(s => s.category === category)
        return (
          list.length > 0 && (
            <div className="price-group" key={category}>
              <h4>{category}</h4>
              {list.map(s => {
                const value = draft[s.id] ?? s.price,
                  changed = String(value) !== String(s.price)
                return (
                  <div className="price-row" key={s.id}>
                    <span>{s.name}</span>
                    {admin ? (
                      <form
                        onSubmit={e => {
                          e.preventDefault()
                          send({ save: { ...s, price: value } }, () =>
                            setDraft(d => {
                              const n = { ...d }
                              delete n[s.id]
                              return n
                            })
                          )
                        }}
                      >
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={value}
                          onChange={e => setDraft(d => ({ ...d, [s.id]: e.target.value }))}
                          aria-label={t('Prix (DH)') + ' · ' + t(s.name)}
                        />
                        <small>DH</small>
                        <button
                          className="icon-button"
                          disabled={!changed}
                          aria-label="Enregistrer"
                          title="Enregistrer"
                        >
                          <Check size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-button reg-delete"
                          aria-label="Supprimer"
                          title="Supprimer"
                          onClick={() =>
                            window.confirm(t('Supprimer') + ' ' + t(s.name) + ' ?') && send({ remove: s.id })
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </form>
                    ) : (
                      <strong translate="no">{money(s.price)}</strong>
                    )}
                  </div>
                )
              })}
            </div>
          )
        )
      })}
      {!found.length && <p className="places-empty">Aucun service trouvé.</p>}
      {admin && (
        <form
          className="signup-grid place-form"
          onSubmit={e => {
            e.preventDefault()
            send({ save: added }, () => setAdded(a => ({ ...a, name: '', price: '' })))
          }}
        >
          <label className="form-field">
            <span>Nom du service</span>
            <input
              required
              maxLength={80}
              value={added.name}
              onChange={e => setAdded({ ...added, name: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span>Catégorie</span>
            <select value={added.category} onChange={e => setAdded({ ...added, category: e.target.value })}>
              {categories.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Prix (DH)</span>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={added.price}
              onChange={e => setAdded({ ...added, price: e.target.value })}
            />
          </label>
          <div className="modal-actions signup-wide">
            <button className="primary-button">
              <Plus size={16} /> Ajouter le service
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
