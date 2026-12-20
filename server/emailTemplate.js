// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// E-mails VétoCare : tableaux et styles en ligne (Gmail), images jointes en « cid: ».
import { readFileSync } from 'node:fs'

const escape = v =>
  String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const rows = details => (Array.isArray(details) ? details : []).filter(d => Array.isArray(d) && d[1]).slice(0, 20)
const icons = { Animal: 'animal', Date: 'date', 'Prochain rappel': 'date', Heure: 'heure', Vétérinaire: 'veto' }
const serif = "font-family:Georgia,'Times New Roman',serif;color:#153c29"

export function emailImages({ details }) {
  const names = [
    'logo',
    ...new Set(
      rows(details)
        .map(([label]) => icons[label])
        .filter(Boolean)
    )
  ]
  return names.map(name => ({
    filename: name + '.png',
    content_id: name,
    content: readFileSync(new URL(`./email-assets/${name}.png`, import.meta.url)).toString('base64')
  }))
}

export function plainEmail({ text, details }) {
  const list = rows(details)
    .map(([label, value]) => `${label} : ${value}`)
    .join('\n')
  return [text, list, 'À bientôt,\nL’équipe VétoCare'].filter(Boolean).join('\n\n')
}

export function htmlEmail({ subject, heading, badge, text, details }, { images = true } = {}) {
  const paragraphs = String(text)
    .split(/\n{2,}/)
    .map(p => `<p style="margin:0 0 18px">${escape(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
  const items = rows(details)
  const table = !items.length
    ? ''
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6f2;border:1px solid #cdd8ce;border-radius:10px;border-collapse:separate;margin:8px 0 30px"><tr><td style="padding:2px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items
        .map(([label, value], i) => {
          const line = i ? 'border-top:1px solid #cdd8ce;' : ''
          const icon =
            images && icons[label]
              ? `<img src="cid:${icons[label]}" width="20" height="20" alt="" style="vertical-align:middle;margin-right:10px">`
              : ''
          return `<tr><td style="${line}padding:14px 0;color:#59645d;font-size:14px">${icon}${escape(label)}</td><td align="right" style="${line}padding:14px 0 14px 8px;font-weight:bold;color:#153c29">${escape(value)}</td></tr>`
        })
        .join('')}</table></td></tr></table>`
  const logo = images
    ? '<td width="72" style="padding-right:14px"><img src="cid:logo" width="72" height="72" alt="" style="display:block"></td>'
    : ''
  const pill = badge
    ? `<td align="right" valign="middle"><span style="display:inline-block;background:#f0e9dc;color:#9c7c45;font-size:13px;padding:7px 14px;border-radius:20px">${escape(badge)}</span></td>`
    : ''
  return `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#faf9f5;font-family:Arial,Helvetica,sans-serif;color:#222222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf9f5"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#faf9f5">
<tr><td style="height:7px;background:#1a3f2c;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:36px 28px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${logo}<td valign="middle"><div style="${serif};font-size:36px;font-weight:bold;line-height:1.1">VétoCare.</div><div style="font-size:11px;color:#9c7c45;margin-top:4px">CABINET VÉTÉRINAIRE DE SAFI</div></td>${pill}</tr></table></td></tr>
<tr><td style="padding:0 28px"><div style="border-top:1px solid #ac8d58;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td style="padding:30px 28px 34px;font-size:16px;line-height:1.55"><h1 style="${serif};margin:0 0 28px;font-size:28px;line-height:1.25">${escape(heading || subject)}</h1>${paragraphs}${table}<p style="margin:0">À bientôt,<br><em>L’équipe VétoCare</em></p></td></tr>
<tr><td style="padding:0 28px 34px"><div style="border-top:1px solid #cdd8ce;padding-top:18px;color:#59645d;font-size:12px">Ce message concerne le suivi de votre animal au cabinet VétoCare.</div></td></tr>
</table></td></tr></table></body></html>`
}
