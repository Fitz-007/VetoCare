// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Indicatifs téléphoniques (code ISO du pays : indicatif). Le Maroc est proposé en premier.
const list =
  'MA:212 DZ:213 TN:216 LY:218 EG:20 MR:222 SN:221 ML:223 CI:225 BF:226 NE:227 TG:228 BJ:229 MU:230 LR:231 SL:232 GH:233 NG:234 TD:235 CF:236 CM:237 CV:238 ST:239 GQ:240 GA:241 CG:242 CD:243 AO:244 GW:245 SC:248 SD:249 RW:250 ET:251 SO:252 DJ:253 KE:254 TZ:255 UG:256 BI:257 MZ:258 ZM:260 MG:261 ZW:263 NA:264 MW:265 LS:266 BW:267 SZ:268 KM:269 ZA:27 ER:291 GM:220 GN:224 SS:211 FR:33 BE:32 CH:41 ES:34 PT:351 IT:39 DE:49 NL:31 GB:44 IE:353 LU:352 AT:43 DK:45 SE:46 NO:47 FI:358 IS:354 PL:48 CZ:420 SK:421 HU:36 RO:40 BG:359 GR:30 CY:357 MT:356 HR:385 SI:386 BA:387 RS:381 ME:382 MK:389 AL:355 XK:383 EE:372 LV:371 LT:370 BY:375 UA:380 MD:373 RU:7 AD:376 MC:377 SM:378 LI:423 GI:350 TR:90 GE:995 AM:374 AZ:994 SA:966 AE:971 QA:974 KW:965 BH:973 OM:968 YE:967 JO:962 LB:961 SY:963 IQ:964 PS:970 IL:972 IR:98 AF:93 PK:92 IN:91 BD:880 LK:94 NP:977 BT:975 MV:960 MM:95 TH:66 LA:856 KH:855 VN:84 MY:60 SG:65 ID:62 PH:63 BN:673 TL:670 CN:86 HK:852 MO:853 TW:886 JP:81 KR:82 KP:850 MN:976 KZ:7 UZ:998 TM:993 TJ:992 KG:996 AU:61 NZ:64 PG:675 FJ:679 SB:677 VU:678 WS:685 TO:676 KI:686 FM:691 MH:692 PW:680 NR:674 TV:688 US:1 CA:1 MX:52 GT:502 BZ:501 SV:503 HN:504 NI:505 CR:506 PA:507 CU:53 HT:509 DO:1 JM:1 TT:1 BS:1 BB:1 CO:57 VE:58 EC:593 PE:51 BO:591 BR:55 PY:595 UY:598 AR:54 CL:56 GY:592 SR:597'
// Nombre de chiffres après l'indicatif (sans le 0 initial), surtout pour les mobiles.
const sizes = {
  5: '',
  6: 'AD',
  7: 'CV ST SC KM ER GM IS LI MV BN FJ SB VU WS TO FM MH PW NR BZ GY SR',
  8: 'TN MR ML BF NE TG MU SL TD CF DJ BI LS SZ DK NO CY MT SI BA ME MK XK LV LT MD GI AM QA KW BH OM BT TL SG HK MO MN TM PG KI GT SV HN NI CR PA CU HT BO UY',
  9: 'MA DZ LY SN GH CM GQ CG CD AO SD RW ET KE TZ UG ZM MG ZW ZA GN SS FR CH ES PT NL IE PL CZ SK HU RO AL BY UA GE AZ SA AE YE JO SY PS IL AF LK TH VN TW UZ TJ KG AU CL EC PE PY',
  10: 'EG CI BJ NG GB GR RU KZ TR IQ IR PK IN BD NP PH JP US CA MX DO JM TT BS BB CO VE',
  11: 'CN'
}
const ranges = {
  LR: [7, 9],
  GA: [7, 8],
  GW: [7, 9],
  SO: [7, 9],
  MZ: [8, 9],
  NA: [8, 9],
  MW: [7, 9],
  BW: [7, 8],
  BE: [8, 9],
  IT: [9, 10],
  DE: [10, 11],
  LU: [6, 9],
  AT: [10, 13],
  SE: [7, 9],
  FI: [6, 10],
  BG: [8, 9],
  HR: [8, 9],
  RS: [8, 9],
  EE: [7, 8],
  MC: [8, 9],
  SM: [6, 10],
  LB: [7, 8],
  MM: [8, 10],
  LA: [9, 10],
  KH: [8, 9],
  MY: [9, 10],
  ID: [9, 12],
  KR: [9, 10],
  KP: [8, 10],
  NZ: [8, 10],
  TV: [5, 6],
  BR: [10, 11],
  AR: [10, 11]
}
// Dans ces pays, le 0 initial fait partie du numéro.
const keepsZero = ['CI', 'BJ', 'CG', 'IT', 'SM']
const size = code => {
  if (ranges[code]) return ranges[code]
  const n = Number(Object.keys(sizes).find(k => sizes[k].split(' ').includes(code)))
  return n ? [n, n] : [6, 12]
}
const names = new Intl.DisplayNames(['fr'], { type: 'region' })
const all = list.split(' ').map(x => {
  const [code, dial] = x.split(':')
  const [min, max] = size(code)
  return { code, dial, name: names.of(code), min, max, keepsZero: keepsZero.includes(code) }
})
export const countries = [all[0], ...all.slice(1).sort((a, b) => a.name.localeCompare(b.name, 'fr'))]
export const country = code => countries.find(c => c.code === code)

export const digitsLabel = c => (c.min === c.max ? c.min : c.min + ' à ' + c.max) + ' chiffres'
// Pays d'un numéro international, en préférant le pays indiqué (+1 et +7 sont partagés).
export function countryOf(number, preferred) {
  const starts = c => number.startsWith('+' + c.dial)
  const chosen = country(preferred)
  if (chosen && starts(chosen)) return chosen
  return countries.filter(starts).sort((a, b) => b.dial.length - a.dial.length)[0]
}
// Numéro international (E.164), ou null si la longueur ne convient pas au pays.
export function toE164(phone, code = 'MA') {
  let raw = String(phone || '').replace(/[^\d+]/g, '')
  if (raw.startsWith('00')) raw = '+' + raw.slice(2)
  if (!raw.startsWith('+')) {
    const c = country(code)
    if (!c) return null
    raw = '+' + c.dial + (c.keepsZero ? raw : raw.replace(/^0/, ''))
  }
  const c = countryOf(raw, code),
    length = c ? raw.length - 1 - c.dial.length : 0
  if (c && (length < c.min || length > c.max)) return null
  return /^\+[1-9]\d{6,14}$/.test(raw) ? raw : null
}

// Saisie : chiffres seulement, sans l'indicatif, et jamais plus que ce que le pays autorise.
export function typedPhone(value, code) {
  const c = country(code)
  let v = String(value || '').trim()
  const international = v.startsWith('+') || v.startsWith('00')
  v = v.replace(/\D/g, '')
  if (international) {
    v = v.replace(/^00/, '')
    if (v.startsWith(c.dial)) v = v.slice(c.dial.length)
  }
  return v.slice(0, c.max + (!c.keepsZero && v.startsWith('0') ? 1 : 0))
}

// Présentation usuelle de chaque pays (X = un chiffre) ; les autres sont groupés selon leur longueur.
const shapes = {
  '(XXX) XXX-XXXX': 'US CA DO JM TT BS BB',
  '(XXX) XXX-XX-XX': 'RU KZ TR',
  '(XX) XXXXX-XXXX': 'BR',
  '(XX) XXXX-XXXX': 'MX AR',
  'X XX-XX-XX-XX': 'MA',
  'X XX XX XX XX': 'FR',
  'XXX XX-XX-XX': 'DZ ES BE',
  'XX XXX-XXX': 'TN',
  'XXX XXX-XXXX': 'EG IT',
  'XX XXX-XXXX': 'SA AE',
  'XX XXX-XX-XX': 'CH SN',
  'X XXXX-XXXX': 'NL',
  'XXXX XXXXXX': 'GB',
  'XXX XXXXXXXX': 'DE',
  'XXXXX-XXXXX': 'IN',
  'XXX XXXX-XXXX': 'CN',
  'XX XXXX-XXXX': 'JP',
  'XX XX-XX-XX-XX': 'CI BJ'
}
const byLength = { 5: 'XX-XXX', 6: 'XXX-XXX', 7: 'XXX-XXXX', 8: 'XX XX-XX-XX', 9: 'XXX XXX-XXX', 10: 'XXX XXX-XXXX' }

export function formatNational(digits, code) {
  const c = country(code),
    value = String(digits || '').replace(/\D/g, '')
  if (!c || !value) return value
  const trunk = !c.keepsZero && value.startsWith('0')
  let shape = Object.keys(shapes).find(k => shapes[k].split(' ').includes(code)) || byLength[c.max] || 'XXX XXXX-XXXX'
  if (trunk) shape = shape.replace('X', 'XX')
  let out = '',
    used = 0
  for (const mark of shape) {
    if (used >= value.length) break
    if (mark === 'X') out += value[used++]
    else out += mark
  }
  return out + value.slice(used)
}
// Numéro complet à afficher : +212 6 12-34-56-78
export function formatPhone(number, preferred) {
  const c = countryOf(String(number || ''), preferred)
  return c ? '+' + c.dial + ' ' + formatNational(number.slice(1 + c.dial.length), c.code) : String(number || '')
}
