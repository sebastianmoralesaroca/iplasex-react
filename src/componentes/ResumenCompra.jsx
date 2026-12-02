import { Card, ListGroup } from 'react-bootstrap'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export default function ResumenCompra({ carrito, total }) {
  return (
    <Card as="aside" className="shadow-sm" aria-labelledby="tituloResumenCompra">
      <Card.Header className="bg-white p-3">
        <h2 id="tituloResumenCompra" className="h4 mb-0">Resumen de la compra</h2>
      </Card.Header>
      <ListGroup variant="flush" as="ul">
        {carrito.map((producto) => (
          <ListGroup.Item as="li" key={producto.id} className="p-3">
            <h3 className="h6">{producto.nombre}</h3>
            <p className="text-secondary mb-1">Cantidad: {producto.cantidad}</p>
            <p className="mb-0">Subtotal: {formatoPrecio.format(producto.precio * producto.cantidad)} CLP</p>
          </ListGroup.Item>
        ))}
      </ListGroup>
      <Card.Footer className="bg-white p-3">
        <p className="precioProducto mb-0">Total de la compra: {formatoPrecio.format(total)} CLP</p>
      </Card.Footer>
    </Card>
  )
}
