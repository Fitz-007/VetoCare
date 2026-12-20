// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
export const tables = {
  owners: {
    table: 'PROPRIETAIRE',
    keys: ['num_client'],
    fields: ['num_client', 'nom', 'prenom', 'adresse', 'telephone', 'email', 'mot_de_passe']
  },
  species: { table: 'ESPECE', keys: ['code_espece'], fields: ['code_espece', 'libelle'] },
  animals: {
    table: 'ANIMAL',
    keys: ['num_animal'],
    fields: ['num_animal', 'num_client', 'code_espece', 'nom2', 'sexe', 'date_naissance', 'poids']
  },
  vets: { table: 'VETERINAIRE', keys: ['cin'], fields: ['cin', 'nom3', 'prenom2', 'telephone2', 'specialite'] },
  slots: { table: 'CRENEAU', keys: ['num_creneau'], fields: ['num_creneau', 'cin', 'date_creneau', 'heure_debut'] },
  appointments: { table: 'RENDEZ_VOUS', keys: ['num_rdv'], fields: ['num_rdv', 'num_animal', 'num_creneau'] },
  consultations: {
    table: 'CONSULTATION',
    keys: ['num_consultation'],
    fields: ['num_consultation', 'num_animal', 'cin', 'num_rdv', 'date_consultation', 'diagnostic', 'prix']
  },
  vaccines: { table: 'VACCIN', keys: ['code_vaccin'], fields: ['code_vaccin', 'nom4', 'prix2'] },
  administrations: {
    table: 'ADMINISTRER',
    keys: ['code_vaccin', 'num_consultation'],
    fields: ['code_vaccin', 'num_consultation', 'date_rappel', 'prix_applique']
  }
}
export const dateISO = (d = new Date()) => {
  const n = new Date(d)
  return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0')
}
export const offsetDate = (n, base = new Date()) => {
  const d = new Date(base)
  d.setDate(d.getDate() + n)
  return dateISO(d)
}
export const keyOf = (kind, row) => tables[kind].keys.map(k => String(row[k])).join('|')
export const nextId = (rows, field) => Math.max(0, ...rows.map(r => Number(r[field]) || 0)) + 1
export const money = n =>
  new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0) + ' DH'
export const fullName = r => (r ? [r.prenom ?? r.prenom2, r.nom ?? r.nom3].filter(Boolean).join(' ') : '—')
export const find = (rows, field, value) => rows.find(r => String(r[field]) === String(value))
export function invoice(db, consultation) {
  const items = db.administrations.filter(a => String(a.num_consultation) === String(consultation.num_consultation))
  return Number(consultation.prix || 0) + items.reduce((sum, a) => sum + Number(a.prix_applique || 0), 0)
}
export function validate(db, kind, row, oldKey = null) {
  const same = r => keyOf(kind, r) === keyOf(kind, row) && keyOf(kind, r) !== oldKey
  if (db[kind].some(same)) return 'Cet identifiant existe déjà.'
  if (
    kind === 'slots' &&
    db.slots.some(
      r =>
        String(r.num_creneau) !== String(row.num_creneau) &&
        r.cin === row.cin &&
        r.date_creneau === row.date_creneau &&
        String(r.heure_debut).slice(0, 5) === String(row.heure_debut).slice(0, 5)
    )
  )
    return 'Ce vétérinaire possède déjà un créneau à cette heure.'
  if (
    kind === 'appointments' &&
    db.appointments.some(
      r => String(r.num_rdv) !== String(row.num_rdv) && String(r.num_creneau) === String(row.num_creneau)
    )
  )
    return 'Ce créneau est déjà réservé.'
  if (kind === 'consultations' && row.num_rdv != null) {
    if (
      db.consultations.some(
        r => String(r.num_consultation) !== String(row.num_consultation) && String(r.num_rdv) === String(row.num_rdv)
      )
    )
      return 'Ce rendez-vous possède déjà une consultation.'
    const rdv = find(db.appointments, 'num_rdv', row.num_rdv)
    const slot = rdv && find(db.slots, 'num_creneau', rdv.num_creneau)
    if (!rdv || !slot || String(rdv.num_animal) !== String(row.num_animal) || slot.cin !== row.cin)
      return 'La consultation doit correspondre à l’animal et au vétérinaire du rendez-vous.'
  }
  return ''
}
// Espèces proposées en plus du jeu de départ.
const moreSpecies = [
  'Oiseau',
  'Hamster',
  'Cochon d’Inde',
  'Furet',
  'Tortue',
  'Poisson',
  'Reptile',
  'Cheval',
  'Autre'
].map((libelle, i) => ({ code_espece: 'ESP' + String(i + 4).padStart(2, '0'), libelle }))
// Ajoute les espèces manquantes à des données déjà enregistrées dans le navigateur.
export function withSpecies(data) {
  const extra = moreSpecies.filter(
    n => !data.species.some(s => s.libelle === n.libelle || s.code_espece === n.code_espece)
  )
  return extra.length ? { ...data, species: [...data.species, ...extra] } : data
}

export function seed() {
  return {
    owners: [
      {
        num_client: 1,
        nom: 'Amrani',
        prenom: 'Sara',
        adresse: 'Safi',
        telephone: '0600000000',
        email: 'sara@example.com',
        mot_de_passe: 'DEMO_PLACEHOLDER'
      },
      {
        num_client: 2,
        nom: 'Bennani',
        prenom: 'Yasmine',
        adresse: 'Safi',
        telephone: '0600000002',
        email: 'yasmine@example.com',
        mot_de_passe: 'DEMO_PLACEHOLDER'
      },
      {
        num_client: 3,
        nom: 'Alaoui',
        prenom: 'Omar',
        adresse: 'Safi',
        telephone: '0600000003',
        email: 'omar@example.com',
        mot_de_passe: 'DEMO_PLACEHOLDER'
      }
    ],
    species: [
      { code_espece: 'ESP01', libelle: 'Chat' },
      { code_espece: 'ESP02', libelle: 'Chien' },
      { code_espece: 'ESP03', libelle: 'Lapin' },
      ...moreSpecies
    ],
    animals: [
      {
        num_animal: 1,
        num_client: 1,
        code_espece: 'ESP01',
        nom2: 'Milo',
        sexe: 'M',
        date_naissance: '2023-05-12',
        poids: 4.5
      },
      {
        num_animal: 2,
        num_client: 2,
        code_espece: 'ESP02',
        nom2: 'Nala',
        sexe: 'F',
        date_naissance: '2022-04-08',
        poids: 12.4
      },
      {
        num_animal: 3,
        num_client: 3,
        code_espece: 'ESP03',
        nom2: 'Biscuit',
        sexe: 'M',
        date_naissance: '2024-02-17',
        poids: 2.1
      },
      {
        num_animal: 4,
        num_client: 1,
        code_espece: 'ESP01',
        nom2: 'Luna',
        sexe: 'F',
        date_naissance: '2024-09-21',
        poids: 3.7
      }
    ],
    vets: [
      {
        cin: 'TEST001',
        nom3: 'El Idrissi',
        prenom2: 'Youssef',
        telephone2: '0600000001',
        specialite: 'Médecine générale'
      },
      { cin: 'TEST002', nom3: 'Karim', prenom2: 'Leïla', telephone2: '0600000004', specialite: 'Chirurgie' }
    ],
    slots: [
      { num_creneau: 1, cin: 'TEST001', date_creneau: dateISO(), heure_debut: '09:00:00' },
      { num_creneau: 2, cin: 'TEST002', date_creneau: dateISO(), heure_debut: '09:30:00' },
      { num_creneau: 3, cin: 'TEST001', date_creneau: dateISO(), heure_debut: '10:30:00' },
      { num_creneau: 4, cin: 'TEST002', date_creneau: offsetDate(1), heure_debut: '14:00:00' },
      { num_creneau: 5, cin: 'TEST001', date_creneau: offsetDate(1), heure_debut: '15:00:00' },
      { num_creneau: 6, cin: 'TEST001', date_creneau: offsetDate(-1), heure_debut: '11:00:00' },
      { num_creneau: 7, cin: 'TEST002', date_creneau: offsetDate(2), heure_debut: '10:00:00' }
    ],
    appointments: [
      { num_rdv: 1, num_animal: 1, num_creneau: 1 },
      { num_rdv: 2, num_animal: 2, num_creneau: 2 },
      { num_rdv: 3, num_animal: 3, num_creneau: 3 },
      { num_rdv: 4, num_animal: 4, num_creneau: 6 },
      { num_rdv: 5, num_animal: 1, num_creneau: 4 },
      { num_rdv: 6, num_animal: 3, num_creneau: 5 }
    ],
    consultations: [
      {
        num_consultation: 1,
        num_animal: 4,
        cin: 'TEST001',
        num_rdv: 4,
        date_consultation: offsetDate(-1),
        diagnostic: 'Examen de routine',
        prix: 150
      },
      {
        num_consultation: 2,
        num_animal: 2,
        cin: 'TEST002',
        num_rdv: 2,
        date_consultation: dateISO(),
        diagnostic: 'Contrôle de suivi',
        prix: 180
      }
    ],
    vaccines: [
      { code_vaccin: 'VAC01', nom4: 'Rage', prix2: 90 },
      { code_vaccin: 'VAC02', nom4: 'Typhus', prix2: 110 }
    ],
    administrations: [{ code_vaccin: 'VAC01', num_consultation: 1, date_rappel: offsetDate(7), prix_applique: 90 }]
  }
}

// Un propriétaire ne voit que son dossier et les créneaux encore libres.
export function ownerView(data, num_client) {
  const same = (a, b) => String(a) === String(b)
  const owners = data.owners.filter(o => same(o.num_client, num_client))
  const animals = data.animals.filter(a => same(a.num_client, num_client))
  const appointments = data.appointments.filter(r => animals.some(a => same(a.num_animal, r.num_animal)))
  const consultations = data.consultations.filter(c => animals.some(a => same(a.num_animal, c.num_animal)))
  const administrations = data.administrations.filter(v =>
    consultations.some(c => same(c.num_consultation, v.num_consultation))
  )
  const slots = data.slots.filter(
    s =>
      appointments.some(r => same(r.num_creneau, s.num_creneau)) ||
      !data.appointments.some(r => same(r.num_creneau, s.num_creneau))
  )
  const vets = data.vets.map(({ telephone2, ...v }) => v)
  return { ...data, owners, animals, appointments, consultations, administrations, slots, vets }
}

// Retrait d’un client (avec ses animaux et tout leur suivi) ou d’un vétérinaire sans activité.
export function removal(data, kind, id) {
  const same = (a, b) => String(a) === String(b)
  if (kind === 'vets') {
    const slots = data.slots.filter(s => same(s.cin, id))
    if (
      data.consultations.some(c => same(c.cin, id)) ||
      data.appointments.some(r => slots.some(s => same(s.num_creneau, r.num_creneau)))
    )
      return { error: 'Ce vétérinaire a des rendez-vous ou des consultations : retirez plutôt son accès dans Équipe.' }
    return {
      counts: {},
      data: { ...data, vets: data.vets.filter(v => !same(v.cin, id)), slots: data.slots.filter(s => !same(s.cin, id)) }
    }
  }
  if (kind !== 'owners') return { error: 'Suppression non prévue.' }
  const animals = data.animals.filter(a => same(a.num_client, id))
  const mine = row => animals.some(a => same(a.num_animal, row.num_animal))
  const consultations = data.consultations.filter(mine),
    appointments = data.appointments.filter(mine)
  const vaccinated = v => consultations.some(c => same(c.num_consultation, v.num_consultation))
  return {
    counts: { animals: animals.length, appointments: appointments.length, consultations: consultations.length },
    data: {
      ...data,
      owners: data.owners.filter(o => !same(o.num_client, id)),
      animals: data.animals.filter(a => !same(a.num_client, id)),
      appointments: data.appointments.filter(r => !mine(r)),
      consultations: data.consultations.filter(c => !mine(c)),
      administrations: data.administrations.filter(v => !vaccinated(v))
    }
  }
}
