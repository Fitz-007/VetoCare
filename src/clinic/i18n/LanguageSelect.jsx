// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { lang, languages, setLanguage } from './index.js'

// Liste maison : celle du navigateur ne peut pas être arrondie.
export function LanguageSelect({ className = '' }) {
  const [open, setOpen] = useState(false)
  const current = languages.find(l => l[0] === lang)[1]
  return (
    <div
      className={'lang-select ' + className}
      translate="no"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={e => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          setOpen(false)
        }
      }}
    >
      <button
        type="button"
        className="lang-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={'Language / Langue : ' + current}
        onClick={() => setOpen(o => !o)}
      >
        <Globe size={16} />
        <span>{current}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="lang-menu" role="listbox" aria-label="Language / Langue">
          {languages.map(([code, name]) => (
            <button
              type="button"
              role="option"
              aria-selected={code === lang}
              key={code}
              lang={code}
              onMouseDown={e => e.preventDefault()}
              onClick={() => (code === lang ? setOpen(false) : setLanguage(code))}
            >
              {name}
              {code === lang && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
