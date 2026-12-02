# Tienda React en Cordova Android

Estado revisado el 2 de diciembre de 2026. Se reutilizan el proyecto React de
la raíz y el proyecto Cordova de `aplicacion-movil/`, con Android 14.0.0 instalado.
La tienda sustituye la pantalla de ejemplo de Cordova en `www/`.

## Entorno de compilación

Desde la raíz del proyecto, en Bash:

```bash
source ./android-env.sh
```

Usar `source` para conservar las variables en la terminal y sus procesos hijos.
No se modifican las alternativas globales de Java ni `~/.bashrc`.

| Variable | Valor |
| --- | --- |
| JAVA_HOME y CORDOVA_JAVA_HOME | `/usr/lib/jvm/java-17-openjdk-amd64` |
| ANDROID_HOME y ANDROID_SDK_ROOT | `/home/gemi/Android/Sdk` |
| GRADLE_HOME | `/opt/gradle/gradle-8.13` |
| GRADLE_USER_HOME | `$HOME/.gradle-tienda` |
| npm_config_cache | `.cache/npm` dentro del proyecto |

La activación da prioridad al JDK 17, Gradle, Platform Tools, Command-line Tools,
Android Emulator y Android Studio. Elimina entradas duplicadas y vacías de PATH.
Se comprobó que once activaciones mantienen exactamente el mismo PATH, con
23 entradas únicas. También se comprobó la sintaxis de ambos scripts Bash.

Cordova configura SDK de compilación y destino 35, Build Tools 35.0.0 y Gradle
8.13. `cordova requirements android` detectó JDK 17, SDK, plataforma y Gradle.

## Compilar y sincronizar

Ejecutar desde la raíz:

```bash
npm run build                 # Web: dist/, BrowserRouter y base /
npm run compilar:android      # Android: dist-android/, HashRouter y base ./
npm run sincronizar:android   # Compila Android, reemplaza www/ y ejecuta cordova prepare android
npm run generar:apk           # Activa el entorno, sincroniza y compila APK debug
```

La sincronización solo reemplaza `www/` después de compilar correctamente y
comprobar que la entrada incluye Cordova y la política de seguridad. Elimina
recursos obsoletos al copiar la nueva salida. No editar `www/` manualmente: se
regenera desde React. Después ejecuta `cordova prepare android` para actualizar
también los recursos y la configuración usados por Android Studio. Si falla la
preparación, el comando termina con error y no anuncia una sincronización exitosa.
La compilación web no añade `cordova.js` ni espera eventos
nativos; Android espera `deviceready`. Cordova aporta `cordova.js` al preparar la
plataforma; por ello `dist-android/` no es una vista previa autónoma en navegador.

Las imágenes del catálogo y Bootstrap se empaquetan localmente. Las rutas Android
son `#/carrito`, `#/producto/1`, `#/registro`, etc.; los enlaces existentes de
React Router se conservan. El catálogo, carrito, formularios, autenticación por
correo y contraseña y pedidos en Firestore siguen utilizando sus componentes y
servicios originales.

## Firebase y seguridad

Se mantiene `.env.local` sin modificar y el proyecto real
`tienda-online-c2fdd`. No se cambian credenciales, reglas de Firestore ni reglas
de Storage. Android exige `VITE_ENTORNO_FIREBASE=real` y valida los parámetros
reales antes de compilar; así evita empaquetar conexiones HTTP a emuladores que
no corresponden al dispositivo. La configuración web de emuladores se conserva.

En `config.xml` se configura el origen local `https://localhost`, se mantiene
desactivado el modo inseguro de archivos y se declara INTERNET. Una instrucción
`edit-config` impide tráfico HTTP en la aplicación Android. Los cambios en los
archivos de plataforma se realizan mediante `cordova prepare`, sin editarlos
directamente.

Se permite explícitamente `<allow-navigation href="https://localhost/*" />` y
`<access origin="https://localhost" />` para el origen virtual que sirve los
recursos empaquetados. Estos permisos no habilitan navegación a dominios remotos.

La lista de acceso y la CSP de la compilación Android permiten los servicios
HTTPS `identitytoolkit.googleapis.com`, `securetoken.googleapis.com` y
`firestore.googleapis.com`. Se mantiene la excepción de accesibilidad de Cordova
para TalkBack en `ssl.gstatic.com`. La CSP permite scripts locales, imágenes y
fuentes locales/data, y estilos en línea necesarios para la interfaz Bootstrap;
bloquea objetos, marcos y evaluación dinámica de scripts. No se habilitan
conexiones HTTP ni se desactiva la validación TLS.

Esta política contempla la autenticación por correo y contraseña existente. Si
se añade otro proveedor o un servicio externo, revisar sus dominios concretos y
su integración con Cordova antes de ampliar la política.

Referencia: [configuración Cordova](https://cordova.apache.org/docs/en/latest/config_ref/)
y [listas de acceso y CSP](https://cordova.apache.org/docs/en/latest/guide/appdev/allowlist/).

## Verificación realizada

| Comprobación | Resultado |
| --- | --- |
| `npm run pruebas` | 41 pruebas aprobadas: carrito, pedidos, autenticación y configuración Firebase |
| `npm run build` | Compilación web correcta |
| `npm run sincronizar:android` | Compilación Android y copia a `www/` correctas; repetición correcta |
| `npm run pruebas:android` | Tres pruebas de integración aprobadas, además de ambas compilaciones y la preparación de Cordova |
| `cordova requirements android` | Requisitos detectados correctamente |
| `cordova prepare android` | Correcto; tienda y políticas propagadas a la plataforma |
| `npm run pruebas:firestore` | No se pudo iniciar: `firebase: not found` |
| `npm run generar:apk` | Bloqueado por caché Gradle de solo lectura en esta sesión |
| `VITE_ENTORNO_FIREBASE=local npm run compilar:android` | Rechazo esperado: Android exige Firebase real por HTTPS |

Las pruebas Android comparan byte por byte la salida con `www/`, comprueban las
referencias relativas a JS, CSS e imágenes y la presencia de Bootstrap. También
comprueban los recursos y políticas de la plataforma preparada y renderizan las
rutas reales con HashRouter en Node usando una ubicación simulada.
No son pruebas de WebView ni de dispositivo, ni realizan operaciones sobre
Firebase real.

Vite avisa de un paquete JavaScript de aproximadamente 885 kB, superior a su
umbral de 500 kB. Es una advertencia; ambas compilaciones finalizan correctamente.

## Diagnóstico del arranque: 2 de diciembre de 2026

El texto exacto `The connection to the server was unsuccessful.` se genera en
`CordovaWebViewImpl.loadUrlIntoView` cuando expira `LoadUrlTimeoutValue` (20 segundos
por defecto). `https://localhost/index.html` es un recurso interno servido por
`WebViewAssetLoader`, no un servidor HTTPS que haya que iniciar en el equipo.

Se añadieron los permisos explícitos de localhost y se corrigió la sincronización
para preparar también la plataforma. La prueba Android adicional compara todos
los archivos de `dist-android/` con `app/src/main/assets/www/`, verifica el puente
Cordova 14.0.0, la configuración local HTTPS, INTERNET y el bloqueo de HTTP.
Vite conserva `base: './'`, HashRouter, CSP y el inicio de React con `deviceready`;
no se modifican la compilación web ni Firebase.

No se puede atribuir el timeout únicamente a la ausencia de `allow-navigation`:
Cordova Android 14 también permite por defecto la navegación al origen de inicio.
Se necesita Logcat del emulador para confirmar qué impide completar la carga.
En esta sesión, tanto `adb devices -l` como `adb logcat` fallan al iniciar el
servidor: `could not install *smartsocket* listener: Operation not permitted`.

La inspección del APK existente del 1 de diciembre a las 20:12 confirma que
contiene React, `cordova.js`, JavaScript, CSS y la imagen del catálogo, con los
mismos bytes que la plataforma preparada. Ese APK es anterior a la corrección
de `config.xml`; debe recompilarse antes de comprobar el cambio en el emulador.

Para capturar un arranque desde una terminal con acceso a ADB (elegir el serial
del Pixel con `adb devices -l`):

```bash
npm run generar:apk
adb -s SERIAL install -r aplicacion-movil/platforms/android/app/build/outputs/apk/debug/app-debug.apk
adb -s SERIAL shell am force-stop cl.tiendaonline.app
adb -s SERIAL logcat -v threadtime CordovaWebViewImpl:D CordovaLog:D SystemWebViewClient:D chromium:I AndroidRuntime:E '*:S'
# En otra terminal:
adb -s SERIAL shell am start -W -n cl.tiendaonline.app/.MainActivity
```

Conservar desde el inicio hasta que aparezca el error; distinguir `TIMEOUT ERROR!`,
errores `net::ERR_*`, `URL blocked by allow list`, archivos no encontrados y
rechazos CSP. No aumentar ni desactivar el timeout para ocultar el diagnóstico.

## Limitaciones de compilación del entorno

El intento nuevo se detuvo al ejecutar Gradle para preparar su wrapper 8.13:

```text
Failed to load native library 'libnative-platform.so' for Linux amd64
Caused by: java.io.FileNotFoundException:
/home/gemi/.gradle-tienda/native/.../linux-amd64/libnative-platform.so.lock
(Read-only file system)
```

La sesión permite leer esa caché, pero no escribirla. Se conserva la ubicación
que permitió compilar anteriormente; no se alteran permisos del sistema ni se
solicita desactivar mecanismos de seguridad. También se probó Gradle 8.13 con
JDK 17, una copia temporal de la caché, modo offline y sin daemon. Superó el
problema de escritura, pero falló al crear `FileLockContentionHandler` con
`Could not determine a usable wildcard IP for this machine`: el entorno también
restringe los sockets que requiere Gradle. No se produjo un APK nuevo.
Reintentar en la terminal Ubuntu
con escritura normal sobre `$HOME/.gradle-tienda`:

```bash
npm run generar:apk
```

La salida esperada es
`aplicacion-movil/platforms/android/app/build/outputs/apk/debug/app-debug.apk`.
El archivo que ya existe en esa ubicación corresponde a la compilación del
1 de diciembre a las 20:12 e incluye React, pero aún no las nuevas reglas locales.

Para las pruebas con emuladores se necesita Firebase CLI disponible en PATH y sus
emuladores; después ejecutar `npm run pruebas:firestore`. Queda pendiente generar
el nuevo APK e instalarlo en un dispositivo o emulador para comprobar WebView,
recorrido de compra, teclado, navegación, acceso HTTPS, persistencia de sesión y
lectura/escritura autorizada en Firestore. No se ha probado en un dispositivo.
