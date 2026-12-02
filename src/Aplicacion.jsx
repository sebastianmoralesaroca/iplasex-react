import { Component } from 'react'
import { Alert, Container } from 'react-bootstrap'
import { Link, Route, Routes } from 'react-router-dom'
import BarraNavegacion from './componentes/BarraNavegacion.jsx'
import Inicio from './paginas/Inicio.jsx'
import Carrito from './paginas/Carrito.jsx'
import DetalleProducto from './paginas/DetalleProducto.jsx'
import FinalizarCompra from './paginas/FinalizarCompra.jsx'
import Registro from './paginas/Registro.jsx'
import InicioSesion from './paginas/InicioSesion.jsx'
import { cerrarSesion, observarSesion, traducirErrorAutenticacion } from './servicios/servicioAutenticacion.js'
import productos from './datos/productos.js'

export default class Aplicacion extends Component {
  state = {
    carrito: [],
    usuarioAutenticado: null,
    sesionCargando: true,
    cerrandoSesion: false,
    errorSesion: '',
  }

  componentDidMount() {
    this.componenteActivo = true
    try {
      this.cancelarObservacionSesion = observarSesion(
        (usuarioAutenticado) => {
          if (this.componenteActivo) this.setState({ usuarioAutenticado, sesionCargando: false, errorSesion: '' })
        },
        (error) => this.manejarErrorSesion(error),
      )
    } catch (error) {
      this.manejarErrorSesion(error)
    }
  }

  componentWillUnmount() {
    this.componenteActivo = false
    this.cancelarObservacionSesion?.()
  }

  manejarErrorSesion = (error) => {
    if (this.componenteActivo) {
      this.setState({ usuarioAutenticado: null, sesionCargando: false, errorSesion: traducirErrorAutenticacion(error) })
    }
  }

  actualizarUsuarioAutenticado = (usuarioAutenticado) => {
    this.setState({ usuarioAutenticado, sesionCargando: false, errorSesion: '' })
  }

  manejarCierreSesion = async () => {
    if (this.state.cerrandoSesion) return
    this.setState({ cerrandoSesion: true, errorSesion: '' })
    try {
      await cerrarSesion()
    } catch (error) {
      if (this.componenteActivo) this.setState({ errorSesion: traducirErrorAutenticacion(error) })
    } finally {
      if (this.componenteActivo) this.setState({ cerrandoSesion: false })
    }
  }

  agregarProducto = (producto) => {
    this.setState((estadoAnterior) => {
      const productoExistente = estadoAnterior.carrito.find(
        (productoCarrito) => productoCarrito.id === producto.id,
      )

      return {
        carrito: productoExistente
          ? estadoAnterior.carrito.map((productoCarrito) =>
              productoCarrito.id === producto.id
                ? { ...productoCarrito, cantidad: productoCarrito.cantidad + 1 }
                : productoCarrito,
            )
          : [...estadoAnterior.carrito, { ...producto, cantidad: 1 }],
      }
    })
  }

  eliminarProducto = (idProducto) => {
    this.setState((estadoAnterior) => ({
      carrito: estadoAnterior.carrito.filter((producto) => producto.id !== idProducto),
    }))
  }

  aumentarCantidad = (idProducto) => {
    this.setState((estadoAnterior) => ({
      carrito: estadoAnterior.carrito.map((producto) =>
        producto.id === idProducto
          ? { ...producto, cantidad: producto.cantidad + 1 }
          : producto,
      ),
    }))
  }

  disminuirCantidad = (idProducto) => {
    this.setState((estadoAnterior) => ({
      carrito: estadoAnterior.carrito
        .map((producto) =>
          producto.id === idProducto
            ? { ...producto, cantidad: producto.cantidad - 1 }
            : producto,
        )
        .filter((producto) => producto.cantidad > 0),
    }))
  }

  vaciarCarrito = () => {
    this.setState({ carrito: [] })
  }

  calcularTotal = () => {
    return this.state.carrito.reduce(
      (total, producto) => total + producto.precio * producto.cantidad,
      0,
    )
  }

  render() {
    return (
      <>
        <BarraNavegacion
          usuarioAutenticado={this.state.usuarioAutenticado}
          sesionCargando={this.state.sesionCargando}
          cerrarSesion={this.manejarCierreSesion}
          cerrandoSesion={this.state.cerrandoSesion}
          cantidadProductos={this.state.carrito.reduce(
            (cantidadTotal, producto) => cantidadTotal + producto.cantidad,
            0,
          )}
        />
        {this.state.errorSesion && <Container className="mt-3"><Alert variant="danger" role="alert">{this.state.errorSesion}</Alert></Container>}
        <Routes>
          <Route path="/registro" element={<Registro alAutenticar={this.actualizarUsuarioAutenticado} />} />
          <Route path="/iniciar-sesion" element={<InicioSesion alAutenticar={this.actualizarUsuarioAutenticado} />} />
          <Route
            path="/finalizar-compra"
            element={
              <FinalizarCompra
                carrito={this.state.carrito}
                total={this.calcularTotal()}
                vaciarCarrito={this.vaciarCarrito}
                usuarioAutenticado={this.state.usuarioAutenticado}
                sesionCargando={this.state.sesionCargando}
              />
            }
          />
          <Route path="/" element={<Inicio agregarProducto={this.agregarProducto} />} />
          <Route
            path="/carrito"
            element={
              <Carrito
                carrito={this.state.carrito}
                eliminarProducto={this.eliminarProducto}
                aumentarCantidad={this.aumentarCantidad}
                disminuirCantidad={this.disminuirCantidad}
                vaciarCarrito={this.vaciarCarrito}
                total={this.calcularTotal()}
              />
            }
          />
          <Route
            path="/producto/:id"
            element={<DetalleProducto productos={productos} agregarProducto={this.agregarProducto} />}
          />
          <Route
            path="*"
            element={
              <main className="inicio">
                <h1>Página no encontrada</h1>
                <Link to="/">Volver al inicio</Link>
              </main>
            }
          />
        </Routes>
      </>
    )
  }
}
