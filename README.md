# VÉNORA - Backend

API de una tienda de ropa en línea. Está hecha con Node.js, Express 5 y TypeScript, usa MongoDB con Mongoose y el login es con JWT.

## Features

Entregable 1:
1. Usuarios: registro, login y ver tu perfil.
2. Catálogo: ver todos los productos y el detalle de cada uno.
3. Pedidos: crear un pedido (el total lo calcula el servidor) y ver tu historial.

Entregable 2:
4. Roles: el admin crea, edita y borra productos, ve los usuarios, les cambia el rol y ve todos los pedidos.
5. Búsqueda y filtros: buscar por nombre y filtrar por talla, precio y existencias.
6. Stock por talla: el admin pone cuántas piezas hay de cada talla y el cliente escoge la talla al comprar.

Entregable 3:
7. Estados del pedido: pendiente, pagado, enviado, entregado y cancelado. El admin los cambia y si cancela un pedido las piezas regresan al stock.
8. Fotos de productos: el admin sube la foto desde su panel y se guarda en Cloudinary.
9. Mi perfil: el cliente puede cambiar su nombre y correo, o borrar su cuenta.
10. Pagos con Stripe: al confirmar el pedido el cliente paga en la página de Stripe (modo prueba) y el pedido pasa a pagado.

## Carpetas

```
BACKEND/
  src/
    config/        variables del .env, conexión a MongoDB, Cloudinary y Stripe
    models/        User, Product y Order
    services/      la lógica de cada cosa
    controllers/   validan lo que llega (con zod) y responden
    routes/        las rutas y quién puede usarlas
    middleware/    revisar el token, revisar el rol, subir fotos y manejar errores
    seed.ts        crea el admin y productos de ejemplo
  tests/           pruebas con Jest
  requests.http    pruebas de todos los endpoints (extensión REST Client de VS Code)
FRONTEND/          página en React + Vite (ver su README)
.github/workflows/ el workflow de GitHub Actions
```

Una petición pasa por: ruta → controller → service → modelo → MongoDB.

## Cómo correrlo

Necesitas Node 20 o más, Docker Desktop (o una base en MongoDB Atlas), una cuenta gratis de Cloudinary para las fotos y una de Stripe para los pagos.

```bash
cd BACKEND
npm install
cp .env.example .env     # llenar contraseñas, JWT_SECRET, el admin del seed, Cloudinary y Stripe
docker compose up -d     # levanta MongoDB
npm run seed             # crea el admin y productos de ejemplo
npm run dev              # http://localhost:3000
```

Para ver que jala: `GET http://localhost:3000/api/health` regresa `{ "status": "ok" }`.

Otros comandos:
- `npm run typecheck` revisa los tipos.
- `npm run build` y `npm start` compilan y corren la versión de `dist/`.
- `npm test` corre las pruebas con Jest (ver abajo).
- `docker compose down` apaga Mongo (los datos se quedan). Con `down -v` se borran.

Mongo tiene que correr como replica set porque los pedidos usan transacciones, y Mongo solo deja usar transacciones así. El `docker-compose.yml` ya lo levanta como replica set y Atlas ya viene así. Si te conectas a un Mongo normal, el server no arranca y te dice por qué.

### Cloudinary

Las fotos de los productos se guardan en Cloudinary. Para configurarlo:
1. Crea una cuenta gratis en cloudinary.com (no pide tarjeta).
2. En el dashboard copia `Cloud name`, `API key` y `API secret`.
3. Pégalos en tu `.env` en `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`.

### Stripe

Los pagos usan Stripe en modo prueba, así que no se cobra dinero de verdad.
1. Crea una cuenta en stripe.com (para modo prueba no hay que dar datos del negocio).
2. En Developers > API keys copia la Secret key, la que empieza con `sk_test_`.
3. Pégala en tu `.env` en `STRIPE_SECRET_KEY`.

Para pagar usa la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.

### Admin del seed

El correo y la contraseña del admin se ponen en el `.env` (`SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD`), no están en el código. La contraseña tiene que tener mínimo 12 caracteres con mayúscula, minúscula, número y símbolo, si no el seed no corre. Tampoco corre con `NODE_ENV=production` y nunca imprime la contraseña.

Si el admin ya existe, el seed le cambia la contraseña por la del `.env`. Así se puede cambiar la credencial si alguien llegó a usar la de ejemplo vieja (`admin@tienda.com`).

## Pruebas con Jest

```bash
cd BACKEND
npm install
npm test
```

No necesitas Docker ni el `.env`. Las pruebas levantan un Mongo en memoria con `mongodb-memory-server` (como replica set, porque los pedidos usan transacciones) y se borra al terminar. La primera vez tarda un poco más porque descarga Mongo.

Hay dos archivos en `BACKEND/tests`:
- `pedidos.test.ts`: la feature que escogimos para probar, crear un pedido con stock por talla (`POST /api/orders`). Son 12 casos: happy path, errores (401, 400, 404, 409) y casos borde como comprar justo la última pieza, la misma talla repetida en el pedido, que no se descuente nada si una línea falla y dos compras al mismo tiempo.
- `regresion.test.ts`: 7 pruebas rápidas de lo que ya funcionaba antes (health, registro, login, 401, 403, catálogo y cancelar pedido) para ver que no rompimos nada.

Las pruebas usan `supertest`, que le manda requests a la app de Express sin tener que levantar el servidor. Stripe y Cloudinary no se usan en las pruebas.

## CI con GitHub Actions

En `.github/workflows/ci.yml` hay un workflow que corre cada que alguien hace push o pull request a `main`. Hace dos cosas:
- Backend: `npm ci`, `npm run typecheck`, `npm run build` y `npm test`.
- Frontend: `npm ci` y `npm run build`.

No ocupa secrets porque las pruebas traen sus propias variables. Si algo falla sale la palomita roja en GitHub y en la pestaña Actions se ve en qué paso.

## Endpoints

Las rutas con token llevan el header `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Status |
|---|---|---|---|
| GET | /api/health | Todos | 200 |
| POST | /api/users | Todos | 201, 400, 409 correo repetido |
| POST | /api/users/login | Todos | 200, 400, 401 credenciales incorrectas |
| GET | /api/users/me | Con token | 200, 401 |
| PUT | /api/users/me | Con token | 200, 400, 401, 409 correo repetido |
| DELETE | /api/users/me | Con token | 200, 400 si eres admin, 401 |
| GET | /api/users | Admin | 200, 401, 403 |
| PATCH | /api/users/:id/role | Admin | 200, 400, 401, 403, 404 |
| GET | /api/products | Todos | 200, 400 |
| GET | /api/products/:id | Todos | 200, 400, 404 |
| POST | /api/products | Admin | 201, 400, 401, 403 |
| PUT | /api/products/:id | Admin | 200, 400, 401, 403, 404 |
| DELETE | /api/products/:id | Admin | 200, 400, 401, 403, 404 |
| POST | /api/products/:id/image | Admin | 200, 400, 401, 403, 404 |
| POST | /api/orders | Con token | 201, 400, 401, 404, 409 sin stock |
| GET | /api/orders/my-orders | Con token | 200, 401 |
| GET | /api/orders | Admin | 200, 401, 403 |
| PATCH | /api/orders/:id/status | Admin | 200, 400, 401, 403, 404 |
| PATCH | /api/orders/:id/cancel | Con token (su pedido) | 200, 400, 401, 404 |
| POST | /api/orders/:id/pay | Con token (su pedido) | 200, 400, 401, 404, 502 |
| POST | /api/orders/confirm-payment | Con token (su pedido) | 200, 400, 401, 404 |

Filtros de `GET /api/products` (todos opcionales): `search` (máximo 50 caracteres), `size`, `minPrice`, `maxPrice`, `inStock=true` y `sort=price_asc` o `price_desc`.

Los errores siempre regresan `{ "error": "mensaje" }`. Si es error de validación también trae `details` con el campo y qué estuvo mal.

### 401 y 403

- 401: no sabemos quién eres. No mandaste token, o está mal o ya expiró. También el login con contraseña incorrecta.
- 403: sí sabemos quién eres pero tu rol no tiene permiso.

| Caso | Status | Respuesta |
|---|---|---|
| Sin token | 401 | `{ "error": "Falta el token de autenticación" }` |
| Token mal o expirado | 401 | `{ "error": "Token inválido o expirado" }` |
| Customer en una ruta de admin | 403 | `{ "error": "No tienes permisos para esta operación" }` |

Las pruebas de esto son la A.1, A.2 y A.3 del `requests.http`.

### Ejemplos de body

Crear producto (`POST /api/products`). Las tallas que se pueden usar son XS, S, M, L, XL y U (unitalla). Las tallas no pueden sumar más que el `stock` y no se pueden repetir.

```json
{
  "name": "Hoodie",
  "description": "Hoodie azul marino",
  "price": 899,
  "stock": 5,
  "stockBySize": [
    { "size": "M", "stock": 3 },
    { "size": "L", "stock": 2 }
  ]
}
```

En `PUT /api/products/:id` puedes mandar solo lo que quieras cambiar.

Crear pedido (`POST /api/orders`):

```json
{
  "items": [
    { "_id": "id del producto", "size": "M", "quantity": 2 }
  ]
}
```

Cambiar estado de un pedido (`PATCH /api/orders/:id/status`). Puede ser pendiente, pagado, enviado, entregado o cancelado:

```json
{ "status": "enviado" }
```

Pagar un pedido (`POST /api/orders/:id/pay`): no lleva body. Regresa `{ "url": "...", "sessionId": "..." }`, la `url` es la página de pago de Stripe.

Confirmar el pago (`POST /api/orders/confirm-payment`), se manda el `sessionId` que regresó Stripe:

```json
{ "sessionId": "cs_test_..." }
```

Subir foto (`POST /api/products/:id/image`): se manda como `multipart/form-data` con el archivo en el campo `image`. Solo jpg, png o webp de máximo 2 MB. La foto se sube a Cloudinary y el link queda en `imageUrl`.

Editar perfil (`PUT /api/users/me`), los dos son opcionales:

```json
{ "name": "Carlos Z", "email": "carlos@example.com" }
```

Para probar la subida de foto en el `requests.http` pon cualquier imagen jpg en la carpeta `BACKEND` con el nombre `prueba.jpg`.

## Roles

- customer: es el rol de todos los que se registran. Puede ver el catálogo, comprar y pagar, ver sus pedidos, cancelar los que siguen pendientes y cambiar o borrar su cuenta.
- admin: se crea con el seed. Además maneja los productos y sus fotos, ve los usuarios, les cambia el rol y ve todos los pedidos y les cambia el estado. No se puede quitar el rol a sí mismo ni borrar su cuenta.

## Cosas que decidimos

Pedidos y stock:
- Si en un pedido viene el mismo producto y talla en varias líneas, se suman antes de revisar el stock.
- El stock solo se resta si alcanza, en el mismo update. Así dos compras al mismo tiempo no dejan el stock en negativo.
- Todo el pedido va en una transacción. Si algo falla no se descuenta nada y no se crea el pedido.

Quitar el admin: las rutas de admin revisan el rol en la base de datos y no el que viene en el token. Si le quitas el admin a alguien, ya no puede hacer cosas de admin aunque su token siga vigente. En el front el menú se actualiza hasta que recarga la página.

Búsqueda: lo que escribes se busca tal cual, o sea que `.` busca un punto y no "cualquier letra". Tiene máximo 50 caracteres. Si el catálogo creciera mucho habría que usar un índice de texto de Mongo.

Estados del pedido: todo pedido empieza en pendiente. Un pedido cancelado ya no se puede cambiar y uno entregado ya no se puede cancelar. Al cancelar, las piezas regresan a su talla dentro de una transacción, así si dos admins lo cancelan al mismo tiempo el stock solo se regresa una vez.

Fotos: no las guardamos en el servidor porque al subirlo a la nube (por ejemplo Render) los archivos se borran cada que se reinicia. Por eso van a Cloudinary, que tiene plan gratis. La foto pasa por el backend (ahí revisamos que sea imagen y que pese menos de 2 MB) y de ahí se manda a Cloudinary en la carpeta `venora`. En el producto guardamos el link (`imageUrl`) y el id de Cloudinary (`imageId`) para poder borrarla cuando se cambia la foto o se borra el producto. Si faltan los datos de Cloudinary en el `.env`, el resto de la API funciona igual y solo subir fotos da error.

Borrar cuenta: los pedidos del cliente se quedan para el historial de la tienda y en el panel del admin salen como "Usuario eliminado". En cada petición con token revisamos que el usuario siga existiendo, así el token de una cuenta borrada ya no sirve.

Pagos con Stripe: el pedido se crea primero como pendiente (así ya queda apartado el stock) y luego mandamos al cliente a la página de pago de Stripe, así nosotros nunca vemos los datos de la tarjeta. Los precios se mandan a Stripe desde la base de datos, no desde el front. Cuando el cliente regresa, el backend le pregunta a Stripe si de verdad se pagó y solo así lo pone como pagado. No usamos webhooks para que se pueda correr en local sin instalar nada más. Si el cliente no paga, el pedido se queda pendiente y desde Mis pedidos lo puede pagar después o cancelarlo. Al cancelar (el cliente o el admin) se cierra el pago de Stripe si seguía abierto, y un pedido que ya se pagó en Stripe no se puede cancelar desde la tienda porque habría que hacer el reembolso en Stripe.
