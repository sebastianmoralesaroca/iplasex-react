import { Button, Container, Nav, Navbar } from 'react-bootstrap'
import { Link, NavLink } from 'react-router-dom'

export default function BarraNavegacion({ cantidadProductos, usuarioAutenticado, sesionCargando, cerrarSesion, cerrandoSesion }) {
  return (
    <Navbar expand="md" variant="dark" collapseOnSelect className="barraNavegacion shadow-sm" aria-label="Navegación principal">
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold">Tienda Online</Navbar.Brand>
        <Navbar.Toggle aria-controls="menuPrincipal" label="Abrir o cerrar el menú" />
        <Navbar.Collapse id="menuPrincipal">
          <Nav className="ms-auto gap-md-3">
            <Nav.Link as={NavLink} to="/" end eventKey="inicio">Inicio</Nav.Link>
            <Nav.Link as={NavLink} to="/carrito" eventKey="carrito">
              Carrito (<span aria-live="polite">{cantidadProductos}</span>)
            </Nav.Link>
            {sesionCargando ? (
              <Navbar.Text role="status">Comprobando sesión…</Navbar.Text>
            ) : usuarioAutenticado ? (
              <>
                <Navbar.Text className="nombreUsuario text-white">{usuarioAutenticado.displayName || usuarioAutenticado.email}</Navbar.Text>
                <Button variant="outline-light" size="sm" className="my-1" onClick={cerrarSesion} disabled={cerrandoSesion}>
                  {cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión'}
                </Button>
              </>
            ) : (
              <>
                <Nav.Link as={NavLink} to="/iniciar-sesion" eventKey="iniciarSesion">Iniciar sesión</Nav.Link>
                <Nav.Link as={NavLink} to="/registro" eventKey="registro">Registrarse</Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  )
}
