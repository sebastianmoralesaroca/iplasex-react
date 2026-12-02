import ValidadorFormulario from 'simple-react-validator'

export function crearValidadorAutenticacion() {
  return new ValidadorFormulario({
    element: false,
    messages: {
      required: 'El campo :attribute es obligatorio.',
      email: 'Ingresa un correo electrónico válido.',
      min: 'El campo :attribute debe tener al menos :min caracteres.',
      in: 'Las contraseñas deben coincidir.',
    },
  })
}

export function validarDatosAutenticacion(validador, datos, esRegistro) {
  const errores = {
    correoElectronico: validador.message('correo electrónico', datos.correoElectronico.trim(), 'required|email'),
    contrasena: validador.message('contraseña', datos.contrasena, 'required|min:6'),
  }
  if (esRegistro) {
    errores.nombreCompleto = validador.message('nombre completo', datos.nombreCompleto.trim(), 'required|min:3')
    errores.confirmarContrasena = validador.message('confirmar contraseña', datos.confirmarContrasena, [
      'required', 'min:6', { in: [datos.contrasena] },
    ])
  }
  return errores
}
