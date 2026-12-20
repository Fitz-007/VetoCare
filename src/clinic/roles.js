// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Rôles inspirés de la répartition décrite par l’AVMA pour une équipe vétérinaire.
// pages : écrans visibles. write : données modifiables. can : actions. hidden : données non transmises.
const clinical = [
  'dashboard',
  'appointments',
  'consultations',
  'animals',
  'owners',
  'vets',
  'slots',
  'vaccines',
  'species',
  'places',
  'opsToday',
  'opsCalendar',
  'opsPatients'
]
const base = ['portal', 'legal', 'contact', 'services']

export const jobs = {
  admin: {
    label: 'Responsable du cabinet',
    group: 'Administratif',
    duties: 'Ressources humaines, finances et organisation. Gère l’équipe, les adresses et tous les dossiers.',
    all: true
  },
  veterinarian: {
    label: 'Vétérinaire',
    group: 'Clinique',
    duties: 'Pose le diagnostic, opère et prescrit. Signe les consultations et les vaccinations.',
    pages: [...clinical, 'invoices', 'opsConsult', 'opsInvoices'],
    write: ['appointments', 'consultations', 'administrations', 'animals', 'slots', 'vaccines', 'species'],
    can: ['contact']
  },
  technician: {
    label: 'Technicien vétérinaire',
    group: 'Clinique',
    duties: 'Anesthésie, analyses de laboratoire et soins infirmiers, sous la responsabilité du vétérinaire.',
    pages: clinical,
    write: ['animals', 'administrations'],
    can: []
  },
  assistant: {
    label: 'Assistant vétérinaire',
    group: 'Clinique',
    duties: 'Contention des animaux, nettoyage des salles et aide pendant les actes.',
    pages: ['dashboard', 'appointments', 'animals', 'places', 'opsToday', 'opsCalendar', 'opsPatients'],
    write: ['animals'],
    can: []
  },
  reception: {
    label: 'Chargé d’accueil',
    group: 'Administratif',
    duties: 'Rendez-vous, téléphone, inscriptions et facturation.',
    pages: [
      'dashboard',
      'appointments',
      'consultations',
      'invoices',
      'registrations',
      'animals',
      'owners',
      'vets',
      'slots',
      'places',
      'opsToday',
      'opsCalendar',
      'opsInvoices',
      'opsMessages'
    ],
    write: ['appointments', 'slots', 'owners', 'animals'],
    can: ['contact', 'registrations', 'messages']
  },
  kennel: {
    label: 'Agent de chenil',
    group: 'Hospitalisation',
    duties: 'Soins de base aux animaux hospitalisés : eau, nourriture, sorties et surveillance.',
    pages: ['dashboard', 'appointments', 'animals', 'places', 'opsToday'],
    write: [],
    can: [],
    hidden: ['consultations', 'administrations']
  }
}
// Sans rôle connu (démonstration sans Google), aucune restriction.
const jobOf = job => jobs[job] || jobs.admin
export const canSee = (job, page) =>
  page === 'team' ? !!jobOf(job).all : !!jobOf(job).all || base.includes(page) || jobOf(job).pages.includes(page)
export const canWrite = (job, kind) => !!jobOf(job).all || jobOf(job).write.includes(kind)
export const can = (job, action) => !!jobOf(job).all || jobOf(job).can.includes(action)
export const hiddenKinds = job => jobOf(job).hidden || []
