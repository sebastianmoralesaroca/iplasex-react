import { useRef, useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { iniciarSesion, registrarUsuario, traducirErrorAutenticacion } from '../servicios/servicioAutenticacion.js'
import { crearValidadorAutenticacion, validarDatosAutenticacion } from '../servicios/validacionAutenticacion.js'

export default function FormularioAutenticacion({ esRegistro, alAutenticar }) {
  const referenciaValidador = useRef(null)
  if (!referenciaValidador.current) referenciaValidador.current = crearValidadorAutenticacion()
  const validador = referenciaValidador.current
  const referenciaEnvioEnCurso = useRef(false)
  const [, forzarRenderizado] = useState(0)
  const [enviando, establecerEnviando] = useState(false)
  const [mensajeError, establecerMensajeError] = useState('')
  const [datos, establecerDatos] = useState({
    nombreCompleto: '', correoElectronico: '', contrasena: '', confirmarContrasena: '',
  })
  const errores = validarDatosAutenticacion(validador, datos, esRegistro)
  const campos = [
    ...(esRegistro ? [{ nombre: 'nombreCompleto', etiqueta: 'Nombre completo', tipo: 'text', autocompletado: 'name' }] : []),
    { nombre: 'correoElectronico', etiqueta: 'Correo electrónico', tipo: 'email', autocompletado: 'email' },
    { nombre: 'contrasena', etiqueta: 'Contraseña', tipo: 'password', autocompletado: esRegistro ? 'new-password' : 'current-password' },
    ...(esRegistro ? [{ nombre: 'confirmarContrasena', etiqueta: 'Confirmar contraseña', tipo: 'password', autocompletado: 'new-password' }] : []),
  ]

  function manejarCambio(evento) {
    const { name: nombreCampo, value: valorCampo } = evento.target
    establecerDatos((datosAnteriores) => ({ ...datosAnteriores, [nombreCampo]: valorCampo }))
    establecerMensajeError('')
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    if (referenciaEnvioEnCurso.current) return
    if (!validador.allValid()) {
      validador.showMessages()
      forzarRenderizado((versionAnterior) => versionAnterior + 1)
      return
    }
    referenciaEnvioEnCurso.current = true
    establecerEnviando(true)
    establecerMensajeError('')
    try {
      const usuario = esRegistro
        ? await registrarUsuario(datos.nombreCompleto, datos.correoElectronico, datos.contrasena)
        : await iniciarSesion(datos.correoElectronico, datos.contrasena)
      alAutenticar(usuario)
    } catch (error) {
      establecerMensajeError(traducirErrorAutenticacion(error))
    } finally {
      referenciaEnvioEnCurso.current = false
      establecerEnviando(false)
    }
  }

  return (
    <Form onSubmit={enviarFormulario} noValidate aria-busy={enviando}>
      <fieldset disabled={enviando}>
        {campos.map((campo) => (
          <Form.Group key={campo.nombre} controlId={campo.nombre} className="mb-3">
            <Form.Label>{campo.etiqueta}</Form.Label>
            <Form.Control
              name={campo.nombre}
              type={campo.tipo}
              autoComplete={campo.autocompletado}
              value={datos[campo.nombre]}
              onChange={manejarCambio}
              required
              isInvalid={Boolean(errores[campo.nombre])}
              aria-invalid={Boolean(errores[campo.nombre])}
              aria-describedby={errores[campo.nombre] ? `error-${campo.nombre}` : undefined}
            />
            {errores[campo.nombre] && (
              <Form.Control.Feedback type="invalid" id={`error-${campo.nombre}`} role="alert">
                {errores[campo.nombre]}
              </Form.Control.Feedback>
            )}
          </Form.Group>
        ))}
        <Button type="submit" className="w-100" disabled={enviando}>
          {enviando ? 'Procesando…' : esRegistro ? 'Registrarse' : 'Iniciar sesión'}
        </Button>
      </fieldset>
      {mensajeError && <Alert variant="danger" role="alert" className="mt-3 mb-0">{mensajeError}</Alert>}
    </Form>
  )
}
