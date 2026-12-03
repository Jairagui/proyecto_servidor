// en este archivo estan todas las llamadas al backend
const API = '/api';

// funcion que usamos para todas las peticiones
// si hay token lo manda, y si el backend regresa error lo lanzamos para mostrarlo
async function peticion(ruta, metodo = 'GET', datos) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(API + ruta, {
    method: metodo,
    headers: headers,
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const respuesta = await res.json();

  if (!res.ok) {
    // si zod manda detalles mostramos el primero
    let mensaje = respuesta.error;
    if (respuesta.details) mensaje = mensaje + ': ' + respuesta.details[0].mensaje;
    throw new Error(mensaje);
  }
  return respuesta;
}

// usuarios
export const registrar = (datos) => peticion('/users', 'POST', datos);
export const login = (datos) => peticion('/users/login', 'POST', datos);
export const miPerfil = () => peticion('/users/me');
export const editarPerfil = (datos) => peticion('/users/me', 'PUT', datos);
export const borrarCuenta = () => peticion('/users/me', 'DELETE');
export const listarUsuarios = () => peticion('/users');
export const cambiarRol = (id, role) => peticion('/users/' + id + '/role', 'PATCH', { role });

// productos, los filtros que vienen vacios no se mandan
export function listarProductos(filtros = {}) {
  const params = new URLSearchParams();
  for (const campo in filtros) {
    if (filtros[campo]) params.append(campo, filtros[campo]);
  }
  return peticion('/products?' + params.toString());
}
export const verProducto = (id) => peticion('/products/' + id);
export const crearProducto = (datos) => peticion('/products', 'POST', datos);
export const editarProducto = (id, datos) => peticion('/products/' + id, 'PUT', datos);
export const borrarProducto = (id) => peticion('/products/' + id, 'DELETE');

// la foto no se manda como json, se manda como formulario
export async function subirImagen(id, archivo) {
  const datos = new FormData();
  datos.append('image', archivo);

  const res = await fetch(API + '/products/' + id + '/image', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
    body: datos,
  });
  const respuesta = await res.json();
  if (!res.ok) throw new Error(respuesta.error);
  return respuesta;
}

// pedidos
export const crearPedido = (items) => peticion('/orders', 'POST', { items });
export const misPedidos = () => peticion('/orders/my-orders');
export const todosLosPedidos = () => peticion('/orders');
export const cambiarEstado = (id, status) => peticion('/orders/' + id + '/status', 'PATCH', { status });
export const cancelarMiPedido = (id) => peticion('/orders/' + id + '/cancel', 'PATCH');

// pagos con stripe
export const pagarPedido = (id) => peticion('/orders/' + id + '/pay', 'POST');
export const confirmarPago = (sessionId) => peticion('/orders/confirm-payment', 'POST', { sessionId });

// para mostrar el precio con signo de pesos
export const formatoPrecio = (n) => '$' + n.toLocaleString('es-MX');