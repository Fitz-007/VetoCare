// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { jobs } from './roles.js'
import { api } from './Signup.jsx'
import { t } from './i18n/index.js'

export function Team() {
  const [team, setTeam] = useState([]),
    [email, setEmail] = useState(''),
    [job, setJob] = useState('veterinarian'),
    [error, setError] = useState('')
  const change = (path, body, done) =>
    api(path, body)
      .then(r => {
        setTeam(r.team)
        setError('')
        done?.()
      })
      .catch(e => setError(e.message))
  useEffect(() => {
    api('team')
      .then(r => setTeam(r.team || []))
      .catch(e => setError(e.message))
  }, [])
  return (
    <>
      <section className="panel places">
        <div className="places-head">
          <div>
            <h3>Équipe du cabinet</h3>
            <p>Chaque personne se connecte avec son adresse Google et reçoit les droits de son rôle.</p>
          </div>
        </div>
        {error && <div className="error-banner">{error}</div>}
        <div className="place-list">
          {team.map(m => (
            <div className="place registration" key={m.email}>
              <span>
                <strong>{m.email}</strong>
                <small>
                  {jobs[m.job]?.label}
                  {m.fixed && ' · défini dans le fichier .env'}
                </small>
              </span>
              {!m.fixed && (
                <button
                  className="icon-button"
                  aria-label={'Retirer ' + m.email}
                  onClick={() =>
                    window.confirm(t('Supprimer') + ' ' + m.email + ' ?') && change('team/delete', { email: m.email })
                  }
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
        <form
          className="signup-grid place-form"
          onSubmit={e => {
            e.preventDefault()
            change('team', { email, job }, () => setEmail(''))
          }}
        >
          <label className="form-field">
            <span>Adresse Google</span>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Rôle</span>
            <select value={job} onChange={e => setJob(e.target.value)}>
              {Object.entries(jobs).map(([id, j]) => (
                <option key={id} value={id}>
                  {j.label}
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions signup-wide">
            <button className="primary-button">Ajouter ou modifier</button>
          </div>
        </form>
      </section>
      <section className="panel places">
        <div className="places-head">
          <div>
            <h3>Rôles et responsabilités</h3>
          </div>
        </div>
        <div className="place-list">
          {Object.entries(jobs).map(([id, j]) => (
            <div className="place registration" key={id}>
              <span>
                <strong>
                  {j.label}{' '}
                  <span className="badge green">
                    <i />
                    {j.group}
                  </span>
                </strong>
                <small>{j.duties}</small>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
