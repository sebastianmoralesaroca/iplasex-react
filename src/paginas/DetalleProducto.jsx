import { Alert, Button, Card, Col, Container, Row } from 'react-bootstrap'
import { Link, useParams } from 'react-router-dom'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export default function DetalleProducto({ productos, agregarProducto }) {
  const { id } = useParams()
  const producto = productos.find((productoCatalogo) => String(productoCatalogo.id) === id)
  if (!producto) {
    return (
      <Container as="main" className="py-5">
        <Alert variant="warning"><h1 className="h3">Producto no encontrado</h1></Alert>
        <Button as={Link} to="/" variant="outline-primary">Volver al catálogo</Button>
      </Container>
    )
  }
  return (
    <Container as="main" className="py-5">
      <Button as={Link} to="/" variant="outline-primary" className="mb-4">Volver al catálogo</Button>
      <Card as="article" className="shadow-sm p-3 p-md-4">
        <Row className="g-4 align-items-center">
          <Col xs={12} md={6}>
            <Card.Img className="imagenDetalle" src={producto.imagen} alt={producto.nombre} />
          </Col>
          <Col xs={12} md={6}>
            <Card.Body className="p-0">
              <Card.Title as="h1" className="h2 mb-3">{producto.nombre}</Card.Title>
              <Card.Text className="text-secondary">{producto.descripcion}</Card.Text>
              <Card.Text className="precioProducto">{formatoPrecio.format(producto.precio)} CLP</Card.Text>
              <Button type="button" onClick={() => agregarProducto(producto)}>Agregar al carrito</Button>
            </Card.Body>
          </Col>
        </Row>
      </Card>
    </Container>
  )
}
