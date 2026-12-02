import ValidadorFormulario from 'simple-react-validator'

export function crearValidadorCompra() {
  return new ValidadorFormulario({
    element: false,
    messages: {
      required: 'El campo :attribute es obligatorio.',
      min: 'El campo :attribute debe tener al menos :min caracteres.',
      max: 'El campo :attribute no puede superar los :max caracteres.',
      email: 'Ingresa un correo electrónico válido.',
    },
    validators: {
      telefonoChileno: {
        message: 'Ingresa un teléfono chileno válido, por ejemplo +56 9 1234 5678.',
        rule: (valor) => {
          const telefonoNormalizado = String(valor).replace(/[\s()-]/g, '')
          return /^(?:\+?56)?[2-9]\d{8}$/.test(telefonoNormalizado)
        },
      },
    },
  })
}

export function validarDatosCompra(validador, datosCliente) {
  return {
    nombreCompleto: validador.message('nombre completo', datosCliente.nombreCompleto.trim(), 'required|min:3'),
    correoElectronico: validador.message('correo electrónico', datosCliente.correoElectronico.trim(), 'required|email'),
    telefono: validador.message('teléfono', datosCliente.telefono.trim(), 'required|telefonoChileno'),
    direccion: validador.message('dirección', datosCliente.direccion.trim(), 'required|min:5'),
    comuna: validador.message('comuna', datosCliente.comuna.trim(), 'required'),
    observaciones: validador.message('observaciones', datosCliente.observaciones, 'max:300'),
  }
}
