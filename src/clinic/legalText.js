// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Documents juridiques du cabinet. Toute modification de fond doit changer LEGAL_VERSION :
// chaque client est alors invité à relire et accepter.
import en from './legal/en.js'
import zh from './legal/zh.js'
import hi from './legal/hi.js'
import es from './legal/es.js'
import ar from './legal/ar.js'
import ru from './legal/ru.js'
import de from './legal/de.js'
import ja from './legal/ja.js'
import ko from './legal/ko.js'
export const translations = { en, zh, hi, es, ar, ru, de, ja, ko }
// Le français ci-dessous fait foi ; les traductions de ./legal/ suivent le même ordre de sections.
export const LEGAL_VERSION = '2026-12-20'
// Documents que le client doit lire avant de s’inscrire.
export const REQUIRED = ['cgu', 'services', 'privacy']

export function legalDocuments(info = {}, lang = 'fr') {
  // Une information non renseignée reste vide.
  const v = key => info[key] || ''
  const sentence = text => (text ? [text + '.'] : [])
  const name = v('name'),
    address = v('address'),
    phone = v('phone'),
    email = v('email')
  if (translations[lang]) {
    const french = legalDocuments(info)
    return translations[lang]
      .docs({ v, sentence, name, address, phone, email })
      .map(([title, sections], i) => ({ id: french[i].id, sign: french[i].sign, title, sections }))
  }
  return [
    {
      id: 'mentions',
      title: 'Mentions légales',
      sections: [
        [
          'Éditeur',
          [
            `Cette application est éditée par ${name}, cabinet vétérinaire « VétoCare », Safi, Maroc.`,
            [
              'Adresse : ' + address,
              'Téléphone : ' + phone,
              'E-mail : ' + email,
              'Registre du commerce : ' + v('rc'),
              'Identifiant commun de l’entreprise (ICE) : ' + v('ice'),
              'Identifiant fiscal : ' + v('taxId'),
              'Inscription à l’Ordre national des vétérinaires : ' + v('order')
            ]
          ]
        ],
        ['Responsable de la publication', sentence(v('director'))],
        ['Hébergement', sentence(v('host'))],
        [
          'Propriété intellectuelle',
          [
            'Le nom, le logo, les textes et l’interface de VétoCare ne peuvent pas être reproduits sans autorisation écrite du cabinet.'
          ]
        ]
      ]
    },
    {
      id: 'cgu',
      title: 'Conditions générales d’utilisation',
      sections: [
        [
          '1. Objet',
          [
            'Ces conditions encadrent l’usage de l’application VétoCare : création d’un compte, consultation du dossier de vos animaux, rendez-vous, factures, adresses et messages du cabinet.'
          ]
        ],
        [
          '2. Accès et compte',
          [
            'La connexion se fait avec un compte Google. L’inscription est réservée aux personnes majeures (18 ans révolus). Elle est validée par le cabinet, qui peut la refuser en cas d’informations inexactes.',
            'Vous vous engagez à fournir des informations exactes, à les tenir à jour et à ne pas partager l’accès à votre compte. Signalez sans délai tout usage non autorisé.'
          ]
        ],
        [
          '3. Usage autorisé',
          [
            [
              'Ne pas accéder ou tenter d’accéder aux données d’autres clients.',
              'Ne pas perturber le service, ni contourner ses protections.',
              'Ne pas déposer de contenu illicite, injurieux ou trompeur.'
            ]
          ]
        ],
        [
          '4. Informations de santé',
          [
            'Les informations affichées ne remplacent pas un examen vétérinaire. L’application n’est pas un service d’urgence : en cas d’urgence, téléphonez au cabinet ou rendez-vous chez un vétérinaire.'
          ]
        ],
        [
          '5. Disponibilité et responsabilité',
          [
            'Le cabinet s’efforce de maintenir le service disponible, sans garantir une disponibilité continue. Sa responsabilité ne peut pas être exclue dans les cas où la loi l’interdit.'
          ]
        ],
        [
          '6. Suspension et fermeture',
          [
            'Le cabinet peut suspendre un compte en cas de manquement à ces conditions. Vous pouvez demander la fermeture de votre compte à tout moment.'
          ]
        ],
        [
          '7. Modifications',
          [
            'En cas de modification de ces conditions, une nouvelle acceptation vous est demandée à la connexion suivante.'
          ]
        ],
        [
          '8. Droit applicable',
          [
            'Le droit marocain s’applique. À défaut d’accord amiable, les juridictions marocaines compétentes sont saisies, sans priver le consommateur des protections de la loi n° 31-08.'
          ]
        ]
      ]
    },
    {
      id: 'services',
      title: 'Conditions générales des services',
      sections: [
        [
          '1. Cadre professionnel',
          [
            'Les actes vétérinaires sont réalisés par des vétérinaires autorisés à exercer conformément à la loi n° 21-80 et inscrits à l’Ordre national des vétérinaires. Le reste de l’équipe intervient sous leur responsabilité.'
          ]
        ],
        [
          '2. Rendez-vous',
          [
            'Les rendez-vous durent 30 minutes. Une confirmation est envoyée et un rappel peut être adressé la veille. Merci de prévenir le cabinet au moins 24 heures à l’avance en cas d’empêchement.'
          ]
        ],
        [
          '3. Tarifs et paiement',
          [
            'Les prix sont exprimés en dirhams. Le montant facturé comprend la consultation et les vaccins ou actes réalisés. Un devis peut être demandé avant tout acte coûteux. Le paiement est dû à la fin de la visite, sauf accord écrit.'
          ]
        ],
        [
          '4. Consentement aux soins',
          [
            'Le propriétaire, ou la personne qu’il a mandatée, autorise les soins. Une autorisation écrite est demandée avant une anesthésie, une chirurgie, une hospitalisation ou une euthanasie. En urgence vitale, le vétérinaire peut prodiguer les premiers soins nécessaires avant de joindre le propriétaire.'
          ]
        ],
        [
          '5. Obligations du vétérinaire',
          [
            'Le vétérinaire met en œuvre les soins conformes aux connaissances actuelles. Il s’agit d’une obligation de moyens : la guérison ne peut pas être garantie.'
          ]
        ],
        [
          '6. Obligations du propriétaire',
          [
            [
              'Signaler les antécédents, traitements en cours et allergies.',
              'Présenter l’animal attaché ou dans une caisse de transport.',
              'Prévenir de tout risque d’agressivité.',
              'Suivre les prescriptions et les rendez-vous de contrôle.'
            ]
          ]
        ],
        [
          '7. Annulation et rétractation',
          [
            'Un rendez-vous peut être annulé avant sa date sans frais. Pour un service conclu à distance, la loi n° 31-08 prévoit un délai de rétractation de sept jours, sous réserve des exceptions légales, notamment pour un service exécuté à votre demande avant la fin de ce délai.'
          ]
        ],
        [
          '8. Réclamations',
          [
            `Adressez toute réclamation au cabinet (${email}, ${phone}) ou par la page Contact. À défaut de solution amiable, vous pouvez saisir les instances compétentes, dont l’Ordre national des vétérinaires pour une question de déontologie.`
          ]
        ]
      ]
    },
    {
      id: 'privacy',
      title: 'Politique de confidentialité',
      sections: [
        [
          '1. Responsable du traitement',
          [
            `${[name, address].filter(Boolean).join(', ')}. Contact pour vos données : ${email}.`,
            'Les traitements relèvent de la loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, contrôlée par la CNDP. Récépissé de déclaration : ' +
              v('cndp') +
              '.'
          ]
        ],
        [
          '2. Données collectées',
          [
            [
              'Compte Google : nom et adresse e-mail.',
              'Inscription : prénom, nom, pays, ville, téléphone, adresse facultative, choix WhatsApp et SMS.',
              'Suivi : animaux, rendez-vous, consultations, diagnostics, vaccins, factures.',
              'Messages envoyés par la page Contact.',
              'Position géographique uniquement si vous utilisez « Autour de moi » : elle reste dans votre navigateur.'
            ]
          ]
        ],
        [
          '3. Finalités et fondement',
          [
            'Gérer votre compte et les soins de vos animaux, confirmer et rappeler les rendez-vous, établir les factures et répondre à vos messages. Ces traitements reposent sur votre consentement, l’exécution du service demandé et les obligations légales du cabinet. Les messages WhatsApp et SMS ne sont envoyés que si vous les avez acceptés.'
          ]
        ],
        [
          '4. Destinataires et transferts hors du Maroc',
          [
            'Seul le personnel autorisé accède aux données, selon son rôle. Des prestataires techniques interviennent : Google (connexion), Resend (e-mails) et, si vous l’acceptez, WhatsApp (messages envoyés par le cabinet). Les SMS partent du téléphone du cabinet. Ils peuvent traiter des données hors du Maroc, notamment aux États-Unis. Ces transferts sont soumis aux articles 43 et 44 de la loi n° 09-08. Vos données ne sont pas vendues.'
          ]
        ],
        [
          '5. Durée de conservation',
          [
            [
              'Compte : tant qu’il est actif, puis 1 an.',
              'Dossiers médicaux des animaux : 5 ans après la dernière visite.',
              'Factures et pièces comptables : 10 ans.',
              'Messages de contact : 1 an.'
            ]
          ]
        ],
        [
          '6. Vos droits',
          [
            `Vous disposez d’un droit à l’information, d’accès, de rectification et d’opposition (loi n° 09-08, articles 5 à 9), et vous pouvez retirer votre consentement. Écrivez à ${email} en justifiant votre identité. Vous pouvez aussi saisir la CNDP (www.cndp.ma).`
          ]
        ],
        [
          '7. Cookies et stockage local',
          [
            'L’application utilise un cookie de session nécessaire à la connexion (8 heures au plus) et le stockage local du navigateur pour vos préférences d’affichage et la démonstration. Le bouton de connexion Google peut déposer ses propres cookies. Le cabinet n’utilise aucun cookie publicitaire.'
          ]
        ],
        [
          '8. Sécurité',
          [
            'Les accès sont limités par rôle. Aucun système n’étant infaillible, signalez-nous tout incident que vous constatez.'
          ]
        ]
      ]
    },
    {
      id: 'consent',
      title: 'Autorisation de soins et d’anesthésie',
      sign: true,
      sections: [
        [
          'Propriétaire',
          [
            'Nom et prénom : ____________________________',
            'CIN : ____________________  Téléphone : ____________________',
            'Adresse : __________________________________________'
          ]
        ],
        [
          'Animal',
          [
            'Nom : ______________  Espèce et race : ______________',
            'Sexe : ______  Âge : ______  Poids : ______',
            'Allergies, maladies et traitements en cours : ______________________________'
          ]
        ],
        ['Acte prévu', ['Acte : ______________________________________________', 'Devis estimé : ______________ DH']],
        [
          'Déclaration',
          [
            `Je déclare être le propriétaire de l’animal ou être mandaté par lui. J’autorise ${name} à réaliser l’acte indiqué, avec l’anesthésie nécessaire. Le vétérinaire m’a expliqué le déroulement, les bénéfices attendus, les risques, y compris le décès lié à l’anesthésie, et les autres possibilités. J’ai pu poser mes questions. J’autorise les gestes urgents nécessaires en cas de complication, et je m’engage à régler les frais correspondants.`
          ]
        ]
      ]
    }
  ]
}
