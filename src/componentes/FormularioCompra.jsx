import { useRef, useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { crearValidadorCompra, validarDatosCompra } from '../servicios/validacionCompra.js'
import { guardarPedido } from '../servicios/servicioPedidos.js'

const camposCliente = [
  { nombre: 'nombreCompleto', etiqueta: 'Nombre completo', tipo: 'text', autocompletado: 'name' },
  { nombre: 'correoElectronico', etiqueta: 'Correo electrónico', tipo: 'email', autocompletado: 'email' },
  { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', autocompletado: 'tel', ejemplo: '+56 9 1234 5678' },
  { nombre: 'direccion', etiqueta: 'Dirección', tipo: 'text', autocompletado: 'street-address' },
  { nombre: 'comuna', etiqueta: 'Comuna', tipo: 'text', autocompletado: 'address-level3' },
  { nombre: 'observaciones', etiqueta: 'Observaciones (opcional)', tipo: 'textarea' },
]

export default function FormularioCompra({ carrito, usuarioAutenticado, alConfirmarPedido }) {
  const referenciaEnvioEnCurso = useRef(false)
  const [almacenandoPedido, establecerAlmacenandoPedido] = useState(false)
  const referenciaValidador = useRef(null)
  if (referenciaValidador.current === null) {
    referenciaValidador.current = crearValidadorCompra()
  }
  const validador = referenciaValidador.current
  const [, forzarRenderizado] = useState(0)
  const [mensajeErrorPedido, establecerMensajeErrorPedido] = useState('')
  const [datosCliente, establecerDatosCliente] = useState({
    nombreCompleto: usuarioAutenticado?.displayName || '',
    correoElectronico: usuarioAutenticado?.email || '',
    telefono: '',
    direccion: '',
    comuna: '',
    observaciones: '',
  })
  const errores = validarDatosCompra(validador, datosCliente)

  function manejarCambio(evento) {
    const { name: nombreCampo, value: valorCampo } = evento.target
    establecerMensajeErrorPedido('')
    establecerDatosCliente((datosAnteriores) => ({
      ...datosAnteriores,
      [nombreCampo]: valorCampo,
    }))
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    if (carrito.length === 0 || referenciaEnvioEnCurso.current) return

    if (!validador.allValid()) {
      establecerMensajeErrorPedido('')
      validador.showMessages()
      forzarRenderizado((versionAnterior) => versionAnterior + 1)
      return
    }

    referenciaEnvioEnCurso.current = true
    establecerAlmacenandoPedido(true)
    establecerMensajeErrorPedido('')
    try {
      const idPedido = await guardarPedido(datosCliente, carrito)
      alConfirmarPedido(idPedido)
    } catch {
      establecerMensajeErrorPedido('No se pudo guardar el pedido. Revisa la conexión y vuelve a intentarlo. Tus datos y tu carrito se conservaron.')
    } finally {
      referenciaEnvioEnCurso.current = false
      establecerAlmacenandoPedido(false)
    }
  }

  return (
    <Form className="bg-white border rounded-3 p-3 p-md-4 shadow-sm h-100" onSubmit={enviarFormulario} noValidate aria-busy={almacenandoPedido}>
      <Alert variant="info">
        Puedes registrar tu pedido sin comprobante. La subida de archivos solo está disponible en el entorno local.
      </Alert>
      <fieldset disabled={almacenandoPedido}>
        <legend className="h4 mb-4">Datos del cliente</legend>
        {camposCliente.map((campo) => (
          <Form.Group controlId={campo.nombre} className="mb-3" key={campo.nombre}>
            <Form.Label className="fw-semibold">{campo.etiqueta}</Form.Label>
            <Form.Control
              as={campo.tipo === 'textarea' ? 'textarea' : 'input'}
              name={campo.nombre}
              type={campo.tipo === 'textarea' ? undefined : campo.tipo}
              rows={campo.tipo === 'textarea' ? 4 : undefined}
              autoComplete={campo.autocompletado}
              placeholder={campo.ejemplo}
              value={datosCliente[campo.nombre]}
              onChange={manejarCambio}
              required={campo.nombre !== 'observaciones'}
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
        <Button className="w-100" type="submit" disabled={almacenandoPedido || carrito.length === 0}>
          {almacenandoPedido ? 'Guardando pedido…' : 'Confirmar pedido'}
        </Button>
      </fieldset>
      {mensajeErrorPedido && <Alert variant="danger" role="alert" className="mt-3 mb-0">{mensajeErrorPedido}</Alert>}
    </Form>
  )
}
