import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

export function obtenerEntornoFirebase(variablesEntorno = import.meta.env) {
  const entorno = variablesEntorno?.VITE_ENTORNO_FIREBASE
  if (!['local', 'real'].includes(entorno)) {
    throw new Error('Configura VITE_ENTORNO_FIREBASE con local o real.')
  }
  return entorno
}

function validarServidorLocal(servidor, valorPuerto) {
  const puerto = Number(valorPuerto)
  if (!['127.0.0.1', 'localhost'].includes(servidor) || !Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error('El emulador debe utilizar un servidor local y un puerto válido.')
  }
  return { servidor, puerto }
}

export function validarConfiguracionFirebase(variablesEntorno) {
  if (obtenerEntornoFirebase(variablesEntorno) === 'real') {
    const camposObligatorios = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID']
    const camposFaltantes = camposObligatorios.filter((campo) => !variablesEntorno[campo]?.trim())
    if (camposFaltantes.length) throw new Error(`Faltan parámetros reales de Firebase: ${camposFaltantes.join(', ')}.`)
    if (variablesEntorno.VITE_FIREBASE_PROJECT_ID !== 'tienda-online-c2fdd') {
      throw new Error('El proyecto real debe ser tienda-online-c2fdd.')
    }
    return { identificadorProyecto: variablesEntorno.VITE_FIREBASE_PROJECT_ID, servidor: null, puerto: null }
  }
  const identificadorProyecto = variablesEntorno.VITE_FIREBASE_PROJECT_ID_LOCAL
  if (!identificadorProyecto?.startsWith('demo-')) throw new Error('Configura un proyecto demo para los emuladores.')
  return {
    identificadorProyecto,
    ...validarServidorLocal(variablesEntorno.VITE_FIRESTORE_EMULADOR_HOST, variablesEntorno.VITE_FIRESTORE_EMULADOR_PUERTO),
  }
}

export function obtenerBaseDatos() {
  const variablesEntorno = import.meta.env
  const entorno = obtenerEntornoFirebase(variablesEntorno)
  const { identificadorProyecto, servidor, puerto } = validarConfiguracionFirebase(variablesEntorno)
  const nombreAplicacion = `tienda-${entorno}-${identificadorProyecto}-${servidor || 'nube'}-${puerto || ''}`
  const aplicacionExistente = getApps().find((aplicacion) => aplicacion.name === nombreAplicacion)
  const aplicacionFirebase = aplicacionExistente || initializeApp({
    projectId: identificadorProyecto,
    // El identificador demo solo satisface al SDK local; nunca sustituye una clave real.
    apiKey: entorno === 'local' ? identificadorProyecto : variablesEntorno.VITE_FIREBASE_API_KEY,
    authDomain: entorno === 'real' ? variablesEntorno.VITE_FIREBASE_AUTH_DOMAIN : undefined,
    appId: entorno === 'real' ? variablesEntorno.VITE_FIREBASE_APP_ID : undefined,
    messagingSenderId: entorno === 'real' ? variablesEntorno.VITE_FIREBASE_MESSAGING_SENDER_ID : undefined,
  }, nombreAplicacion)
  const baseDatos = getFirestore(aplicacionFirebase)
  if (entorno === 'local' && !aplicacionExistente) connectFirestoreEmulator(baseDatos, servidor, puerto)
  return baseDatos
}

export function validarConfiguracionAutenticacion(variablesEntorno) {
  validarConfiguracionFirebase(variablesEntorno)
  if (obtenerEntornoFirebase(variablesEntorno) === 'real') return null
  return validarServidorLocal(variablesEntorno.VITE_AUTH_EMULADOR_HOST, variablesEntorno.VITE_AUTH_EMULADOR_PUERTO)
}

export let autenticacionFirebase = null

export function obtenerAutenticacion() {
  const configuracionEmulador = validarConfiguracionAutenticacion(import.meta.env)
  autenticacionFirebase = getAuth(obtenerBaseDatos().app)
  if (configuracionEmulador && !autenticacionFirebase.emulatorConfig) {
    connectAuthEmulator(autenticacionFirebase, `http://${configuracionEmulador.servidor}:${configuracionEmulador.puerto}`, { disableWarnings: true })
  }
  return autenticacionFirebase
}

export function validarConfiguracionAlmacenamientoLocal(variablesEntorno) {
  if (obtenerEntornoFirebase(variablesEntorno) !== 'local') {
    throw new Error('La subida de archivos solo está disponible en el entorno local.')
  }
  validarConfiguracionFirebase(variablesEntorno)
  return validarServidorLocal(variablesEntorno.VITE_STORAGE_EMULADOR_HOST, variablesEntorno.VITE_STORAGE_EMULADOR_PUERTO)
}

export function obtenerAlmacenamientoLocal() {
  // La comprobación ocurre antes de obtener una instancia de Storage.
  const { servidor, puerto } = validarConfiguracionAlmacenamientoLocal(import.meta.env)
  const aplicacionFirebase = obtenerBaseDatos().app
  const almacenamiento = getStorage(aplicacionFirebase, `gs://${aplicacionFirebase.options.projectId}.appspot.com`)
  connectStorageEmulator(almacenamiento, servidor, puerto)
  return almacenamiento
}
