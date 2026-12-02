import { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../api';

// aqui guardamos el usuario que inicio sesion y el carrito
// asi cualquier pantalla los puede usar
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // el carrito se guarda en el navegador para que no se borre al recargar
  // los que no tienen talla son de antes y ya no sirven
  const [carrito, setCarrito] = useState(JSON.parse(localStorage.getItem('carrito') || '[]').filter((i) => i.talla));
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  // al abrir la pagina, si ya habia token pedimos los datos del usuario
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setCargando(false);
      return;
    }
    api.miPerfil()
        .then((u) => setUsuario(u))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setCargando(false));
  }, []);

  // cada que cambia el carrito lo guardamos
  useEffect(() => {
    localStorage.setItem('carrito', JSON.stringify(carrito));
  }, [carrito]);

  async function iniciarSesion(email, password) {
    const res = await api.login({ email, password });
    localStorage.setItem('token', res.token);
    setUsuario(res.user);
    return res.user;
  }

  async function registrarse(name, email, password) {
    const res = await api.registrar({ name, email, password });
    localStorage.setItem('token', res.token);
    setUsuario(res.user);
  }

  function cerrarSesion() {
    localStorage.removeItem('token');
    setUsuario(null);
  }

  // en el carrito cada producto va por talla, el mismo producto en M y en L son dos lineas
  const esLaMisma = (i, id, talla) => i._id === id && i.talla === talla;

  // si el producto con esa talla ya esta en el carrito solo le sumamos la cantidad
  function agregarAlCarrito(producto, cantidad, talla) {
    const existe = carrito.find((i) => esLaMisma(i, producto._id, talla));
    if (existe) {
      setCarrito(carrito.map((i) => (esLaMisma(i, producto._id, talla) ? { ...i, cantidad: i.cantidad + cantidad } : i)));
    } else {
      setCarrito([...carrito, { _id: producto._id, name: producto.name, price: producto.price, talla: talla, cantidad: cantidad }]);
    }
  }

  function cambiarCantidad(id, talla, cantidad) {
    if (cantidad < 1) return;
    setCarrito(carrito.map((i) => (esLaMisma(i, id, talla) ? { ...i, cantidad: cantidad } : i)));
  }

  function quitarDelCarrito(id, talla) {
    setCarrito(carrito.filter((i) => !esLaMisma(i, id, talla)));
  }

  return (
      <AppContext.Provider
          value={{
            usuario, setUsuario, cargando, iniciarSesion, registrarse, cerrarSesion,
            carrito, setCarrito, carritoAbierto, setCarritoAbierto,
            agregarAlCarrito, cambiarCantidad, quitarDelCarrito,
          }}
      >
        {children}
      </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);