import { useState } from 'react'
import { Alert, Button, Card, Col, Container, Row } from 'react-bootstrap'
import { Link, useLocation } from 'react-router-dom'
import FormularioRegistro from '../componentes/FormularioRegistro.jsx'
import { obtenerDestinoAutenticacion } from '../servicios/servicioAutenticacion.js'

export default function Registro({ alAutenticar }) {
  const ubicacion = useLocation()
  const destino = obtenerDestinoAutenticacion(ubicacion.state)
  const [operacionCompletada, establecerOperacionCompletada] = useState(false)

  function confirmarAutenticacion(usuario) {
    alAutenticar(usuario)
    establecerOperacionCompletada(true)
  }

  return (
    <Container as="main" className="py-5">
      <Row className="justify-content-center">
        <Col xs={12} md={8} lg={6}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">
              <h1 className="h3 mb-4">Crear cuenta</h1>
              {operacionCompletada ? (
                <>
                  <Alert variant="success" role="status">Tu cuenta se creó correctamente.</Alert>
                  <Button as={Link} to={destino} className="w-100">
                    {destino === '/finalizar-compra' ? 'Continuar con la compra' : 'Continuar'}
                  </Button>
                </>
              ) : (
                <>
                  <FormularioRegistro alAutenticar={confirmarAutenticacion} />
                  <p className="mt-3 mb-0 text-center">
                    <Link to="/iniciar-sesion" state={{ destino }}>Ya tengo una cuenta</Link>
                  </p>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}
