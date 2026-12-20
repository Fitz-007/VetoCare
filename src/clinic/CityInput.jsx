// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useMemo, useState } from 'react'

const cache = new Map()
const load = code => {
  if (!cache.has(code))
    cache.set(
      code,
      fetch('/clinic-api/cities?country=' + code)
        .then(r => (r.ok ? r.json() : Promise.reject()))
        .then(r => r.cities || [])
        .catch(() => {
          cache.delete(code)
          return []
        })
    )
  return cache.get(code)
}
const plain = v =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// Liste des villes du pays, filtrée pendant la saisie. Une ville absente reste saisie telle quelle.
export function CityInput({ country, value, onChange }) {
  const [cities, setCities] = useState([]),
    [open, setOpen] = useState(false),
    [typed, setTyped] = useState(false),
    [limit, setLimit] = useState(100)
  useEffect(() => {
    let live = true
    setCities([])
    load(country).then(list => live && setCities(list))
    return () => {
      live = false
    }
  }, [country])
  const index = useMemo(() => cities.map(name => [name, plain(name)]), [cities])
  const query = typed ? plain(value.trim()) : ''
  // Les noms qui commencent par la saisie passent avant ceux qui la contiennent.
  const found = useMemo(
    () =>
      query
        ? [
            ...index.filter(c => c[1].startsWith(query)),
            ...index.filter(c => !c[1].startsWith(query) && c[1].includes(query))
          ]
        : index,
    [index, query]
  )
  const pick = name => {
    onChange(name)
    setOpen(false)
    setTyped(false)
  }
  const show = () => {
    setOpen(true)
    setLimit(100)
  }
  return (
    <div
      className="city-input"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <input
        required
        maxLength={60}
        aria-label="Ville"
        role="combobox"
        aria-expanded={open}
        autoComplete="off"
        value={value}
        placeholder="Choisir ou écrire"
        onFocus={() => {
          setTyped(false)
          show()
        }}
        onClick={show}
        onChange={e => {
          onChange(e.target.value)
          setTyped(true)
          show()
        }}
        onKeyDown={e => {
          if (e.key === 'Escape' && open) {
            e.stopPropagation()
            setOpen(false)
          }
          if (e.key === 'Enter' && open) {
            e.preventDefault()
            if (query && found[0]) pick(found[0][0])
            else setOpen(false)
          }
          if (e.key === 'Tab') setOpen(false)
        }}
      />
      {open && cities.length > 0 && (
        <div className="country-menu" tabIndex={-1}>
          <div
            role="listbox"
            aria-label="Villes"
            onScroll={e => {
              const el = e.currentTarget
              if (el.scrollTop + el.clientHeight > el.scrollHeight - 60) setLimit(n => n + 100)
            }}
          >
            {found.slice(0, limit).map(([name]) => (
              <button
                type="button"
                role="option"
                aria-selected={name === value}
                key={name}
                onMouseDown={e => e.preventDefault()}
                onClick={() => pick(name)}
              >
                <span>{name}</span>
              </button>
            ))}
          </div>
          {!found.length && (
            <p className="city-free">Aucune ville trouvée : « {value} » sera enregistrée telle quelle.</p>
          )}
        </div>
      )}
    </div>
  )
}
