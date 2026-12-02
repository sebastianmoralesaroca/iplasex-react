import { Alert, Badge, Button, Table } from 'react-bootstrap'

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export default function CarritoCompras({ carrito, eliminarProducto, aumentarCantidad, disminuirCantidad, vaciarCarrito, total }) {
  return (
    <section className="bg-white border rounded-3 p-3 p-md-4 mt-4 shadow-sm" aria-labelledby="tituloCarrito">
      <h2 id="tituloCarrito" className="h4 mb-4">Carrito de compras</h2>
      {carrito.length === 0 ? (
        <Alert variant="info" role="status" className="mb-0">El carrito está vacío</Alert>
      ) : (
        <>
          <Table responsive striped hover className="align-middle tablaCarrito">
            <caption className="visually-hidden">Productos seleccionados y sus importes en pesos chilenos</caption>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Precio unitario</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Subtotal</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {carrito.map((producto) => (
                <tr key={producto.id}>
                  <th scope="row">
                    <div className="d-flex align-items-center gap-3">
                      <img className="imagenCarrito" src={producto.imagen} alt={producto.nombre} />
                      <span>{producto.nombre}</span>
                    </div>
                  </th>
                  <td className="text-nowrap">{formatoPrecio.format(producto.precio)} CLP</td>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <Button variant="outline-secondary" className="botonCantidad" type="button" aria-label={`Disminuir cantidad de ${producto.nombre}`} onClick={() => disminuirCantidad(producto.id)}>−</Button>
                      <Badge bg="secondary" aria-live="polite">Cantidad: {producto.cantidad}</Badge>
                      <Button variant="outline-secondary" className="botonCantidad" type="button" aria-label={`Aumentar cantidad de ${producto.nombre}`} onClick={() => aumentarCantidad(producto.id)}>+</Button>
                    </div>
                  </td>
                  <td className="fw-semibold text-nowrap">{formatoPrecio.format(producto.precio * producto.cantidad)} CLP</td>
                  <td>
                    <Button variant="outline-danger" type="button" aria-label={`Eliminar ${producto.nombre} del carrito`} onClick={() => eliminarProducto(producto.id)}>Eliminar producto</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
            <p className="precioProducto mb-0" aria-live="polite">Total de la compra: {formatoPrecio.format(total)} CLP</p>
            <Button variant="outline-danger" type="button" onClick={vaciarCarrito}>Vaciar carrito</Button>
          </div>
        </>
      )}
    </section>
  )
}
