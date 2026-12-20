# VétoCare — Cabinet vétérinaire

Application React et Vite pour le TP de systèmes d'information. L'interface propose un tableau de bord, les rendez-vous, les consultations, la facturation et les référentiels du cabinet.

## Propriété

© 2026 Mohammed Talbani, seul auteur et propriétaire. Tous droits réservés, avec autorisation des usages éducatifs non commerciaux (avec mention de l’auteur) : voir [LICENSE](LICENSE).

## Démarrage

Installer Node.js, puis ouvrir PowerShell dans ce dossier.

    npm install
    npm run dev

Ouvrir l'adresse locale affichée par Vite. Par défaut, les données de démonstration sont enregistrées dans le navigateur.

## Fonctionnement

- Créer et modifier les propriétaires, animaux, espèces, vétérinaires, créneaux et vaccins.
- Réserver un créneau libre de 30 minutes pour un animal du propriétaire choisi.
- Enregistrer une consultation, son diagnostic et les vaccins administrés avec leurs dates de rappel.
- Consulter la facture calculée et l'imprimer.
- Voir les dates de préparation des rappels et ouvrir un brouillon SMS ou e-mail depuis les fiches concernées. L'envoi dépend de l'application de messagerie de l'appareil.
- Tester le portail propriétaire en mode démonstration avec un numéro client existant, par exemple 1, et le mot de passe de démonstration demo123.
- Exporter les données SQL depuis la fiche du cabinet en bas du menu.

Le portail est une simulation locale. Il ne fournit pas de comptes réels. Les SMS et e-mails ne sont pas envoyés automatiquement. Le mode MySQL ne propose pas le portail simulé.

## Utiliser Supabase

Créer un projet sur supabase.com, puis copier dans `.env` la chaîne « Session pooler » après `SUPABASE_DB_URL=`. Au démarrage, les tables sont créées si elles manquent. Les dossiers, le suivi, les inscriptions et les tarifs sont alors enregistrés dans Supabase ; `server-data/app.json` n'en est qu'une copie locale. Ne lancer qu'un seul serveur à la fois. La connexion est chiffrée ; pour vérifier aussi le certificat, télécharger celui du projet (Database Settings) et indiquer son chemin dans `SUPABASE_CA`.

## Utiliser MySQL / MariaDB

Importer database/schema.sql dans MySQL ou MariaDB si la base TPSI n'existe pas encore. Pour une base vide, database/sample.sql contient des données d'exemple ajustées après génération PowerAMC. Sélectionner la bonne base avant d'importer cet exemple. Ne pas le réimporter si les identifiants existent déjà.

Pour utiliser une base existante, définir les variables dans PowerShell avant le démarrage.

    $env:CLINIC_MYSQL="1"
    $env:MYSQL_DATABASE="tpsi"
    $env:MYSQL_USER="root"
    $env:MYSQL_HOST="127.0.0.1"
    $env:MYSQL_PORT="3306"
    npm run dev

Si nécessaire, définir aussi MYSQL_PASSWORD dans l'environnement local. Le serveur utilise les tables du modèle PowerAMC. Les modifications effectuées dans ce mode sont enregistrées dans la base sélectionnée.

Dans le modèle logique et physique, la date et l'heure d'un rendez-vous proviennent de CRENEAU via num_creneau.

## Vérification

    npm test
    npm run build

La compilation produit les fichiers statiques dans dist. La connexion MySQL locale est disponible avec le serveur Vite de développement ou de prévisualisation. Un déploiement statique utilise le mode démonstration. `SUPABASE_DB_URL` l'emporte sur `CLINIC_MYSQL` : la laisser vide pour MySQL.

## Connexion Google et e-mails Resend (facultatif)

1. Dans Google Cloud Console (APIs & Services, Credentials), créer un « OAuth client ID » de type « Web application » et ajouter les origines JavaScript `http://localhost` et `http://localhost:5173`.
2. Créer une clé API sur resend.com.
3. Copier `.env.example` en `.env`, le remplir, puis relancer `npm run dev`.

Avec `GOOGLE_CLIENT_ID`, l'application demande une connexion Google. Les adresses de `CLINIC_STAFF_EMAILS` voient tout le cabinet. Les autres comptes accèdent seulement au dossier propriétaire qui porte la même adresse e-mail. Avec `RESEND_API_KEY`, le personnel peut envoyer les e-mails et programmer les rappels (30 jours à l'avance au maximum). Sans ces variables, l'application fonctionne comme avant. Ces fonctions passent par le serveur Vite (`npm run dev` ou `npm run preview`), pas par un hébergement statique.

## Inscriptions, adresses, SMS et WhatsApp

- Un nouveau compte Google remplit son profil (nom, pays, ville, téléphone). Le personnel valide la demande dans « Inscriptions ».
- L'administrateur (`CLINIC_ADMIN_EMAILS`, sinon le personnel) gère « Nos adresses », ouvertes ensuite dans Google Maps.
- SMS (gratuit) : installer l’application libre SMSGate sur un téléphone Android, activer « Local Server », reporter l’adresse et les identifiants dans `SMSGATE_*` (voir `.env.example`), puis redémarrer. Les messages partent de la SIM du téléphone, au tarif de son forfait. WhatsApp : le bouton « Ouvrir WhatsApp » prépare le message, le personnel l’envoie.
- Les inscriptions et adresses sont dans `server-data/app.json` (hors de Git), ou dans Supabase quand il est configuré.
- Pour partager les animaux et rendez-vous entre le cabinet et les clients : configurer Supabase, ou démarrer MySQL avec `CLINIC_MYSQL=1`. Le rappel de la veille fonctionne seulement avec une base, tant que l'application tourne.

Les villes viennent du paquet `cities.json` (données © GeoNames, licence CC BY 4.0).

## Sécurité

- Connexion par Google : jeton vérifié (RS256) ; aucun mot de passe n'est conservé, donc pas d'algorithme de hachage de mots de passe.
- Session : cookie signé en HMAC-SHA256, `HttpOnly`, `SameSite=Strict`, `Secure` en HTTPS. `SESSION_SECRET` garde les sessions après un redémarrage.
- Débit : seau à jetons par adresse IP, plus strict sur la connexion, le contact et les PDF.
- Formulaire de contact : preuve de travail SHA-256 à usage unique.
- En-têtes : `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS en HTTPS.
- Intrusion : une injection SQL, un script injecté, la recherche de fichiers du serveur ou un outil d'attaque connu bloque l'adresse IP 24 h (levé au redémarrage) et le compte client (à débloquer dans « Inscriptions »). Le personnel connecté n'est pas concerné. La rétro-ingénierie du code envoyé au navigateur ne peut pas être détectée de façon fiable.
- Base : requêtes paramétrées ; connexion TLS à Supabase vérifiée avec `SUPABASE_CA`.
- À la mise en ligne : servir le site en HTTPS (TLS géré par l'hébergeur ou Cloudflare, qui choisit AES-GCM, ChaCha20, ECDHE) et placer la protection DDoS devant le serveur.

## Langues

Dix langues, français par défaut (sélecteur en haut). Les traductions sont dans `src/clinic/i18n/` : une ligne par phrase, `fr|en|zh|hi|es|ar|ru|de|ja|ko`. Les textes juridiques sont traduits dans `src/clinic/legal/` (le français fait foi) ; les e-mails, les SMS et les factures restent en français.

## Documents

- [LICENSE](LICENSE) et [NOTICE](NOTICE.md) : droits et composants tiers
- [CHANGELOG](CHANGELOG.md), [CONTRIBUTING](CONTRIBUTING.md), [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md), [SECURITY](SECURITY.md)
- [Architecture](docs/ARCHITECTURE.md) et [juridique](docs/JURIDIQUE.md)
