import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarConfiguracionFirebase, validarConfiguracionAutenticacion, validarConfiguracionAlmacenamientoLocal } from '../src/servicios/configuracionFirebase.js'

const entornoRealPrueba = {
  VITE_ENTORNO_FIREBASE: 'real',
  VITE_FIREBASE_PROJECT_ID: 'tienda-online-c2fdd',
  // Valores sintéticos exclusivos de estas pruebas; no inicializan servicios.
  VITE_FIREBASE_API_KEY: 'valor-sintetico-de-prueba',
  VITE_FIREBASE_AUTH_DOMAIN: 'dominio-de-prueba.example',
  VITE_FIREBASE_APP_ID: 'aplicacion-de-prueba',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'remitente-de-prueba',
}

test('El modo real valida los parámetros y no configura emuladores para Auth ni Firestore', () => {
  assert.deepEqual(validarConfiguracionFirebase(entornoRealPrueba), {
    identificadorProyecto: 'tienda-online-c2fdd', servidor: null, puerto: null,
  })
  assert.equal(validarConfiguracionAutenticacion(entornoRealPrueba), null)
})

test('Los parámetros reales faltantes bloquean la inicialización sin sustituirlos por valores demo', () => {
  for (const campo of ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID']) {
    assert.throws(() => validarConfiguracionFirebase({ ...entornoRealPrueba, [campo]: '' }), /Faltan parámetros/)
  }
  assert.throws(() => validarConfiguracionFirebase({ ...entornoRealPrueba, VITE_FIREBASE_PROJECT_ID: 'otro-proyecto' }))
})

test('Storage se bloquea siempre en el entorno real, aunque existan parámetros válidos', () => {
  assert.throws(() => validarConfiguracionAlmacenamientoLocal(entornoRealPrueba), /solo está disponible en el entorno local/)
})

test('Storage local requiere un proyecto demo y una dirección local', () => {
  const entornoLocal = {
    VITE_ENTORNO_FIREBASE: 'local', VITE_FIREBASE_PROJECT_ID_LOCAL: 'demo-tienda-online',
    VITE_FIRESTORE_EMULADOR_HOST: '127.0.0.1', VITE_FIRESTORE_EMULADOR_PUERTO: '8080',
    VITE_STORAGE_EMULADOR_HOST: '127.0.0.1', VITE_STORAGE_EMULADOR_PUERTO: '9199',
  }
  assert.deepEqual(validarConfiguracionAlmacenamientoLocal(entornoLocal), { servidor: '127.0.0.1', puerto: 9199 })
  assert.throws(() => validarConfiguracionAlmacenamientoLocal({ ...entornoLocal, VITE_STORAGE_EMULADOR_HOST: 'servidor-remoto.example' }))
  assert.throws(() => validarConfiguracionAlmacenamientoLocal({ ...entornoLocal, VITE_FIREBASE_PROJECT_ID_LOCAL: 'tienda-online-c2fdd' }))
})
