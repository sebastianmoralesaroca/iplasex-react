import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { validarConfiguracionFirebase } from './src/servicios/configuracionFirebase.js'

const directorioProyecto = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode: modo, command: comando }) => {
  const esAndroid = modo === 'android'
  if (esAndroid && comando === 'build') {
    const variablesEntorno = loadEnv(modo, directorioProyecto, 'VITE_')
    if (variablesEntorno.VITE_ENTORNO_FIREBASE !== 'real') {
      throw new Error('La compilación Android requiere la configuración real de Firebase por HTTPS.')
    }
    validarConfiguracionFirebase(variablesEntorno)
  }
  return {
    base: esAndroid ? './' : '/',
    envDir: directorioProyecto,
    build: { outDir: esAndroid ? 'dist-android' : 'dist' },
    plugins: [react(), ...(esAndroid ? [{
      name: 'seguridad-android',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: "default-src 'self'; script-src 'self' https://ssl.gstatic.com/accessibility/javascript/android/; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'none'",
            },
            injectTo: 'head-prepend',
          },
          { tag: 'script', attrs: { src: './cordova.js' }, injectTo: 'head' },
        ]
      },
    }] : [])],
  }
})
