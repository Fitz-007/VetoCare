// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Inscriptions et adresses : un fichier local hors de Git, sans toucher aux tables du modèle.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import crypto from 'node:crypto'
import { country, toE164 } from '../src/clinic/countries.js'
import { isMapsLink, parseCoordinates } from '../src/clinic/places.js'
import { jobs } from '../src/clinic/roles.js'
import { LEGAL_VERSION } from '../src/clinic/legalText.js'
import { categories, defaultServices } from '../src/clinic/services.js'

const clean = (v, max = 60) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)

export function createStore(file = process.env.CLINIC_DATA_FILE || 'server-data/app.json', onWrite) {
  const read = () => {
    const empty = { profiles: {}, places: [], sent: {}, team: {}, accepted: {}, messages: [] }
    try {
      return { ...empty, ...JSON.parse(readFileSync(file, 'utf8')) }
    } catch (e) {
      if (e.code === 'ENOENT') return empty
      throw e
    }
  }
  const write = data => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify(data, null, 2))
    renameSync(file + '.tmp', file)
    onWrite?.(JSON.stringify(data))
  }
  return {
    profile: email => read().profiles[email] || null,
    profiles: () => Object.values(read().profiles).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    places: () => read().places,
    saveProfile(email, input) {
      const c = country(input?.country)
      const p = {
        prenom: clean(input?.prenom, 50),
        nom: clean(input?.nom, 50),
        city: clean(input?.city),
        address: clean(input?.address, 100)
      }
      const telephone = c && toE164(input?.phone, country(input?.dialCountry)?.code || c.code)
      if (!p.prenom || !p.nom || !p.city || !c) throw Error('Prénom, nom, pays et ville sont obligatoires.')
      if (!telephone) throw Error('Numéro de téléphone invalide : vérifiez le nombre de chiffres pour ce pays.')
      const data = read(),
        old = data.profiles[email]
      // Pas d’inscription sans acceptation de la version en vigueur des conditions.
      if (input.accept === LEGAL_VERSION)
        data.accepted[email] = { version: LEGAL_VERSION, at: new Date().toISOString() }
      if (data.accepted[email]?.version !== LEGAL_VERSION)
        throw Error('Lisez et acceptez les conditions avant de vous inscrire.')
      data.profiles[email] = {
        ...p,
        email,
        country: c.code,
        telephone,
        whatsapp: !!input.whatsapp,
        sms: !!input.sms,
        status: ['approved', 'blocked'].includes(old?.status) ? old.status : 'pending',
        ...(old?.before && { before: old.before }),
        createdAt: old?.createdAt || new Date().toISOString()
      }
      write(data)
      return data.profiles[email]
    },
    setStatus(email, status) {
      const data = read()
      const p = data.profiles[email]
      if (!p || !['approved', 'rejected', 'pending', 'blocked'].includes(status))
        throw Error('Inscription introuvable.')
      // Le déblocage rend le statut d’avant le blocage.
      if (status === 'blocked' && p.status !== 'blocked') p.before = p.status
      p.status = status
      write(data)
      return data.profiles[email]
    },
    // Correction par le personnel : le statut et l’acceptation ne changent pas.
    updateProfile(email, input) {
      const data = read(),
        old = data.profiles[email]
      if (!old) throw Error('Inscription introuvable.')
      const p = {
        prenom: clean(input?.prenom, 50),
        nom: clean(input?.nom, 50),
        city: clean(input?.city),
        address: clean(input?.address, 100)
      }
      const telephone = toE164(input?.telephone, old.country)
      if (!p.prenom || !p.nom || !p.city) throw Error('Prénom, nom et ville sont obligatoires.')
      if (!telephone) throw Error('Numéro de téléphone invalide : vérifiez le nombre de chiffres pour ce pays.')
      data.profiles[email] = { ...old, ...p, telephone }
      write(data)
      return data.profiles[email]
    },
    removeProfile(email) {
      const data = read()
      if (!data.profiles[email]) throw Error('Inscription introuvable.')
      delete data.profiles[email]
      delete data.accepted[email]
      write(data)
    },
    operations: () => read().operations || null,
    saveOperations(operations) {
      const data = read()
      data.operations = operations
      write(data)
    },
    services: () => read().services || defaultServices,
    saveService(input) {
      const data = read(),
        list = data.services || defaultServices
      const name = clean(input?.name, 80),
        price = Number(input?.price)
      if (
        !name ||
        !categories.includes(input?.category) ||
        input?.price === '' ||
        !Number.isFinite(price) ||
        price < 0 ||
        price > 1e6
      )
        throw Error('Nom, catégorie et prix valide sont obligatoires.')
      const item = {
        id: list.some(s => s.id === input.id) ? input.id : crypto.randomUUID(),
        category: input.category,
        name,
        price: Math.round(price * 100) / 100
      }
      data.services = list.some(s => s.id === item.id) ? list.map(s => (s.id === item.id ? item : s)) : [...list, item]
      write(data)
      return data.services
    },
    removeService(id) {
      const data = read()
      data.services = (data.services || defaultServices).filter(s => s.id !== id)
      write(data)
      return data.services
    },
    addPlace(input) {
      const c = country(input?.country),
        link = clean(input?.link, 500),
        position = clean(input?.position, 80)
      const p = {
        name: clean(input?.name, 80),
        city: clean(input?.city),
        address: clean(input?.address, 150),
        phone: clean(input?.phone, 30)
      }
      if (!p.name || !p.city || !c) throw Error('Nom, pays et ville sont obligatoires.')
      if (link && !isMapsLink(link)) throw Error('Le lien doit être un lien Google Maps (https).')
      const at = parseCoordinates(position) || parseCoordinates(link)
      if (position && !at) throw Error('Coordonnées attendues sous la forme 32.2994, -9.2372.')
      const data = read()
      const place = { id: crypto.randomUUID(), ...p, country: c.code, link, lat: at?.lat ?? null, lng: at?.lng ?? null }
      data.places.push(place)
      write(data)
      return place
    },
    removePlace(id) {
      const data = read()
      data.places = data.places.filter(p => p.id !== id)
      write(data)
    },
    accepted: email => read().accepted[email]?.version === LEGAL_VERSION,
    accept(email, version) {
      if (version !== LEGAL_VERSION) throw Error('Les conditions ont changé : rechargez la page.')
      const data = read()
      data.accepted[email] = { version, at: new Date().toISOString() }
      write(data)
    },
    team: () => read().team,
    setMember(email, job) {
      const key = clean(email, 120).toLowerCase()
      if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(key) || !Object.hasOwn(jobs, job))
        throw Error('Adresse ou rôle invalide.')
      const data = read()
      data.team[key] = job
      write(data)
    },
    removeMember(email) {
      const data = read()
      delete data.team[email]
      write(data)
    },
    messages: () => read().messages,
    addMessage(input) {
      const m = {
        name: clean(input?.name, 80),
        email: clean(input?.email, 120),
        phone: clean(input?.phone, 30),
        subject: clean(input?.subject, 120),
        message: String(input?.message ?? '')
          .trim()
          .slice(0, 2000)
      }
      if (!m.name || !m.subject || !m.message || !/^[^\s@,?&]+@[^\s@,?&]+\.[^\s@,?&]+$/.test(m.email))
        throw Error('Nom, e-mail, sujet et message sont obligatoires.')
      if (input.consent !== true) throw Error('Votre accord est nécessaire pour traiter la demande.')
      const data = read()
      data.messages = [
        { id: crypto.randomUUID(), at: new Date().toISOString(), done: false, ...m },
        ...data.messages
      ].slice(0, 500)
      write(data)
    },
    updateMessage(id, remove) {
      const data = read()
      data.messages = remove
        ? data.messages.filter(m => m.id !== id)
        : data.messages.map(m => (m.id === id ? { ...m, done: true } : m))
      write(data)
    },
    // Retourne vrai une seule fois par clé : un rappel n'est jamais envoyé deux fois.
    markSent(key) {
      const data = read()
      if (data.sent[key]) return false
      data.sent[key] = new Date().toISOString()
      write(data)
      return true
    }
  }
}
