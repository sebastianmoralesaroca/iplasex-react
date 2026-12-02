import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { obtenerAutenticacion } from './configuracionFirebase.js'

export async function registrarUsuario(nombreCompleto, correoElectronico, contrasena) {
  const credenciales = await createUserWithEmailAndPassword(obtenerAutenticacion(), correoElectronico.trim(), contrasena)
  try {
    await updateProfile(credenciales.user, { displayName: nombreCompleto.trim() })
  } catch {
    const errorPerfil = new Error('No se pudo completar el perfil.')
    errorPerfil.code = 'auth/perfil-incompleto'
    throw errorPerfil
  }
  return credenciales.user
}

export async function iniciarSesion(correoElectronico, contrasena) {
  const credenciales = await signInWithEmailAndPassword(obtenerAutenticacion(), correoElectronico.trim(), contrasena)
  return credenciales.user
}

export async function cerrarSesion() {
  await signOut(obtenerAutenticacion())
}

export function observarSesion(alCambiarSesion, alOcurrirError) {
  return onAuthStateChanged(obtenerAutenticacion(), alCambiarSesion, alOcurrirError)
}

export function traducirErrorAutenticacion(error) {
  const mensajes = {
    'auth/email-already-in-use': 'Este correo electrónico ya está registrado. Inicia sesión.',
    'auth/invalid-email': 'Ingresa un correo electrónico válido.',
    'auth/weak-password': 'La contraseña debe tener al menos seis caracteres.',
    'auth/invalid-credential': 'El correo electrónico o la contraseña son incorrectos.',
    'auth/user-not-found': 'El correo electrónico o la contraseña son incorrectos.',
    'auth/wrong-password': 'El correo electrónico o la contraseña son incorrectos.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/too-many-requests': 'Se realizaron demasiados intentos. Inténtalo más tarde.',
    'auth/network-request-failed': 'No se pudo conectar. Comprueba tu conexión e inténtalo nuevamente.',
    'auth/operation-not-allowed': 'El acceso con correo electrónico y contraseña no está habilitado.',
    'auth/perfil-incompleto': 'Tu cuenta se creó, pero no se pudo guardar el nombre. Puedes iniciar sesión con tu correo y contraseña.',
  }
  return mensajes[error?.code] || 'No se pudo completar la operación. Revisa la configuración de Firebase e inténtalo nuevamente.'
}

export function obtenerDestinoAutenticacion(estadoNavegacion) {
  return ['/', '/carrito', '/finalizar-compra'].includes(estadoNavegacion?.destino)
    ? estadoNavegacion.destino
    : '/'
}
