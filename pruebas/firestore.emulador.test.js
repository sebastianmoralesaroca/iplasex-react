import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { getApps, deleteApp } from 'firebase/app'
import { addDoc, collection, doc, getDocFromServer, getDocs, query, updateDoc, where } from 'firebase/firestore'
import { build } from 'vite'

test('Authentication y Firestore permiten pedidos propios y rechazan accesos ajenos y anónimos', async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
  await Promise.all([8080, 9099].map((puerto) => fetch(`http://127.0.0.1:${puerto}/`, { signal: AbortSignal.timeout(3000) })))
  const directorioTemporal = await mkdtemp(join(tmpdir(), 'pruebas-firebase-'))
  let cancelarObservacion
  try {
    const compilacion = await build({
      logLevel: 'silent',
      build: { ssr: 'pruebas/entradaEmuladores.js', write: false, minify: false },
    })
    const archivoCompilado = compilacion.output.find((archivo) => archivo.type === 'chunk' && archivo.isEntry)
    await symlink(resolve('node_modules'), join(directorioTemporal, 'node_modules'), 'dir')
    const rutaServicio = join(directorioTemporal, 'servicios.mjs')
    await writeFile(rutaServicio, archivoCompilado.code)
    const servicios = await import(pathToFileURL(rutaServicio).href)
    const baseDatos = servicios.obtenerBaseDatos()
    const autenticacion = servicios.obtenerAutenticacion()
    await servicios.cerrarSesion()
    const sesionesObservadas = []
    cancelarObservacion = servicios.observarSesion((usuario) => sesionesObservadas.push(usuario?.uid || null))
    const cliente = {
      nombreCompleto: 'Cliente de Prueba', correoElectronico: 'prueba@example.com',
      telefono: '+56 9 1234 5678', direccion: 'Dirección de prueba 123', comuna: 'Santiago', observaciones: '',
    }
    const carrito = [{ id: 1, nombre: 'Teclado de prueba', precio: 10000, cantidad: 2 }]
    const correoPrincipal = `cliente-${randomUUID()}@example.com`
    const contrasenaPrueba = 'ClaveDePrueba123!'
    await assert.rejects(servicios.guardarPedido(cliente, carrito), /iniciar sesión/)
    await assert.rejects(getDocFromServer(doc(baseDatos, 'pedidos', 'pedido-inexistente')), { code: 'permission-denied' })
    await assert.rejects(addDoc(collection(baseDatos, 'pedidos'), servicios.crearDatosPedido(cliente, carrito, 'sin-sesion')), { code: 'permission-denied' })

    const usuario = await servicios.registrarUsuario('Cliente de Prueba', correoPrincipal, contrasenaPrueba)
    assert.equal(usuario.displayName, 'Cliente de Prueba')
    assert.equal(autenticacion.currentUser.uid, usuario.uid)
    const idPedido = await servicios.guardarPedido(cliente, carrito)
    const referenciaPedido = doc(baseDatos, 'pedidos', idPedido)
    const pedido = (await getDocFromServer(referenciaPedido)).data()
    assert.equal(pedido.idUsuario, usuario.uid)
    assert.equal(pedido.estado, 'pendiente')
    assert.equal(pedido.total, 20000)
    assert.equal(pedido.productos[0].subtotal, 20000)
    assert.ok(pedido.fechaCreacion.toMillis() > 0)
    assert.equal(pedido.contrasena, undefined)
    assert.equal(carrito.length, 1)
    const propios = await getDocs(query(collection(baseDatos, 'pedidos'), where('idUsuario', '==', usuario.uid)))
    assert.equal(propios.size, 1)
    await assert.rejects(getDocs(collection(baseDatos, 'pedidos')), { code: 'permission-denied' })
    await assert.rejects(addDoc(collection(baseDatos, 'pedidos'), servicios.crearDatosPedido(cliente, carrito, 'otro-usuario')), { code: 'permission-denied' })
    await assert.rejects(updateDoc(referenciaPedido, { idUsuario: 'otro-usuario' }), { code: 'permission-denied' })
    await servicios.cerrarSesion()
    await assert.rejects(getDocFromServer(referenciaPedido), { code: 'permission-denied' })
    const segundoUsuario = await servicios.registrarUsuario('Segundo Cliente', `segundo-${randomUUID()}@example.com`, contrasenaPrueba)
    await assert.rejects(getDocFromServer(referenciaPedido), { code: 'permission-denied' })
    const pedidosSegundoUsuario = await getDocs(query(collection(baseDatos, 'pedidos'), where('idUsuario', '==', segundoUsuario.uid)))
    assert.equal(pedidosSegundoUsuario.size, 0)
    await servicios.cerrarSesion()
    await assert.rejects(servicios.iniciarSesion(correoPrincipal, 'ClaveIncorrecta123!'))
    const usuarioConectado = await servicios.iniciarSesion(correoPrincipal, contrasenaPrueba)
    assert.equal(usuarioConectado.uid, usuario.uid)
    assert.equal((await getDocFromServer(referenciaPedido)).exists(), true)
    assert.ok(sesionesObservadas.includes(usuario.uid))
    assert.ok(sesionesObservadas.includes(null))
  } finally {
    cancelarObservacion?.()
    await Promise.all(getApps().filter((aplicacion) => aplicacion.name.startsWith('tienda-local-demo-')).map(deleteApp))
    await rm(directorioTemporal, { recursive: true, force: true })
  }
})
