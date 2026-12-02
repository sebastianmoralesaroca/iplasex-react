import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { HashRouter } from 'react-router-dom'
import { build as compilar } from 'vite'

test('Android conserva recursos relativos, Bootstrap, CSP y una copia completa en www; web conserva sus rutas', async () => {
  const documentoAndroid = await readFile('dist-android/index.html', 'utf8')
  const documentoWeb = await readFile('dist/index.html', 'utf8')
  assert.match(documentoAndroid, /Content-Security-Policy/)
  assert.match(documentoAndroid, /src="\.\/cordova\.js"/)
  assert.match(documentoWeb, /src="\/assets\//)
  assert.doesNotMatch(documentoWeb, /cordova\.js/)
  for (const referencia of documentoAndroid.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(referencia[1].startsWith('./'), referencia[1])
    // cordova.js se añade durante cordova prepare, no durante Vite.
    if (referencia[1] !== './cordova.js') {
      assert.ok((await readFile(join('dist-android', referencia[1]))).length > 0)
    }
  }
  const archivos = await readdir('dist-android', { recursive: true, withFileTypes: true })
  const archivosDestino = await readdir('aplicacion-movil/www', { recursive: true })
  assert.deepEqual(archivosDestino.sort(), (await readdir('dist-android', { recursive: true })).sort())
  for (const archivo of archivos.filter((entrada) => entrada.isFile())) {
    const ruta = join(archivo.parentPath, archivo.name)
    const rutaDestino = ruta.replace(/^dist-android/, 'aplicacion-movil/www')
    assert.deepEqual(await readFile(rutaDestino), await readFile(ruta))
    if (archivo.name.endsWith('.css')) {
      const estilos = await readFile(ruta, 'utf8')
      assert.match(estilos, /\.btn/)
      assert.match(estilos, /\.navbar/)
      for (const referencia of estilos.matchAll(/url\(["']?([^)'"\s]+)/g)) {
        if (!referencia[1].startsWith('data:')) {
          assert.ok(!referencia[1].startsWith('/'), referencia[1])
          assert.ok((await readFile(new URL(referencia[1], pathToFileURL(resolve(ruta))))).length > 0)
        }
      }
    }
  }
  const imagenes = archivos.filter((archivo) => archivo.name.endsWith('.png'))
  assert.ok(imagenes.length > 0, 'Se incluye la imagen local de los productos')
})

test('Las rutas reales de la tienda y sus enlaces se renderizan con HashRouter', async () => {
  const directorioTemporal = await mkdtemp(join(tmpdir(), 'tienda-rutas-android-'))
  try {
    const compilacion = await compilar({
      logLevel: 'silent',
      build: { ssr: 'src/Aplicacion.jsx', write: false, minify: false },
    })
    await symlink(resolve('node_modules'), join(directorioTemporal, 'node_modules'), 'dir')
    const rutaAplicacion = join(directorioTemporal, 'aplicacion.mjs')
    await writeFile(rutaAplicacion, compilacion.output.find((archivo) => archivo.isEntry).code)
    const { default: Aplicacion } = await import(pathToFileURL(rutaAplicacion).href)
    for (const [ruta, contenido] of [
      ['/', 'Notebook portátil'],
      ['/carrito', 'Tu carrito'],
      ['/registro', 'Crear cuenta'],
      ['/iniciar-sesion', 'Iniciar sesión'],
      ['/finalizar-compra', 'Comprobando sesión'],
      ['/producto/1', 'Notebook portátil'],
      ['/inexistente', 'Página no encontrada'],
    ]) {
      // Simula únicamente la ubicación e historial usados al renderizar en Node.
      // No sustituye una prueba de WebView ni de navegación en dispositivo.
      const ventana = {
        location: new URL(`https://localhost/index.html#${ruta}`),
        history: { state: { idx: 0 } },
        document: { querySelector: () => null },
      }
      const aplicacion = new Aplicacion({})
      aplicacion.state.carrito = [{ id: 1, nombre: 'Notebook portátil', precio: 649990, cantidad: 1 }]
      const documento = renderToStaticMarkup(createElement(HashRouter, { window: ventana }, aplicacion.render()))
      const contenidoPrincipal = documento.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
      assert.ok(contenidoPrincipal?.includes(contenido), `Contenido principal de ${ruta}`)
      assert.match(documento, /href="#\/carrito"/)
      assert.doesNotMatch(documento, /href="\/carrito"/)
    }
  } finally {
    await rm(directorioTemporal, { recursive: true, force: true })
  }
})

test('La plataforma preparada incluye los recursos exactos, el puente Cordova y el origen HTTPS permitido', async () => {
  const directorioAndroid = 'aplicacion-movil/platforms/android/app/src/main'
  const archivos = await readdir('dist-android', { recursive: true, withFileTypes: true })
  for (const archivo of archivos.filter((entrada) => entrada.isFile())) {
    const ruta = join(archivo.parentPath, archivo.name)
    assert.deepEqual(
      await readFile(ruta.replace(/^dist-android/, `${directorioAndroid}/assets/www`)),
      await readFile(ruta),
      `Recurso preparado: ${ruta}`,
    )
  }
  const puente = await readFile(`${directorioAndroid}/assets/www/cordova.js`, 'utf8')
  assert.match(puente, /PLATFORM_VERSION_BUILD_LABEL\s*=\s*['"]14\.0\.0['"]/)
  assert.match(puente, /cordova\.addStickyDocumentEventHandler\('deviceready'\)/)
  for (const ruta of ['aplicacion-movil/config.xml', `${directorioAndroid}/res/xml/config.xml`]) {
    const configuracion = await readFile(ruta, 'utf8')
    assert.match(configuracion, /<content src="index\.html"\s*\/>/)
    assert.match(configuracion, /<allow-navigation href="https:\/\/localhost\/\*"\s*\/>/)
    assert.match(configuracion, /<access origin="https:\/\/localhost"\s*\/>/)
    assert.match(configuracion, /name="scheme" value="https"/)
    assert.match(configuracion, /name="hostname" value="localhost"/)
    assert.match(configuracion, /name="AndroidInsecureFileModeEnabled" value="false"/)
    assert.doesNotMatch(configuracion, /<(?:access|allow-navigation)\s+(?:origin|href)="\*"/)
  }
  const manifiesto = await readFile(`${directorioAndroid}/AndroidManifest.xml`, 'utf8')
  assert.match(manifiesto, /android:usesCleartextTraffic="false"/)
  assert.match(manifiesto, /android.permission.INTERNET/)
})
