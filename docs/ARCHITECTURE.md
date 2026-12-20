# Architecture de VétoCare

## Vue d’ensemble

```mermaid
flowchart LR
  subgraph Navigateur
    Public[Connexion, conditions, contact]
    Client[Espace propriétaire]
    Equipe[Espace équipe selon le rôle]
  end
  API[API /clinic-api : clinic-server.js]
  Fichier[(server-data/app.json)]
  MySQL[(MySQL tpsi)]
  Navigateur --> API
  API --> Fichier
  API --> MySQL
  API --> Google[Google : connexion]
  API --> Resend[Resend : e-mails]
  API --> SMSGate[Téléphone du cabinet avec SMSGate : SMS]
  API --> TeX[XeLaTeX : factures]
```

- **Interface** : React 19 et Vite (`src/clinic`).
- **Serveur** : un intergiciel Vite (`clinic-server.js`). Il fonctionne avec `npm run dev` et `npm run preview` seulement ; un hébergement public demanderait un vrai serveur Node.
- **Données métier** : MySQL (`CLINIC_MYSQL=1`), les neuf tables du modèle Merise. Sans MySQL, des données de démonstration restent dans le navigateur.
- **Données de l’application** : inscriptions, acceptations des conditions, équipe, adresses et messages dans `server-data/app.json`, hors Git. Les tables du modèle ne sont pas modifiées.

## Modules

| Fichier | Rôle |
|---|---|
| `src/clinic/ClinicApp.jsx` | Navigation, pages, formulaires |
| `src/clinic/roles.js` | Rôles et droits, partagés entre interface et serveur |
| `src/clinic/legalText.js`, `Legal.jsx` | Textes juridiques, lecture, acceptation, impression |
| `src/clinic/Contact.jsx`, `Team.jsx`, `Signup.jsx` | Contact, équipe, inscription |
| `server/clinicServices.js` | Session, rôle, e-mails |
| `server/appStore.js` | Fichier de données de l’application |
| `server/invoice.js`, `twilio.js`, `cities.js` | Factures, messages, villes |

## Rôles

Répartition inspirée de l’AVMA. Les droits d’écriture sont vérifiés par le serveur.

| Rôle | Groupe | Peut modifier | Autres actions |
|---|---|---|---|
| Responsable du cabinet | Administratif | Tout | Équipe, adresses |
| Vétérinaire | Clinique | Rendez-vous, consultations, vaccinations, animaux, créneaux, vaccins, espèces | E-mails et messages |
| Technicien vétérinaire | Clinique | Animaux, vaccinations | Aucune |
| Assistant vétérinaire | Clinique | Animaux | Aucune |
| Chargé d’accueil | Administratif | Rendez-vous, créneaux, propriétaires, animaux | Inscriptions, messages, e-mails |
| Agent de chenil | Hospitalisation | Rien | Consultations et vaccinations non transmises |
| Client | Public | Ses informations et ses rendez-vous | Contact |

Le responsable est défini par `CLINIC_ADMIN_EMAILS` (à défaut `CLINIC_STAFF_EMAILS`). Les autres membres sont ajoutés dans « Équipe et rôles ». Une adresse de `CLINIC_STAFF_EMAILS` sans rôle est chargée d’accueil.

## Parcours d’un client

1. Connexion Google.
2. Lecture des trois documents, case d’acceptation, inscription. Le serveur refuse une inscription sans acceptation.
3. Validation par l’accueil ou le responsable.
4. Accès au dossier, prise de rendez-vous, factures.

Si `LEGAL_VERSION` change, l’acceptation est redemandée.

## API

| Route | Accès |
|---|---|
| `mode`, `auth`, `logout`, `info`, `contact` | Public |
| `profile`, `accept`, `places`, `cities`, `invoice` | Connecté |
| `data`, `row` | Connecté, filtré par rôle |
| `registrations`, `messages` | Accueil, responsable |
| `email`, `message`, `notify` | Rôles autorisés à contacter les clients |
| `team`, ajout d’adresses | Responsable |

## Limites connues

- Les rôles limitent les écrans et les modifications. En lecture, seules les consultations et vaccinations sont retirées pour l’agent de chenil ; les autres rôles reçoivent toutes les données.
- En démonstration (sans MySQL), les droits d’écriture sont appliqués par l’interface seulement.
- Pas de module d’ordonnance, de chirurgie ni d’hospitalisation.
