import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { obtenerAutenticacion, obtenerBaseDatos } from './configuracionFirebase.js'
import { crearValidadorCompra, validarDatosCompra } from './validacionCompra.js'

export function crearDatosPedido(datosCliente, carrito, idUsuario) {
  if (typeof idUsuario !== 'string' || !idUsuario.trim()) {
    throw new Error('Debes iniciar sesión para guardar un pedido.')
  }
  const validador = crearValidadorCompra()
  validarDatosCompra(validador, datosCliente)
  if (!validador.allValid()) throw new Error('Los datos del cliente no son válidos.')
  if (!Array.isArray(carrito) || carrito.length === 0) {
    throw new Error('El carrito está vacío.')
  }

  const productos = carrito.map((producto) => {
    if (
      !Number.isSafeInteger(producto.cantidad) || producto.cantidad < 1 ||
      !Number.isSafeInteger(producto.precio) || producto.precio < 0 ||
      !Number.isSafeInteger(producto.precio * producto.cantidad)
    ) {
      throw new Error('El carrito contiene cantidades o precios incorrectos.')
    }
    return {
      id: producto.id,
      nombre: producto.nombre,
      cantidad: producto.cantidad,
      precioUnitario: producto.precio,
      subtotal: producto.precio * producto.cantidad,
    }
  })
  const total = productos.reduce((importe, producto) => importe + producto.subtotal, 0)
  if (!Number.isSafeInteger(total)) throw new Error('El total del pedido no es válido.')

  return {
    idUsuario,
    nombreCompleto: datosCliente.nombreCompleto.trim(),
    correoElectronico: datosCliente.correoElectronico.trim(),
    telefono: datosCliente.telefono.trim(),
    direccion: datosCliente.direccion.trim(),
    comuna: datosCliente.comuna.trim(),
    observaciones: datosCliente.observaciones.trim(),
    productos,
    total,
    fechaCreacion: serverTimestamp(),
    estado: 'pendiente',
  }
}

export async function guardarPedido(datosCliente, carrito) {
  const usuarioAutenticado = obtenerAutenticacion().currentUser
  const pedido = crearDatosPedido(datosCliente, carrito, usuarioAutenticado?.uid)
  const referenciaPedido = await addDoc(collection(obtenerBaseDatos(), 'pedidos'), pedido)
  return referenciaPedido.id
}
