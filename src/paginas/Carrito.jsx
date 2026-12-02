import { Button, Container } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import CarritoCompras from '../componentes/CarritoCompras.jsx'

export default function Carrito({
  carrito,
  eliminarProducto,
  aumentarCantidad,
  disminuirCantidad,
  vaciarCarrito,
  total,
}) {
  return (
    <Container as="main" className="py-5">
      <h1>Tu carrito</h1>
      <Link to="/">Seguir comprando</Link>
      <CarritoCompras
        carrito={carrito}
        eliminarProducto={eliminarProducto}
        aumentarCantidad={aumentarCantidad}
        disminuirCantidad={disminuirCantidad}
        vaciarCarrito={vaciarCarrito}
        total={total}
      />
      {carrito.length === 0 ? (
        <Button className="mt-4" type="button" disabled>
          Finalizar compra
        </Button>
      ) : (
        <Button as={Link} className="mt-4" to="/finalizar-compra">
          Finalizar compra
        </Button>
      )}
    </Container>
  )
}
