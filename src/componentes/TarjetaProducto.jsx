import { Button, Card } from 'react-bootstrap'
import { Link } from 'react-router-dom'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export default function TarjetaProducto({ producto, agregarProducto }) {
  const { nombre, descripcion, precio, imagen } = producto
  return (
    <Card as="article" className="h-100 shadow-sm tarjetaProducto">
      <Card.Img variant="top" className="imagenProducto p-3" src={imagen} alt={nombre} />
      <Card.Body className="d-flex flex-column">
        <Card.Title as="h3" className="h5 tituloProducto">{nombre}</Card.Title>
        <Card.Text className="text-secondary flex-grow-1">{descripcion}</Card.Text>
        <Card.Text className="precioProducto mb-0">{formatoPrecio.format(precio)} CLP</Card.Text>
      </Card.Body>
      <Card.Footer className="bg-white border-0 d-grid gap-2 pb-3">
        <Button as={Link} variant="outline-primary" to={`/producto/${producto.id}`}>Ver detalles</Button>
        <Button type="button" onClick={() => agregarProducto(producto)}>Agregar al carrito</Button>
      </Card.Footer>
    </Card>
  )
}
