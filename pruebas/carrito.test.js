import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { Link, MemoryRouter, NavLink, Route, Routes, matchPath } from 'react-router-dom'
import { build } from 'vite'
import { crearValidadorCompra, validarDatosCompra } from '../src/servicios/validacionCompra.js'

let Aplicacion
let directorioTemporal

before(async () => {
  // Compila los componentes reales para probarlos con Node sin añadir dependencias.
  const compilacion = await build({
    logLevel: 'silent',
    build: { ssr: 'src/Aplicacion.jsx', write: false, minify: false },
  })
  const archivoCompilado = compilacion.output.find((archivo) => archivo.type === 'chunk' && archivo.isEntry)
  directorioTemporal = await mkdtemp(join(tmpdir(), 'pruebas-carrito-'))
  await symlink(resolve('node_modules'), join(directorioTemporal, 'node_modules'), 'dir')
  const rutaAplicacion = join(directorioTemporal, 'aplicacion.mjs')
  await writeFile(rutaAplicacion, archivoCompilado.code)
  Aplicacion = (await import(pathToFileURL(rutaAplicacion).href)).default
})

after(async () => {
  if (directorioTemporal) await rm(directorioTemporal, { recursive: true, force: true })
})

function crearEscenario(autenticar = false) {
  const actualizacionesPendientes = []
  const actualizador = {
    enqueueSetState(instancia, actualizacion) {
      actualizacionesPendientes.push(actualizacion)
    },
  }
  const aplicacion = new Aplicacion({}, null, actualizador)

  function procesarActualizaciones() {
    // Simula la cola de React y congela el estado anterior para detectar mutaciones.
    while (actualizacionesPendientes.length > 0) {
      aplicacion.state.carrito.forEach(Object.freeze)
      Object.freeze(aplicacion.state.carrito)
      Object.freeze(aplicacion.state)
      const actualizacion = actualizacionesPendientes.shift()
      const cambios = typeof actualizacion === 'function'
        ? actualizacion(aplicacion.state, aplicacion.props)
        : actualizacion
      aplicacion.state = { ...aplicacion.state, ...cambios }
    }
  }

  if (autenticar) {
    aplicacion.actualizarUsuarioAutenticado({ uid: 'usuario-prueba', displayName: 'Ana Morales', email: 'ana@example.com' })
    procesarActualizaciones()
  }
  return { aplicacion, procesarActualizaciones }
}

function renderizarRuta(aplicacion, ruta = '/') {
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [ruta] }, aplicacion.render()))
}

function obtenerBotones(elemento, ruta = '/') {
  if (elemento == null || typeof elemento !== 'object') return []
  if (Array.isArray(elemento)) return elemento.flatMap((hijo) => obtenerBotones(hijo, ruta))
  if (elemento.type === Link || elemento.type === NavLink) return []
  if (elemento.type?.displayName === 'Button') {
    return elemento.props.as === Link ? [] : [elemento]
  }
  if (elemento.type === Routes) {
    const rutaSeleccionada = elemento.props.children.find((hijo) =>
      hijo.type === Route && matchPath(hijo.props.path, ruta),
    )
    return obtenerBotones(rutaSeleccionada?.props.element, ruta)
  }
  if (typeof elemento.type === 'function') {
    return obtenerBotones(elemento.type(elemento.props), ruta)
  }
  if (elemento.type === 'button') return [elemento]
  return obtenerBotones(elemento.props?.children, ruta)
}

const productoPrueba = Object.freeze({
  id: 101,
  nombre: 'Teclado de prueba',
  descripcion: 'Producto para verificar las operaciones del carrito.',
  precio: 10000,
  imagen: '/src/recursos/imagen.png',
})
const segundoProducto = Object.freeze({ ...productoPrueba, id: 102, precio: 5000 })

test('El estado inicial muestra el carrito vacío y conserva el catálogo', () => {
  const { aplicacion } = crearEscenario()
  assert.deepEqual(aplicacion.state.carrito, [])
  assert.equal(aplicacion.calcularTotal(), 0)
  const contenido = renderizarRuta(aplicacion)
  assert.match(renderizarRuta(aplicacion, '/carrito'), /El carrito está vacío/)
  assert.doesNotMatch(contenido, /El carrito está vacío/)
  assert.match(contenido, /Bienvenido a nuestra tienda/)
  assert.equal(obtenerBotones(aplicacion.render()).length, 6)
})

test('Agregar repetidamente acumula cantidades sin duplicar ni modificar el producto original', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(segundoProducto)
  procesarActualizaciones()
  assert.deepEqual(aplicacion.state.carrito.map(({ id, cantidad }) => ({ id, cantidad })), [
    { id: 101, cantidad: 2 }, { id: 102, cantidad: 1 },
  ])
  assert.equal(productoPrueba.cantidad, undefined)
  assert.equal(aplicacion.calcularTotal(), 25000)
})

test('Aumentar y disminuir respetan las actualizaciones consecutivas', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.aumentarCantidad(101)
  aplicacion.aumentarCantidad(101)
  aplicacion.disminuirCantidad(101)
  procesarActualizaciones()
  assert.equal(aplicacion.state.carrito[0].cantidad, 2)
  assert.equal(aplicacion.calcularTotal(), 20000)
})

test('Disminuir hasta cero elimina el producto y conserva los demás', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(segundoProducto)
  aplicacion.disminuirCantidad(101)
  aplicacion.disminuirCantidad(101)
  procesarActualizaciones()
  assert.deepEqual(aplicacion.state.carrito.map((producto) => producto.id), [102])
  assert.equal(aplicacion.calcularTotal(), 5000)
})

test('Eliminar retira todas las unidades y los identificadores desconocidos no afectan el carrito', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(segundoProducto)
  aplicacion.eliminarProducto(101)
  aplicacion.eliminarProducto(999)
  aplicacion.aumentarCantidad(999)
  aplicacion.disminuirCantidad(999)
  procesarActualizaciones()
  assert.deepEqual(aplicacion.state.carrito, [{ ...segundoProducto, cantidad: 1 }])
})

test('Vaciar restablece el total y permite agregar productos nuevamente', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.vaciarCarrito()
  procesarActualizaciones()
  assert.deepEqual(aplicacion.state.carrito, [])
  assert.equal(aplicacion.calcularTotal(), 0)
  aplicacion.agregarProducto(segundoProducto)
  procesarActualizaciones()
  assert.equal(aplicacion.state.carrito[0].cantidad, 1)
})

test('Los callbacks del catálogo y del carrito conectan todas las operaciones y muestran los importes', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  const pulsarBoton = (identificador, ruta = '/carrito') => {
    const boton = obtenerBotones(aplicacion.render(), ruta).find((elemento) =>
      elemento.props['aria-label'] === identificador || elemento.props.children === identificador,
    )
    assert.ok(boton, `Se encontró el botón ${identificador}`)
    boton.props.onClick()
    procesarActualizaciones()
  }

  pulsarBoton('Agregar al carrito', '/')
  const producto = aplicacion.state.carrito[0]
  pulsarBoton(`Aumentar cantidad de ${producto.nombre}`)
  assert.equal(aplicacion.state.carrito[0].cantidad, 2)
  const contenido = renderizarRuta(aplicacion, '/carrito')
  assert.match(contenido, /Precio unitario/)
  assert.match(contenido, /\$649\.990 CLP/)
  assert.match(contenido, /Subtotal/)
  assert.match(contenido, /\$1\.299\.980 CLP/)
  assert.match(contenido, /Total de la compra: \$1\.299\.980 CLP/)
  assert.doesNotMatch(contenido, /El carrito está vacío/)
  pulsarBoton(`Disminuir cantidad de ${producto.nombre}`)
  assert.equal(aplicacion.state.carrito[0].cantidad, 1)
  pulsarBoton(`Eliminar ${producto.nombre} del carrito`)
  assert.equal(aplicacion.state.carrito.length, 0)
  pulsarBoton('Agregar al carrito', '/')
  pulsarBoton('Vaciar carrito')
  assert.match(renderizarRuta(aplicacion, '/carrito'), /El carrito está vacío/)
})

test('Las rutas muestran el catálogo, los seis detalles y los mensajes para rutas inexistentes', () => {
  const { aplicacion } = crearEscenario()
  const catalogo = renderizarRuta(aplicacion, '/')
  assert.equal((catalogo.match(/Ver detalles/g) || []).length, 6)
  for (let idProducto = 1; idProducto <= 6; idProducto += 1) {
    const detalle = renderizarRuta(aplicacion, `/producto/${idProducto}`)
    assert.match(detalle, /Agregar al carrito/)
    assert.match(detalle, /Volver al catálogo/)
    assert.doesNotMatch(detalle, /Producto no encontrado/)
  }
  assert.match(renderizarRuta(aplicacion, '/producto/999'), /Producto no encontrado/)
  assert.match(renderizarRuta(aplicacion, '/producto/1abc'), /Producto no encontrado/)
  assert.match(renderizarRuta(aplicacion, '/ruta-inexistente'), /Página no encontrada/)
})

test('Cambiar la ruta conserva los productos y el contador suma las unidades', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(segundoProducto)
  procesarActualizaciones()
  const carritoAnterior = aplicacion.state.carrito
  for (const ruta of ['/', '/producto/1', '/carrito', '/']) {
    const contenido = renderizarRuta(aplicacion, ruta)
    assert.match(contenido, /Carrito \(<span aria-live="polite">3<\/span>\)/)
    assert.equal(aplicacion.state.carrito, carritoAnterior)
  }
  const contenidoCarrito = renderizarRuta(aplicacion, '/carrito')
  assert.match(contenidoCarrito, /Cantidad: 2/)
  assert.match(contenidoCarrito, /Total de la compra: \$25\.000 CLP/)
})

test('El carrito vacío deshabilita finalizar compra e impide mostrar el formulario', () => {
  const { aplicacion } = crearEscenario()
  const carrito = renderizarRuta(aplicacion, '/carrito')
  assert.match(carrito, /<button[^>]*disabled=""[^>]*>Finalizar compra<\/button>/)
  assert.doesNotMatch(carrito, /href="\/finalizar-compra"/)
  const finalizarCompra = renderizarRuta(aplicacion, '/finalizar-compra')
  assert.doesNotMatch(finalizarCompra, /<form/)
  assert.doesNotMatch(finalizarCompra, /Datos del cliente/)
})

test('Finalizar compra muestra los seis campos controlados y el resumen con cantidades y total', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario(true)
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.agregarProducto(segundoProducto)
  procesarActualizaciones()
  const contenido = renderizarRuta(aplicacion, '/finalizar-compra')
  for (const nombreCampo of ['nombreCompleto', 'correoElectronico', 'telefono', 'direccion', 'comuna']) {
    const valorEsperado = nombreCampo === 'nombreCompleto' ? 'Ana Morales' : nombreCampo === 'correoElectronico' ? 'ana@example.com' : ''
    assert.match(contenido, new RegExp(`<input[^>]*name="${nombreCampo}"[^>]*value="${valorEsperado}"`))
    assert.match(contenido, new RegExp(`<label[^>]*for="${nombreCampo}"[^>]*>`))
  }
  assert.match(contenido, /<textarea[^>]*name="observaciones"/)
  assert.match(contenido, /Resumen de la compra/)
  assert.match(contenido, /Cantidad: 2/)
  assert.match(contenido, /Subtotal: \$20\.000 CLP/)
  assert.match(contenido, /Subtotal: \$5\.000 CLP/)
  assert.match(contenido, /Total de la compra: \$25\.000 CLP/)
  assert.match(contenido, /type="submit"/)
  assert.match(renderizarRuta(aplicacion, '/carrito'), /href="\/finalizar-compra"/)
  assert.equal(aplicacion.state.carrito.length, 2)
})

test('La protección del formulario se restablece después de vaciar el carrito', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario(true)
  aplicacion.agregarProducto(productoPrueba)
  procesarActualizaciones()
  assert.match(renderizarRuta(aplicacion, '/finalizar-compra'), /<form/)
  aplicacion.vaciarCarrito()
  procesarActualizaciones()
  assert.doesNotMatch(renderizarRuta(aplicacion, '/finalizar-compra'), /<form/)
})

const datosClienteValidos = {
  nombreCompleto: 'María González',
  correoElectronico: 'maria@example.com',
  telefono: '+56 9 1234 5678',
  direccion: 'Avenida Central 123',
  comuna: 'Santiago',
  observaciones: '',
}

test('Los campos vacíos bloquean la validación y muestran cinco errores en español al solicitarlos', () => {
  const validador = crearValidadorCompra()
  const datosVacios = Object.fromEntries(Object.keys(datosClienteValidos).map((campo) => [campo, '']))
  const erroresOcultos = validarDatosCompra(validador, datosVacios)
  assert.equal(validador.allValid(), false)
  assert.ok(Object.values(erroresOcultos).every((mensaje) => mensaje == null))
  validador.showMessages()
  const errores = validarDatosCompra(validador, datosVacios)
  for (const campo of ['nombreCompleto', 'correoElectronico', 'telefono', 'direccion', 'comuna']) {
    assert.match(errores[campo], /es obligatorio/)
  }
  assert.equal(errores.observaciones, undefined)
})

test('Los datos incorrectos producen los mensajes de formato y longitud correspondientes', () => {
  const validador = crearValidadorCompra()
  validador.showMessages()
  const errores = validarDatosCompra(validador, {
    nombreCompleto: 'Ab',
    correoElectronico: 'correo-invalido',
    telefono: '12345',
    direccion: 'Calle'.slice(0, 4),
    comuna: '   ',
    observaciones: 'a'.repeat(301),
  })
  assert.equal(validador.allValid(), false)
  assert.match(errores.nombreCompleto, /al menos 3 caracteres/)
  assert.match(errores.correoElectronico, /correo electrónico válido/)
  assert.match(errores.telefono, /teléfono chileno válido/)
  assert.match(errores.direccion, /al menos 5 caracteres/)
  assert.match(errores.comuna, /es obligatorio/)
  assert.match(errores.observaciones, /300 caracteres/)
})

test('Corregir los campos elimina los mensajes y habilita una validación completa correcta', () => {
  const validador = crearValidadorCompra()
  validador.showMessages()
  validarDatosCompra(validador, { ...datosClienteValidos, correoElectronico: 'incorrecto' })
  assert.equal(validador.allValid(), false)
  const errores = validarDatosCompra(validador, datosClienteValidos)
  assert.equal(validador.allValid(), true)
  assert.ok(Object.values(errores).every((mensaje) => mensaje == null))
})

test('El teléfono admite formatos chilenos nacionales e internacionales y rechaza los incorrectos', () => {
  for (const telefono of ['912345678', '+56912345678', '56912345678', '+56 9 1234 5678', '2 2345 6789', '+56 (2) 2345-6789']) {
    const validador = crearValidadorCompra()
    validarDatosCompra(validador, { ...datosClienteValidos, telefono })
    assert.equal(validador.allValid(), true, `Teléfono admitido: ${telefono}`)
  }
  for (const telefono of ['12345678', '012345678', '+54 9 1234 5678', '+56 9 abc4 5678', '9123456789', '+912345678']) {
    const validador = crearValidadorCompra()
    validarDatosCompra(validador, { ...datosClienteValidos, telefono })
    assert.equal(validador.allValid(), false, `Teléfono rechazado: ${telefono}`)
  }
})

test('Observaciones es opcional, admite 300 caracteres y rechaza 301', () => {
  for (const longitud of [0, 300, 301]) {
    const validador = crearValidadorCompra()
    validarDatosCompra(validador, { ...datosClienteValidos, observaciones: 'a'.repeat(longitud) })
    assert.equal(validador.allValid(), longitud <= 300)
  }
})

test('Las longitudes mínimas ignoran espacios al principio y al final', () => {
  const validador = crearValidadorCompra()
  validarDatosCompra(validador, { ...datosClienteValidos, nombreCompleto: ' a ', direccion: ' ab ' })
  assert.equal(validador.allValid(), false)
  validarDatosCompra(validador, { ...datosClienteValidos, nombreCompleto: 'Ana', direccion: '12345' })
  assert.equal(validador.allValid(), true)
})

test('Registro e inicio de sesión muestran los campos y enlaces correspondientes', () => {
  const { aplicacion } = crearEscenario()
  const registro = renderizarRuta(aplicacion, '/registro')
  assert.match(registro, /name="nombreCompleto"/)
  assert.match(registro, /name="confirmarContrasena"/)
  assert.match(registro, /type="password"/)
  const inicioSesion = renderizarRuta(aplicacion, '/iniciar-sesion')
  assert.match(inicioSesion, /name="correoElectronico"/)
  assert.match(inicioSesion, /name="contrasena"/)
  assert.doesNotMatch(inicioSesion, /name="confirmarContrasena"/)
})

test('La compra espera la sesión y bloquea el formulario para visitantes', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  procesarActualizaciones()
  assert.match(renderizarRuta(aplicacion, '/finalizar-compra'), /Comprobando sesión/)
  aplicacion.actualizarUsuarioAutenticado(null)
  procesarActualizaciones()
  assert.doesNotMatch(renderizarRuta(aplicacion, '/finalizar-compra'), /<form/)
  assert.equal(aplicacion.state.carrito.length, 1)
})

test('Cambiar la sesión conserva el carrito, actualiza la barra y completa nombre y correo', () => {
  const { aplicacion, procesarActualizaciones } = crearEscenario()
  aplicacion.agregarProducto(productoPrueba)
  aplicacion.actualizarUsuarioAutenticado(null)
  procesarActualizaciones()
  assert.match(renderizarRuta(aplicacion), /Iniciar sesión/)
  const carritoAnterior = aplicacion.state.carrito
  aplicacion.actualizarUsuarioAutenticado({ uid: 'usuario-prueba', displayName: 'Ana Morales', email: 'ana@example.com' })
  procesarActualizaciones()
  assert.equal(aplicacion.state.carrito, carritoAnterior)
  assert.match(renderizarRuta(aplicacion), /Cerrar sesión/)
  const compra = renderizarRuta(aplicacion, '/finalizar-compra')
  assert.match(compra, /value="Ana Morales"/)
  assert.match(compra, /value="ana@example.com"/)
  aplicacion.actualizarUsuarioAutenticado(null)
  procesarActualizaciones()
  assert.equal(aplicacion.state.carrito, carritoAnterior)
})

test('Al desmontar la aplicación se cancela la observación de la sesión', () => {
  const { aplicacion } = crearEscenario()
  let cancelaciones = 0
  aplicacion.cancelarObservacionSesion = () => { cancelaciones += 1 }
  aplicacion.componentWillUnmount()
  assert.equal(cancelaciones, 1)
  assert.equal(aplicacion.componenteActivo, false)
})
