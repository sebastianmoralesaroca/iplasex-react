import { Col, Container, Row } from 'react-bootstrap'
import productos from '../datos/productos.js'
import TarjetaProducto from './TarjetaProducto.jsx'

export default function ListaProductos({ agregarProducto }) {
  return (
    <Container fluid className="px-0">
      <Row xs={1} md={2} lg={3} className="g-4 listaProductos">
        {productos.map((producto) => (
          <Col key={producto.id}>
            <TarjetaProducto producto={producto} agregarProducto={agregarProducto} />
          </Col>
        ))}
      </Row>
    </Container>
  )
}
