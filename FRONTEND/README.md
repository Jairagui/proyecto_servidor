# VÉNORA - Frontend

Página sencilla en React + Vite que usa la API del backend.

## Cómo correrlo

El backend tiene que estar corriendo en `http://localhost:3000` ver el README de la raíz.

```bash
cd FRONTEND
npm install
npm run dev     # http://localhost:5173
```

Vite le manda las peticiones de `/api` al backend, no hay que configurar nada más.

Para entrar como admin usa el correo y contraseña que pusiste en el `.env` del backend (`SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD`) y corre antes `npm run seed`.

Para revisar que compila: `npm run build`.

## Pantallas

| Ruta | Qué hace | Quién |
|---|---|---|
| `/` | Inicio con carrusel de productos | Todos |
| `/catalogo` | Catálogo con filtros | Todos |
| `/producto/:id` | Detalle de la prenda, escoger talla y agregar al carrito | Todos |
| `/login`, `/registro` | Iniciar sesión y crear cuenta | Todos |
| `/mis-pedidos` | Tus pedidos y en qué estado van, pagar o cancelar los pendientes | Con sesión |
| `/pago` | A donde regresa Stripe después de pagar, confirma el pago | Con sesión |
| `/perfil` | Cambiar tu nombre y correo, o borrar tu cuenta | Con sesión |
| `/admin` | Productos (con stock por talla y foto), usuarios y pedidos (con su estado) | Solo admin |

## Carpetas

```
src/
  api.js          todas las llamadas al backend
  context/        sesión y carrito
  componentes/    barra de arriba, tarjeta de producto y carrito
  pantallas/      una por cada pantalla
  index.css       estilos
```

El carrito se abre con el botón de arriba cuando ya iniciaste sesión. Cada producto va en el carrito con su talla. Al darle "Confirmar y pagar" se crea el pedido y te manda a la página de pago de Stripe (tarjeta de prueba `4242 4242 4242 4242`). Si no pagas, el pedido se queda pendiente en Mis pedidos.

Las fotos de los productos las sube el admin y el backend las guarda en Cloudinary. Si un producto no tiene foto sale un cuadro que dice "Imagen".