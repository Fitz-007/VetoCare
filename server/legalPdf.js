// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Documents juridiques en PDF, composés avec XeLaTeX. La mise en page se règle dans legalSource().
import { execFile } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { legalDocuments, translations, LEGAL_VERSION } from '../src/clinic/legalText.js'
import { tex } from './invoice.js'

const french = {
  kind: 'DOCUMENT JURIDIQUE',
  form: 'FORMULAIRE À SIGNER',
  dossier: 'DOSSIER COMPLET',
  docs: 'Documents juridiques',
  clinic: 'Cabinet vétérinaire de Safi',
  version: 'Version du',
  madeAt: ['Fait à', ', le'],
  owner: 'Signature du propriétaire',
  ownerNote: 'précédée de « lu et approuvé »',
  vet: 'Signature du vétérinaire',
  vetNote: 'et cachet du cabinet'
}
// Polices Windows capables d’écrire chaque alphabet.
const script = {
  hi: { main: '[Script=Devanagari]{Nirmala UI}' },
  ar: { main: '[Script=Arabic]{Segoe UI}', after: '\\newfontfamily\\latin{Segoe UI}\n\\usepackage{bidi}\n\\setRTL' },
  zh: { main: '{Segoe UI}', cjk: 'Microsoft YaHei' },
  ja: { main: '{Segoe UI}', cjk: 'Yu Gothic' },
  ko: { main: '{Malgun Gothic}' }
}
const locales = {
  fr: 'fr-FR',
  en: 'en-GB',
  zh: 'zh-CN',
  hi: 'hi-IN',
  es: 'es-ES',
  ar: 'ar-MA',
  ru: 'ru-RU',
  de: 'de-DE',
  ja: 'ja-JP',
  ko: 'ko-KR'
}

// Échappement, puis typographie (espaces insécables en français, sens de lecture en arabe).
function typeset(lang) {
  return value => {
    let out = tex(value, 4000)
    if (lang === 'fr') out = out.replace(/ ([:;?!»])/g, '~$1').replace(/« /g, '«~')
    out = out.replace(/(\d+)-(\d+)/g, '\\mbox{$1-$2}').replace(/~: \.$/, '~:')
    // Les mots latins et les numéros restent de gauche à droite dans une phrase arabe.
    if (lang === 'ar')
      out = out.replace(
        /(?:\+|\\mbox\{)?[A-Za-zÀ-ÿ0-9](?:[A-Za-zÀ-ÿ0-9@.+\-\\_ {}]*[A-Za-zÀ-ÿ0-9}])?/g,
        run => '\\LR{\\latin ' + run + '}'
      )
    return out
  }
}

function body(doc, ui, line) {
  // Les « ____ » des formulaires deviennent de vrais traits qui remplissent la ligne.
  const field = value => value.split(/_{3,}/).map(line).join('\\hrulefill{}')
  const out = []
  for (const [heading, parts] of doc.sections) {
    if (!parts.length) continue
    out.push(`\\heading{${line(heading)}}`)
    for (const part of parts) {
      if (Array.isArray(part))
        out.push('\\begin{itemize}', ...part.map(item => '\\item ' + line(item)), '\\end{itemize}')
      else if (doc.sign && part.includes('___')) out.push(`\\fillline{${field(part)}}`)
      else out.push(line(part) + '\\par')
    }
  }
  if (doc.sign)
    out.push(`\\Needspace{52mm}\\vspace{6mm}\\fillline{${line(ui.madeAt[0])} \\hrulefill{}${line(ui.madeAt[1])} \\hrulefill{}}\\vspace{4mm}
\\signbox{${line(ui.owner)}}{${line(ui.ownerNote)}}\\hfill\\signbox{${line(ui.vet)}}{${line(ui.vetNote)}}\\par`)
  return out.join('\n')
}

export function legalSource(id, info = {}, lang = 'fr') {
  if (!translations[lang]) lang = 'fr'
  const ui = translations[lang]?.ui || french,
    line = typeset(lang),
    font = script[lang] || {}
  const all = legalDocuments(info, lang)
  const docs = id === 'all' ? all : all.filter(d => d.id === id)
  if (!docs.length) throw Error('Document inconnu.')
  const contact = [info.address, info.phone, info.email].filter(Boolean).map(line).join('\\\\')
  const version = new Intl.DateTimeFormat(locales[lang] + '-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(LEGAL_VERSION + 'T12:00:00Z'))
  // Le dossier complet s’ouvre sur un sommaire cliquable.
  const contents =
    docs.length < 2
      ? ''
      : `\\masthead
\\eyebrow{${line(ui.dossier)}}\\doctitle{${line(ui.docs)}}
\\vspace{4mm}
${docs.map((d, i) => `\\hyperlink{${d.id}}{\\makebox[10mm][l]{\\color{gold}\\bfseries 0${i + 1}}\\color{ink}${line(d.title)}}\\dotfill\\pageref{page:${d.id}}\\par\\vspace{4mm}`).join('\n')}
\\clearpage`
  return `\\documentclass[10pt]{article}
\\usepackage[a4paper,left=20mm,right=20mm,top=18mm,bottom=22mm,footskip=11mm]{geometry}
\\usepackage{fontspec,xcolor,graphicx,tikz,fancyhdr,enumitem,needspace,lastpage}
\\usepackage[hidelinks]{hyperref}
\\setmainfont${font.main || '{Segoe UI}'}
${font.cjk ? `\\usepackage{xeCJK}\\setCJKmainfont{${font.cjk}}` : ''}
${['fr', 'en', 'es', 'de', 'ru'].includes(lang) ? '\\newfontfamily\\serif{Georgia}' : '\\newcommand{\\serif}{}'}
\\definecolor{bar}{HTML}{15422B}\\definecolor{green}{HTML}{123D29}\\definecolor{gold}{HTML}{A58750}
\\definecolor{teal}{HTML}{1B5B4C}\\definecolor{ink}{HTML}{232826}\\definecolor{muted}{HTML}{6B756F}\\definecolor{panel}{HTML}{F2F4EE}
\\color{ink}
\\linespread{1.08}\\frenchspacing
\\setlength{\\parindent}{0pt}\\setlength{\\parskip}{1.4mm}
\\hyphenpenalty=10000 \\exhyphenpenalty=10000 \\emergencystretch=3em
\\widowpenalty=10000 \\clubpenalty=10000
\\setlist[itemize]{leftmargin=6mm,itemsep=0.6mm,topsep=0.5mm,parsep=0pt,label={\\color{gold}\\raisebox{0.25ex}{\\rule{1.3mm}{1.3mm}}}}
\\pagestyle{fancy}\\fancyhf{}
\\renewcommand{\\headrulewidth}{0pt}\\renewcommand{\\footrulewidth}{0.4pt}
\\fancyfoot[L]{\\footnotesize\\color{muted}VétoCare · ${line(ui.clinic)} · ${line(ui.version)} ${line(version)}}
\\fancyfoot[R]{\\footnotesize\\color{muted}\\LR{\\thepage\\ / \\pageref{LastPage}}}
\\newcommand{\\masthead}{\\thispagestyle{fancy}%
\\begin{tikzpicture}[remember picture,overlay]\\fill[bar] (current page.north west) rectangle ([yshift=-3mm]current page.north east);\\end{tikzpicture}%
\\noindent\\begin{minipage}{0.6\\linewidth}\\raisebox{-4mm}{\\includegraphics[width=15mm]{logo.png}}\\hspace{3mm}\\begin{minipage}[b]{70mm}{\\serif\\bfseries\\fontsize{21}{23}\\selectfont\\color{green}VétoCare.}\\\\[-0.5mm]{\\fontsize{7.5}{9}\\selectfont\\color{gold}${line(ui.clinic.toUpperCase())}}\\end{minipage}\\end{minipage}%
\\hfill\\begin{minipage}{0.38\\linewidth}\\raggedleft\\footnotesize\\color{muted}${contact}\\end{minipage}\\par
\\vspace{3mm}{\\color{gold}\\rule{\\linewidth}{0.7pt}}\\par\\vspace{3mm}}
\\newcommand{\\eyebrow}[1]{{\\bfseries\\fontsize{8}{10}\\selectfont\\color{teal}#1}\\par}
\\newcommand{\\doctitle}[1]{{\\serif\\fontsize{21}{25}\\selectfont\\color{green}#1\\par}\\vspace{1mm}}
\\newcommand{\\heading}[1]{\\Needspace{4\\baselineskip}\\vspace{1.6mm}{\\bfseries\\color{teal}#1\\par}\\nopagebreak}
\\newcommand{\\fillline}[1]{\\par\\vspace{2.6mm}\\noindent\\makebox[\\linewidth][s]{#1}\\par}
\\newcommand{\\signbox}[2]{\\begin{tikzpicture}\\path[fill=panel,rounded corners=3mm] (0,0) rectangle (80mm,30mm);\\node[anchor=north west] at (3mm,28mm) {\\small\\bfseries #1};\\node[anchor=north west] at (3mm,23mm) {\\footnotesize\\color{muted}#2};\\end{tikzpicture}}
${font.after || ''}
\\providecommand{\\LR}[1]{#1}
\\begin{document}\\special{pdf:docinfo << /Author (Mohammed Talbani) /Creator (VetoCare, copyright 2026 Mohammed Talbani) >>}
${contents}
${docs
  .map(
    d => `\\masthead
\\phantomsection\\hypertarget{${d.id}}{}\\label{page:${d.id}}
\\eyebrow{${line(d.sign ? ui.form : ui.kind)}}\\doctitle{${line(d.title)}}
${lang === 'fr' ? '' : `{\\footnotesize\\color{muted}${line(ui.notice)}\\par}`}
${body(d, ui, line)}`
  )
  .join('\n\\clearpage\n')}
\\end{document}
`
}

const cache = new Map()
export async function legalPdf(id, info, lang) {
  const source = legalSource(id, info, lang)
  const key = createHash('sha1').update(source).digest('hex')
  if (!cache.has(key)) {
    const made = compose(source)
    cache.set(key, made)
    made.catch(() => cache.delete(key))
  }
  return cache.get(key)
}

async function compose(source) {
  const folder = await mkdtemp(join(tmpdir(), 'vetocare-juridique-'))
  try {
    await copyFile(fileURLToPath(new URL('./email-assets/invoice-logo.png', import.meta.url)), join(folder, 'logo.png'))
    await writeFile(join(folder, 'document.tex'), source, 'utf8')
    const run = () =>
      new Promise((resolve, reject) =>
        execFile(
          process.env.XELATEX || 'xelatex',
          ['-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', 'document.tex'],
          { cwd: folder, timeout: 90000 },
          error =>
            error
              ? reject(
                  Error(
                    error.code === 'ENOENT'
                      ? 'XeLaTeX est introuvable sur cet ordinateur.'
                      : 'Le PDF n’a pas pu être composé.'
                  )
                )
              : resolve()
        )
      )
    // Deux passes : numéros de page et sommaire.
    await run()
    await run()
    return await readFile(join(folder, 'document.pdf'))
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {})
  }
}
