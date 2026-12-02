import FormularioAutenticacion from './FormularioAutenticacion.jsx'

export default function FormularioInicioSesion({ alAutenticar }) {
  return <FormularioAutenticacion esRegistro={false} alAutenticar={alAutenticar} />
}
