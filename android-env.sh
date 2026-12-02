# Activar en Bash con: source /ruta/al/proyecto/android-env.sh
# Solo afecta a la terminal actual y a los procesos que se inicien desde ella.
export JAVA_HOME="/usr/lib/jvm/java-17-openjdk-amd64"
export CORDOVA_JAVA_HOME="$JAVA_HOME"
export ANDROID_HOME="/home/gemi/Android/Sdk"
export GRADLE_HOME="/opt/gradle/gradle-8.13"

# Usar la caché Gradle con la que se comprobó la compilación Android.
directorio_entorno_android="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
export GRADLE_USER_HOME="$HOME/.gradle-tienda"
export npm_config_cache="$directorio_entorno_android/.cache/npm"
unset directorio_entorno_android

# Mantener coherencia si alguna herramienta utiliza el nombre anterior del SDK.
export ANDROID_SDK_ROOT="$ANDROID_HOME"

# Dar prioridad a estas herramientas sin duplicarlas al volver a activar.
prefijo_entorno_android="$JAVA_HOME/bin:$GRADLE_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:/snap/android-studio/current/bin"
IFS=: read -r -a entradas_entorno_android <<< "$prefijo_entorno_android:${PATH-}"
ruta_entorno_android=""
for directorio_entorno_android in "${entradas_entorno_android[@]}"; do
  # Una entrada vacía añade el directorio actual a PATH; omitirla.
  [[ -z "$directorio_entorno_android" ]] && continue
  case ":$ruta_entorno_android:" in
    *":$directorio_entorno_android:"*) ;;
    *) ruta_entorno_android="${ruta_entorno_android:+$ruta_entorno_android:}$directorio_entorno_android" ;;
  esac
done
export PATH="$ruta_entorno_android"
unset directorio_entorno_android entradas_entorno_android prefijo_entorno_android ruta_entorno_android

# Descartar resoluciones de comandos anteriores de Bash.
hash -r 2>/dev/null || true
