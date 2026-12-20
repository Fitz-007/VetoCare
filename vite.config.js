// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { clinicDatabase } from './clinic-server.js'

export default defineConfig(({ mode }) => {
  // Les clés du fichier .env restent côté serveur (aucune variable VITE_).
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[key] ??= value
  return {
    publicDir: 'clinic-public',
    plugins: [react(), clinicDatabase()],
    // Une archive en cours d’écriture dans le dossier ne doit pas arrêter le serveur.
    server: {
      watch: { ignored: ['**/*.zip', '**/server-data/**'] },
      // Jamais servis au navigateur : secrets, données et code du serveur.
      fs: { deny: ['.env', '.env.*', '*.{crt,pem,zip,sql}', '**/.git/**', '**/server-data/**', 'clinic-server.js'] }
    }
  }
})
