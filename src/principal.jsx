import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import Aplicacion from './Aplicacion.jsx'
import 'bootstrap/dist/css/bootstrap.min.css'
import './estilos/generales.css'

const esAndroid = import.meta.env.MODE === 'android'
const Enrutador = esAndroid ? HashRouter : BrowserRouter

function iniciarTienda() {
  createRoot(document.getElementById('raiz')).render(
    <StrictMode>
      <Enrutador>
        <Aplicacion />
      </Enrutador>
    </StrictMode>,
  )
}

if (esAndroid) {
  document.addEventListener('deviceready', iniciarTienda, { once: true })
} else {
  iniciarTienda()
}
