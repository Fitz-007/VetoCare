// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useEffect, useRef, useState } from 'react'
import 'flag-icons/css/flag-icons.min.css'
import { lang } from './i18n/index.js'
const regions = lang === 'fr' ? null : new Intl.DisplayNames([lang], { type: 'region' })
const nameOf = c => regions?.of(c.code) || c.name
import { ChevronDown } from 'lucide-react'
import { countries, country } from './countries.js'

const Flag = ({ code }) => <span className={'fi fi-' + code.toLowerCase()} aria-hidden="true" />
const plain = v =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// Liste des pays avec drapeau : la liste <select> du navigateur ne sait pas afficher d'image.
export function CountrySelect({ value, onChange, dial, all, label }) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('')
  const box = useRef(null)
  const selected = country(value)
  useEffect(() => {
    if (!open) return
    const outside = e => {
      if (!box.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  const found = countries.filter(c => plain(nameOf(c) + ' ' + c.name + ' +' + c.dial).includes(plain(query.trim())))
  const options = all && !query ? [{ code: '', name: all }, ...found] : found
  const pick = code => {
    onChange(code)
    setOpen(false)
    box.current.querySelector('button').focus()
  }
  return (
    <div
      className={'country-select' + (dial ? ' is-dial' : '')}
      ref={box}
      onKeyDown={e => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          setOpen(false)
        }
      }}
    >
      <button
        type="button"
        className="country-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label + ' : ' + (selected?.name || all)}
        onClick={() => {
          setOpen(!open)
          setQuery('')
        }}
      >
        {selected && <Flag code={selected.code} />}
        <span>{selected ? (dial ? '+' + selected.dial : selected.name) : all}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="country-menu">
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher un pays"
            aria-label="Rechercher un pays"
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (options[0]) pick(options[0].code)
              }
            }}
          />
          <div role="listbox" aria-label={label}>
            {options.map(c => (
              <button
                type="button"
                role="option"
                aria-selected={c.code === value}
                key={c.code}
                onClick={() => pick(c.code)}
              >
                {c.code && <Flag code={c.code} />}
                <span>{nameOf(c)}</span>
                {dial && <small>+{c.dial}</small>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
