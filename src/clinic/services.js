// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Tarifs de départ du cabinet, en dirhams. Ce sont des montants indicatifs : l’administrateur les ajuste
// dans la page Tarifs, et ses modifications sont enregistrées dans server-data/app.json.
export const categories = [
  'Consultations',
  'Prévention',
  'Chirurgie',
  'Dentisterie',
  'Analyses et imagerie',
  'Hospitalisation et soins',
  'Confort et identification',
  'Fin de vie'
]
const rows = {
  Consultations: [
    ['Consultation générale', 150],
    ['Consultation de contrôle', 80],
    ['Consultation d’urgence', 300],
    ['Consultation à domicile', 350],
    ['Consultation spécialisée', 300],
    ['Bilan de santé senior', 450]
  ],
  Prévention: [
    ['Vaccin antirabique', 150],
    ['Vaccin polyvalent chien', 220],
    ['Vaccin polyvalent chat', 200],
    ['Vaccin lapin', 200],
    ['Vermifugation', 80],
    ['Traitement antiparasitaire externe', 120],
    ['Certificat de santé et de voyage', 200]
  ],
  Chirurgie: [
    ['Stérilisation chat mâle', 350],
    ['Stérilisation chatte', 600],
    ['Stérilisation chien mâle', 800],
    ['Stérilisation chienne', 1200],
    ['Césarienne', 2000],
    ['Retrait d’une tumeur', 1500],
    ['Chirurgie orthopédique', 4000],
    ['Suture d’une plaie', 400],
    ['Anesthésie générale', 400]
  ],
  Dentisterie: [
    ['Détartrage sous anesthésie', 700],
    ['Extraction dentaire', 250]
  ],
  'Analyses et imagerie': [
    ['Prise de sang et bilan biochimique', 400],
    ['Numération sanguine', 200],
    ['Test rapide FIV et FeLV', 250],
    ['Analyse d’urine', 150],
    ['Coproscopie', 120],
    ['Radiographie', 300],
    ['Échographie', 400],
    ['Électrocardiogramme', 300]
  ],
  'Hospitalisation et soins': [
    ['Hospitalisation (par jour)', 300],
    ['Perfusion', 200],
    ['Injection', 80],
    ['Pansement', 100],
    ['Oxygénothérapie (par heure)', 150]
  ],
  'Confort et identification': [
    ['Pose d’une puce électronique', 250],
    ['Toilettage', 200],
    ['Coupe des griffes', 60],
    ['Pension (par jour)', 120],
    ['Conseil en nutrition', 150]
  ],
  'Fin de vie': [
    ['Euthanasie', 500],
    ['Prise en charge du corps', 300]
  ]
}
export const defaultServices = categories.flatMap((category, i) =>
  rows[category].map(([name, price], j) => ({ id: 's' + i + '-' + j, category, name, price }))
)
