import { useState } from 'react'
import { Alert, Button, Col, Container, Row } from 'react-bootstrap'
import { Link, Navigate } from 'react-router-dom'
import FormularioCompra from '../componentes/FormularioCompra.jsx'
import ResumenCompra from '../componentes/ResumenCompra.jsx'

export default function FinalizarCompra({ carrito, total, vaciarCarrito, usuarioAutenticado, sesionCargando }) {
  const [idPedidoConfirmado, establecerIdPedidoConfirmado] = useState('')

  function confirmarPedido(idPedido) {
    establecerIdPedidoConfirmado(idPedido)
    vaciarCarrito()
  }

  if (carrito.length === 0 && !idPedidoConfirmado) {
    return <Navigate to="/carrito" replace />
  }

  if (sesionCargando) {
    return <Container as="main" className="py-5"><Alert variant="info" role="status">Comprobando sesión…</Alert></Container>
  }
  if (!usuarioAutenticado) {
    return <Navigate to="/iniciar-sesion" state={{ destino: '/finalizar-compra' }} replace />
  }

  return (
    <Container as="main" className="py-5">
      <h1 className="mb-3">Finalizar compra</h1>
      <Button as={Link} to="/carrito" variant="outline-primary" className="mb-4">Volver al carrito</Button>
      {idPedidoConfirmado ? (
        <Alert variant="success" role="status">
          Pedido almacenado correctamente. Número de pedido: {idPedidoConfirmado}
        </Alert>
      ) : (
        <Row className="g-4 align-items-start">
          <Col xs={12} lg={7}>
            <FormularioCompra key={usuarioAutenticado.uid} carrito={carrito} usuarioAutenticado={usuarioAutenticado} alConfirmarPedido={confirmarPedido} />
          </Col>
          <Col xs={12} lg={5}>
            <ResumenCompra carrito={carrito} total={total} />
          </Col>
        </Row>
      )}
    </Container>
  )
}
