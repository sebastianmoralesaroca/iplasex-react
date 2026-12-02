import { cp, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { build as compilar } from 'vite'

const directorioProyecto = fileURLToPath(new URL('../', import.meta.url))
const directorioCompilado = new URL('../dist-android/', import.meta.url)
const directorioDestino = new URL('../aplicacion-movil/www/', import.meta.url)

// Si la compilación falla, se conserva la versión anterior de www.
await compilar({ root: directorioProyecto, mode: 'android' })
const documento = await readFile(new URL('index.html', directorioCompilado), 'utf8')
if (!documento.includes('./cordova.js') || !documento.includes('Content-Security-Policy')) {
  throw new Error('La compilación no contiene la entrada segura de Cordova.')
}
await rm(directorioDestino, { recursive: true, force: true })
await cp(directorioCompilado, directorioDestino, { recursive: true })
// Actualizar también assets/www, cordova.js y la configuración nativa.
// Copiar solo a www deja Android Studio usando la preparación anterior.
execFileSync('cordova', ['prepare', 'android'], {
  cwd: fileURLToPath(new URL('../aplicacion-movil/', import.meta.url)),
  stdio: 'inherit',
})
console.log('Tienda Android compilada y sincronizada en www y en la plataforma Android.')
