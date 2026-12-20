// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Facture PDF VétoCare, composée avec XeLaTeX (MiKTeX ou TeX Live doit être installé).
import { execFile } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const special = { '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' }
// Toute donnée saisie passe par ici : aucune commande LaTeX ne peut être injectée.
export const tex = (value, max = 60) =>
  [
    ...String(value ?? '')
      .replace(/\s+/g, ' ')
      .trim()
  ]
    .slice(0, max)
    .map(c => special[c] || ('{}&%$#_'.includes(c) ? '\\' + c : c))
    .join('')

const amount = v => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : 0)
export const dh = v =>
  amount(v)
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '~') + ' DH'
const day = v => {
  const d = new Date(String(v || '').slice(0, 10) + 'T12:00:00Z')
  return Number.isNaN(d.getTime())
    ? '—'
    : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
}

export function invoiceSource(data, clinic = process.env) {
  const lines = (Array.isArray(data?.lines) ? data.lines : []).slice(0, 14)
  if (!data?.number || !lines.length) throw Error('Facture incomplète.')
  const total = amount(lines.reduce((s, l) => s + amount(l.amount), 0))
  const paid = Math.min(total, Math.max(0, amount(data.paid)))
  const status = paid >= total && total > 0 ? 'Réglée' : paid > 0 ? 'Partiellement réglée' : 'Non réglée'
  const due = new Date(String(data.date || '').slice(0, 10) + 'T12:00:00Z')
  due.setUTCDate(due.getUTCDate() + 7)
  const client = data.client || {},
    patient = data.patient || {}

  // Coordonnées reprises du modèle : 1 unité = 210 mm / 1568, origine en haut à gauche.
  const unit = 210 / 1568
  const extra = Math.max(0, lines.length - 2) * 72
  const height = Math.max(297, (2196 + extra) * unit)
  const out = []
  const font = (size, style = '') =>
    `\\fontsize{${(size * 0.3815).toFixed(2)}bp}{${(size * 0.48).toFixed(2)}bp}\\selectfont${style}`
  const text = (x, y, size, content, { color = 'ink', style = '', anchor = 'base west', width } = {}) =>
    out.push(
      `\\node[anchor=${anchor},inner sep=0pt,text=${color}${width ? `,text width=${(width * unit).toFixed(1)}mm` : ''}] at (${x},${y}) {${font(size, style)} ${content}};`
    )
  const right = (x, y, size, content, o = {}) => text(x, y, size, content, { ...o, anchor: 'base east' })
  const rule = (y, color, w) =>
    out.push(`\\draw[${color},line width=${(w * unit).toFixed(2)}mm] (131,${y}) -- (1437,${y});`)
  const box = (x1, y1, x2, y2, options, r = 22) =>
    out.push(`\\path[${options},rounded corners=${(r * unit).toFixed(1)}mm] (${x1},${y1}) rectangle (${x2},${y2});`)
  const bold = '\\bfseries',
    semi = '\\semi',
    serif = '\\serif'

  out.push('\\fill[bar] (0,0) rectangle (1568,17);')
  out.push(
    '\\node[anchor=north west,inner sep=0pt] at (131,128) {\\includegraphics[width=' +
      (166 * unit).toFixed(1) +
      'mm]{logo.png}};'
  )
  out.push(
    `\\node[anchor=base west,inner sep=0pt,text=green] at (330,233) {\\scalebox{0.87}[1]{${font(104, serif + bold)} VétoCare.}};`
  )
  text(333, 284, 33, 'CABINET VÉTÉRINAIRE DE SAFI', { color: 'gold' })
  box(1267, 131, 1437, 190, 'fill=beige', 30)
  text(1352, 171, 32, 'Facture', { color: 'gold', anchor: 'base' })
  right(1437, 239, 29, tex(clinic.CLINIC_ADDRESS || ''))
  right(1437, 276, 29, tex(clinic.CLINIC_PHONE || ''))
  right(1437, 313, 29, tex(clinic.CLINIC_EMAIL || ''))
  rule(381, 'gold', 2.6)

  text(131, 535, 30, 'DOCUMENT DE FACTURATION', { color: 'teal', style: semi })
  text(128, 636, 98, 'Facture', { color: 'green', style: serif })
  ;[
    ['N° de facture :', tex(data.number, 20)],
    ['Date d’émission :', day(data.date)],
    ['Échéance :', day(Number.isNaN(due.getTime()) ? '' : due.toISOString())]
  ].forEach(([label, value], i) => {
    right(1437, 462 + i * 101, 29, label)
    right(1437, 503 + i * 101, 32, value, { style: bold })
  })

  box(131, 764, 1437, 1010, 'fill=panel,draw=sand,line width=0.35mm')
  // Icônes personne et patte dessinées, sans police supplémentaire.
  out.push(
    '\\fill[teal] (185,812) circle[radius=1.15mm]; \\fill[teal,rounded corners=0.9mm] (173,835) -- (173,830) to[out=90,in=90] (197,830) -- (197,835) -- cycle;'
  )
  text(217, 832, 30, 'FACTURÉ À', { color: 'teal', style: semi })
  text(170, 885, 33, tex(client.name, 45), { style: bold })
  text(170, 927, 29, tex(client.city, 45))
  out.push(
    '\\fill[teal] (821,828) ellipse[x radius=1.3mm,y radius=1mm];' +
      [
        [808, 819],
        [815, 810],
        [827, 810],
        [834, 819]
      ]
        .map(([x, y]) => `\\fill[teal] (${x},${y}) ellipse[x radius=0.55mm,y radius=0.65mm];`)
        .join('')
  )
  text(852, 832, 30, 'FICHE PATIENT', { color: 'teal', style: semi })
  text(805, 885, 33, `\\textbf{${tex(patient.name, 30)}}~~·~~${tex(patient.species, 25)}`)
  text(805, 927, 29, tex(patient.vet, 45))
  text(805, 964, 29, 'Consultation du ' + day(patient.date))

  text(131, 1087, 29, 'Motif / diagnostic')
  text(131, 1129, 32, tex(data.diagnosis, 150) || '—', { style: bold, width: 1306 })

  text(131, 1213, 30, 'PRESTATIONS', { color: 'teal', style: semi })
  rule(1241, 'deep', 2.6)
  text(131, 1289, 32, 'Désignation', { style: bold })
  right(1017, 1289, 32, 'Qté', { style: bold })
  right(1251, 1289, 32, 'Prix unitaire', { style: bold })
  right(1437, 1289, 32, 'Montant', { style: bold })
  rule(1313, 'deep', 2.6)
  lines.forEach((l, i) => {
    const y = 1360 + i * 72
    text(131, y, 32, tex(l.label, 55))
    right(1017, y, 32, '1')
    right(1251, y, 32, dh(l.amount))
    right(1437, y, 32, dh(l.amount))
    if (i < lines.length - 1) rule(y + 25, 'line', 2)
  })
  const end = 1360 + (lines.length - 1) * 72 + 24
  rule(end, 'deep', 2.6)

  text(131, end + 106, 29, 'Sous-total :')
  text(131, end + 147, 32, dh(total), { style: bold })
  box(917, end + 40, 1437, end + 198, 'fill=total')
  text(950, end + 94, 30, 'TOTAL FACTURE', { color: 'white', style: semi })
  text(950, end + 164, 70, dh(total), { color: 'white', style: bold })
  rule(end + 236, 'line', 2)

  text(131, end + 300, 30, 'RÈGLEMENT', { color: 'teal', style: semi })
  text(131, end + 363, 29, 'Statut')
  box(131, end + 381, status.length > 12 ? 480 : 323, end + 433, 'fill=beige', 10)
  text(147, end + 418, 32, status, { style: bold })
  text(581, end + 363, 29, 'Montant payé')
  text(581, end + 415, 32, dh(paid), { style: bold })
  text(1031, end + 363, 29, 'Solde restant')
  text(1031, end + 415, 32, dh(total - paid), { style: bold })

  text(131, end + 510, 32, 'Merci de votre confiance.')
  text(131, end + 575, 32, 'À bientôt,')
  text(131, end + 617, 32, '\\itshape L’équipe VétoCare')
  rule(end + 660, 'line', 2)
  text(131, end + 715, 29, 'Ce document concerne le suivi et la facturation de votre animal au cabinet VétoCare.')

  const colors = {
    page: 'F8F7F3',
    bar: '15422B',
    green: '123D29',
    gold: 'A58750',
    beige: 'EFE4D0',
    teal: '1B5B4C',
    deep: '24574A',
    total: '1C6456',
    panel: 'F2F4EE',
    sand: 'E3D9C0',
    line: 'CDD6CF',
    ink: '1B1B1B'
  }
  return `\\documentclass{article}
\\usepackage[paperwidth=210mm,paperheight=${height.toFixed(1)}mm,margin=0pt]{geometry}
\\usepackage{fontspec,xcolor,graphicx,tikz}
\\setmainfont{Segoe UI}
\\newfontfamily\\semi{Segoe UI Semibold}
\\newfontfamily\\serif{Georgia}
${Object.entries(colors)
  .map(([name, hex]) => `\\definecolor{${name}}{HTML}{${hex}}`)
  .join('\n')}
\\pagestyle{empty}
\\parindent=0pt
\\begin{document}\\special{pdf:docinfo << /Author (Mohammed Talbani) /Creator (VetoCare, copyright 2026 Mohammed Talbani) >>}
\\pagecolor{page}
\\begin{tikzpicture}[remember picture,overlay,shift={(current page.north west)},x=${unit.toFixed(6)}mm,y=-${unit.toFixed(6)}mm]
${out.join('\n')}
\\end{tikzpicture}
\\end{document}
`
}

// format 'png' : la même facture en image, pour l'affichage dans l'application.
export async function invoicePdf(data, format = 'pdf') {
  const source = invoiceSource(data)
  const folder = await mkdtemp(join(tmpdir(), 'vetocare-facture-'))
  try {
    await copyFile(fileURLToPath(new URL('./email-assets/invoice-logo.png', import.meta.url)), join(folder, 'logo.png'))
    await writeFile(join(folder, 'facture.tex'), source, 'utf8')
    const run = () =>
      new Promise((resolve, reject) =>
        execFile(
          process.env.XELATEX || 'xelatex',
          ['-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', 'facture.tex'],
          { cwd: folder, timeout: 90000 },
          error =>
            error
              ? reject(
                  Error(
                    error.code === 'ENOENT'
                      ? 'XeLaTeX est introuvable sur cet ordinateur.'
                      : 'La facture PDF n’a pas pu être composée.'
                  )
                )
              : resolve()
        )
      )
    // Deux passes : la première mémorise la position de la page.
    await run()
    await run()
    if (format === 'png')
      await new Promise((resolve, reject) =>
        execFile(
          process.env.PDFTOPPM || 'pdftoppm',
          ['-r', '150', '-png', '-singlefile', 'facture.pdf', 'facture'],
          { cwd: folder, timeout: 60000 },
          error => (error ? reject(Error('L’aperçu de la facture n’a pas pu être créé.')) : resolve())
        )
      )
    return await readFile(join(folder, 'facture.' + format))
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {})
  }
}
