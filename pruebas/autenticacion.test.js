import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crearValidadorAutenticacion, validarDatosAutenticacion } from '../src/servicios/validacionAutenticacion.js'
import { obtenerDestinoAutenticacion, traducirErrorAutenticacion } from '../src/servicios/servicioAutenticacion.js'
import { validarConfiguracionAutenticacion } from '../src/servicios/configuracionFirebase.js'

const datosValidos = {
  nombreCompleto: 'Ana Morales', correoElectronico: 'ana@example.com',
  contrasena: 'Prueba123!', confirmarContrasena: 'Prueba123!',
}

test('El registro vacío muestra errores obligatorios en español', () => {
  const validador = crearValidadorAutenticacion()
  validador.showMessages()
  const errores = validarDatosAutenticacion(validador, {
    nombreCompleto: '', correoElectronico: '', contrasena: '', confirmarContrasena: '',
  }, true)
  assert.equal(validador.allValid(), false)
  assert.ok(Object.values(errores).every((mensaje) => mensaje.includes('es obligatorio')))
})

test('Se rechazan correos incorrectos y contraseñas menores de seis caracteres', () => {
  const validador = crearValidadorAutenticacion()
  validador.showMessages()
  const errores = validarDatosAutenticacion(validador, {
    ...datosValidos, correoElectronico: 'correo-invalido', contrasena: '12345', confirmarContrasena: '12345',
  }, true)
  assert.equal(validador.allValid(), false)
  assert.match(errores.correoElectronico, /correo electrónico válido/)
  assert.match(errores.contrasena, /al menos 6 caracteres/)
})

test('Las contraseñas deben coincidir y pueden incluir separadores sin alterar la validación', () => {
  const validador = crearValidadorAutenticacion()
  validador.showMessages()
  let errores = validarDatosAutenticacion(validador, { ...datosValidos, confirmarContrasena: 'Otra123!' }, true)
  assert.equal(validador.allValid(), false)
  assert.match(errores.confirmarContrasena, /deben coincidir/)
  for (const contrasena of ['123456', 'Clave,con|separadores!', ' con espacios ']) {
    errores = validarDatosAutenticacion(validador, { ...datosValidos, contrasena, confirmarContrasena: contrasena }, true)
    assert.equal(validador.allValid(), true)
    assert.equal(errores.confirmarContrasena, undefined)
  }
})

test('El inicio de sesión solo requiere correo y contraseña y acepta datos válidos', () => {
  const validador = crearValidadorAutenticacion()
  validarDatosAutenticacion(validador, {
    ...datosValidos, nombreCompleto: '', confirmarContrasena: '',
  }, false)
  assert.equal(validador.allValid(), true)
})

test('Los mensajes de error no exponen la respuesta del proveedor', () => {
  assert.match(traducirErrorAutenticacion({ code: 'auth/email-already-in-use' }), /ya está registrado/)
  assert.match(traducirErrorAutenticacion({ code: 'auth/invalid-credential' }), /incorrectos/)
  assert.doesNotMatch(traducirErrorAutenticacion({ message: 'dato-sensible-de-prueba' }), /dato-sensible/)
})

test('Se conserva el destino de compra y se rechazan destinos externos', () => {
  assert.equal(obtenerDestinoAutenticacion({ destino: '/finalizar-compra' }), '/finalizar-compra')
  assert.equal(obtenerDestinoAutenticacion({ destino: 'https://otro-sitio.example' }), '/')
  assert.equal(obtenerDestinoAutenticacion({ destino: '//otro-sitio.example' }), '/')
  assert.equal(obtenerDestinoAutenticacion(null), '/')
})

test('En modo local Authentication exige un emulador local y un proyecto demo', () => {
  const entorno = {
    VITE_ENTORNO_FIREBASE: 'local', VITE_FIREBASE_PROJECT_ID_LOCAL: 'demo-tienda-online',
    VITE_FIRESTORE_EMULADOR_HOST: '127.0.0.1', VITE_FIRESTORE_EMULADOR_PUERTO: '8080',
    VITE_AUTH_EMULADOR_HOST: '127.0.0.1', VITE_AUTH_EMULADOR_PUERTO: '9099',
  }
  assert.deepEqual(validarConfiguracionAutenticacion(entorno), { servidor: '127.0.0.1', puerto: 9099 })
  assert.throws(() => validarConfiguracionAutenticacion({ ...entorno, VITE_ENTORNO_FIREBASE: 'invalido' }))
  assert.throws(() => validarConfiguracionAutenticacion({ ...entorno, VITE_AUTH_EMULADOR_HOST: 'servidor-remoto.example' }))
  assert.throws(() => validarConfiguracionAutenticacion({ ...entorno, VITE_AUTH_EMULADOR_PUERTO: '0' }))
  assert.throws(() => validarConfiguracionAutenticacion({ ...entorno, VITE_FIREBASE_PROJECT_ID_LOCAL: 'proyecto-real' }))
})
