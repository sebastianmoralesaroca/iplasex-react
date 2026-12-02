import { Container } from 'react-bootstrap'
import ListaProductos from '../componentes/ListaProductos.jsx'

export default function Inicio({ agregarProducto }) {
  return (
    <Container as="main" className="py-5">
      <header className="bg-white border rounded-3 p-4 p-md-5 mb-5 text-center shadow-sm">
        <h1>Tienda Online</h1>
        <p>Bienvenido a nuestra tienda</p>
      </header>
      <section aria-labelledby="tituloProductos">
        <h2 id="tituloProductos" className="h3 mb-4">Productos tecnológicos</h2>
        <ListaProductos agregarProducto={agregarProducto} />
      </section>
    </Container>
  )
}
