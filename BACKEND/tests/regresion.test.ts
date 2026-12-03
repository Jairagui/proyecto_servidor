import request from 'supertest';
import { app } from '../src/app';
import { Product } from '../src/models/product.model';
import { conectar, desconectar, limpiar } from './db';

// pruebas rapidas de lo que ya funcionaba antes, para ver que no se rompio nada

beforeAll(conectar);
afterAll(desconectar);
beforeEach(limpiar);

async function registrar(email: string) {
  const res = await request(app).post('/api/users').send({ name: 'Ana', email, password: 'prueba123' });
  return res;
}

test('R-01 health responde ok', async () => {
  const res = await request(app).get('/api/health');

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok' });
});

test('R-02 registro y login', async () => {
  const reg = await registrar('ana@prueba.com');
  expect(reg.status).toBe(201);
  expect(reg.body.user.role).toBe('customer');

  const login = await request(app).post('/api/users/login').send({ email: 'ana@prueba.com', password: 'prueba123' });
  expect(login.status).toBe(200);
  expect(login.body.token).toBeDefined();
});

test('R-03 correo repetido responde 409', async () => {
  await registrar('ana@prueba.com');

  const res = await registrar('ana@prueba.com');

  expect(res.status).toBe(409);
});

test('R-04 contraseña incorrecta responde 401', async () => {
  await registrar('ana@prueba.com');

  const res = await request(app).post('/api/users/login').send({ email: 'ana@prueba.com', password: 'otra' });

  expect(res.status).toBe(401);
});

test('R-05 un customer en ruta de admin responde 403', async () => {
  const reg = await registrar('ana@prueba.com');

  const res = await request(app).get('/api/users').set('Authorization', `Bearer ${reg.body.token}`);

  expect(res.status).toBe(403);
});

test('R-06 el catalogo busca por nombre y filtra por talla', async () => {
  await Product.create({ name: 'Hoodie', price: 900, stock: 2, size: ['L'], stockBySize: [{ size: 'L', stock: 2 }] });
  await Product.create({ name: 'Playera', price: 250, stock: 2, size: ['M'], stockBySize: [{ size: 'M', stock: 2 }] });

  const busqueda = await request(app).get('/api/products?search=hood');
  expect(busqueda.status).toBe(200);
  expect(busqueda.body.map((p: any) => p.name)).toEqual(['Hoodie']);

  const talla = await request(app).get('/api/products?size=M');
  expect(talla.body.map((p: any) => p.name)).toEqual(['Playera']);
});

test('R-07 cancelar un pedido regresa el stock a la talla', async () => {
  const reg = await registrar('ana@prueba.com');
  const token = reg.body.token;
  const p = await Product.create({ name: 'Gorra', price: 200, stock: 2, size: ['U'], stockBySize: [{ size: 'U', stock: 2 }] });

  const pedido = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${token}`)
    .send({ items: [{ _id: p.id, size: 'U', quantity: 2 }] });
  expect(pedido.status).toBe(201);

  const cancelar = await request(app)
    .patch(`/api/orders/${pedido.body.order._id}/cancel`)
    .set('Authorization', `Bearer ${token}`);
  expect(cancelar.status).toBe(200);
  expect(cancelar.body.order.status).toBe('cancelado');

  const despues = await Product.findById(p.id);
  expect(despues!.stockBySize[0].stock).toBe(2);
});
