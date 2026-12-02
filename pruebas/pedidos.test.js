import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serverTimestamp } from 'firebase/firestore'
import { crearDatosPedido as crearDatosPedidoOriginal } from '../src/servicios/servicioPedidos.js'
import { validarConfiguracionFirebase } from '../src/servicios/configuracionFirebase.js'

function crearDatosPedido(cliente, carrito) {
  return crearDatosPedidoOriginal(cliente, carrito, 'usuario-prueba')
}

const cliente = Object.freeze({
  nombreCompleto: '  Ana Morales  ',
  correoElectronico: 'ana@example.com',
  telefono: '+56 9 1234 5678',
  direccion: 'Calle Central 123',
  comuna: 'Santiago',
  observaciones: ' Entregar por la tarde ',
})
const carrito = Object.freeze([
  Object.freeze({ id: 1, nombre: 'Teclado', precio: 20000, cantidad: 2, imagen: '/imagen.png' }),
  Object.freeze({ id: 2, nombre: 'Mouse', precio: 10000, cantidad: 1, imagen: '/imagen.png' }),
])
const entornoLocal = {
  VITE_ENTORNO_FIREBASE: 'local',
  VITE_FIREBASE_PROJECT_ID_LOCAL: 'demo-tienda-online',
  VITE_FIRESTORE_EMULADOR_HOST: '127.0.0.1',
  VITE_FIRESTORE_EMULADOR_PUERTO: '8080',
}

test('El pedido incluye cliente, productos, cantidades, precios, subtotales y total calculado', () => {
  const pedido = crearDatosPedido(cliente, carrito)
  assert.equal(pedido.nombreCompleto, 'Ana Morales')
  assert.equal(pedido.correoElectronico, cliente.correoElectronico)
  assert.equal(pedido.telefono, cliente.telefono)
  assert.equal(pedido.direccion, cliente.direccion)
  assert.equal(pedido.comuna, cliente.comuna)
  assert.equal(pedido.observaciones, 'Entregar por la tarde')
  assert.deepEqual(pedido.productos, [
    { id: 1, nombre: 'Teclado', precioUnitario: 20000, cantidad: 2, subtotal: 40000 },
    { id: 2, nombre: 'Mouse', precioUnitario: 10000, cantidad: 1, subtotal: 10000 },
  ])
  assert.equal(pedido.total, 50000)
  assert.equal(pedido.estado, 'pendiente')
  assert.equal(pedido.idUsuario, 'usuario-prueba')
  assert.equal(pedido.contrasena, undefined)
  assert.equal(pedido.fechaCreacion.isEqual(serverTimestamp()), true)
  assert.equal(carrito.length, 2)
  assert.equal(carrito[0].cantidad, 2)
})

test('Los datos de cliente inválidos y el carrito vacío no pueden convertirse en pedidos', () => {
  assert.throws(() => crearDatosPedido({ ...cliente, correoElectronico: 'incorrecto' }, carrito))
  assert.throws(() => crearDatosPedido(cliente, []), /vacío/)
})

test('No se guardan cantidades, precios ni totales inconsistentes', () => {
  for (const cantidad of [0, -1, 1.5, NaN]) {
    assert.throws(() => crearDatosPedido(cliente, [{ ...carrito[0], cantidad }]))
  }
  for (const precio of [-1, Infinity, NaN, 1.5]) {
    assert.throws(() => crearDatosPedido(cliente, [{ ...carrito[0], precio }]))
  }
  assert.throws(() => crearDatosPedido(cliente, [{ ...carrito[0], precio: Number.MAX_SAFE_INTEGER, cantidad: 2 }]))
})

test('La configuración local admite un proyecto demo sin credenciales', () => {
  assert.deepEqual(validarConfiguracionFirebase(entornoLocal), {
    identificadorProyecto: 'demo-tienda-online', servidor: '127.0.0.1', puerto: 8080,
  })
})

test('Un entorno desconocido o un proyecto local no demo bloquea la inicialización', () => {
  assert.throws(() => validarConfiguracionFirebase({ ...entornoLocal, VITE_ENTORNO_FIREBASE: 'desconocido' }))
  assert.throws(() => validarConfiguracionFirebase({ ...entornoLocal, VITE_FIREBASE_PROJECT_ID_LOCAL: 'proyecto-real' }))
  assert.throws(() => validarConfiguracionFirebase({}))
})

test('La configuración rechaza servidores remotos y puertos inválidos', () => {
  assert.throws(() => validarConfiguracionFirebase({ ...entornoLocal, VITE_FIRESTORE_EMULADOR_HOST: '0.0.0.0' }))
  assert.throws(() => validarConfiguracionFirebase({ ...entornoLocal, VITE_FIRESTORE_EMULADOR_HOST: 'firestore.googleapis.com' }))
  for (const puerto of ['0', '-1', '65536', 'abc', '1.5']) {
    assert.throws(() => validarConfiguracionFirebase({ ...entornoLocal, VITE_FIRESTORE_EMULADOR_PUERTO: puerto }))
  }
})

test('Un pedido sin identificador de usuario es rechazado', () => {
  for (const identificador of [undefined, null, '', '   ']) {
    assert.throws(() => crearDatosPedidoOriginal(cliente, carrito, identificador), /iniciar sesión/)
  }
})

test('Los pedidos sin comprobantes respetan exactamente el esquema permitido por las reglas', () => {
  const pedido = crearDatosPedido({ ...cliente, contrasena: 'no-guardar' }, carrito)
  const camposPermitidos = [
    'idUsuario', 'nombreCompleto', 'correoElectronico', 'telefono', 'direccion',
    'comuna', 'observaciones', 'productos', 'total', 'fechaCreacion', 'estado',
  ]
  assert.deepEqual(Object.keys(pedido).sort(), camposPermitidos.sort())
  for (const campo of ['nombreCompleto', 'correoElectronico', 'telefono', 'direccion', 'comuna', 'observaciones']) {
    assert.equal(typeof pedido[campo], 'string')
  }
  assert.equal(Number.isSafeInteger(pedido.total), true)
  assert.equal(pedido.comprobante, undefined)
  assert.equal(pedido.contrasena, undefined)
})
