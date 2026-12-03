import request from 'supertest';
import { app } from '../src/app';
import { Product } from '../src/models/product.model';
import { conectar, desconectar, limpiar } from './db';

// feature que probamos: crear pedido con stock por talla
// POST /api/orders

let token = '';

beforeAll(conectar);
afterAll(desconectar);

beforeEach(async () => {
  await limpiar();
  // cada prueba usa un cliente nuevo
  const res = await request(app)
    .post('/api/users')
    .send({ name: 'Cliente', email: 'cliente@prueba.com', password: 'prueba123' });
  token = res.body.token;
});

// playera con 5 piezas: 3 en M y 2 en L
function crearPlayera() {
  return Product.create({
    name: 'Playera',
    price: 250,
    stock: 5,
    size: ['M', 'L'],
    stockBySize: [
      { size: 'M', stock: 3 },
      { size: 'L', stock: 2 },
    ],
  });
}

function pedir(items: any[], conToken = true) {
  const req = request(app).post('/api/orders');
  if (conToken) req.set('Authorization', `Bearer ${token}`);
  return req.send({ items });
}

describe('Happy path', () => {
  test('TC-01 crea el pedido, calcula el total y descuenta el stock de la talla', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'M', quantity: 2 }]);

    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(500);
    expect(res.body.order.status).toBe('pendiente');

    const despues = await Product.findById(playera.id);
    expect(despues!.stock).toBe(3);
    expect(despues!.stockBySize.find((t) => t.size === 'M')!.stock).toBe(1);
    expect(despues!.stockBySize.find((t) => t.size === 'L')!.stock).toBe(2);
  });

  test('TC-02 el total sale de la bd aunque el cliente mande otro precio', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'L', quantity: 1, price: 1 }]);

    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(250);
  });
});

describe('Error cases', () => {
  test('TC-03 sin token responde 401', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'M', quantity: 1 }], false);

    expect(res.status).toBe(401);
  });

  test('TC-04 pedido vacio responde 400', async () => {
    const res = await pedir([]);

    expect(res.status).toBe(400);
  });

  test('TC-05 sin talla responde 400', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, quantity: 1 }]);

    expect(res.status).toBe(400);
  });

  test('TC-06 producto que no existe responde 404', async () => {
    const res = await pedir([{ _id: '64b000000000000000000000', size: 'M', quantity: 1 }]);

    expect(res.status).toBe(404);
  });

  test('TC-07 talla que el producto no tiene responde 400', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'XL', quantity: 1 }]);

    expect(res.status).toBe(400);
  });

  test('TC-08 pedir mas de lo que hay en la talla responde 409 y no cambia el stock', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'L', quantity: 3 }]);

    expect(res.status).toBe(409);
    const despues = await Product.findById(playera.id);
    expect(despues!.stock).toBe(5);
    expect(despues!.stockBySize.find((t) => t.size === 'L')!.stock).toBe(2);
  });
});

describe('Edge cases', () => {
  test('TC-09 comprar justo todo lo que hay de la talla si se puede y queda en 0', async () => {
    const playera = await crearPlayera();

    const res = await pedir([{ _id: playera.id, size: 'M', quantity: 3 }]);

    expect(res.status).toBe(201);
    const despues = await Product.findById(playera.id);
    expect(despues!.stockBySize.find((t) => t.size === 'M')!.stock).toBe(0);
  });

  test('TC-10 la misma talla en dos lineas se suma antes de revisar el stock', async () => {
    const playera = await crearPlayera();

    // 2 + 2 = 4 y en M solo hay 3
    const res = await pedir([
      { _id: playera.id, size: 'M', quantity: 2 },
      { _id: playera.id, size: 'M', quantity: 2 },
    ]);

    expect(res.status).toBe(409);
  });

  test('TC-11 si un producto falla no se descuenta nada de los demas', async () => {
    const playera = await crearPlayera();

    // la M si alcanza pero la L no, todo el pedido se cancela
    const res = await pedir([
      { _id: playera.id, size: 'M', quantity: 1 },
      { _id: playera.id, size: 'L', quantity: 5 },
    ]);

    expect(res.status).toBe(409);
    const despues = await Product.findById(playera.id);
    expect(despues!.stock).toBe(5);
    expect(despues!.stockBySize.find((t) => t.size === 'M')!.stock).toBe(3);
  });

  test('TC-12 dos compras al mismo tiempo de la ultima pieza solo deja pasar una', async () => {
    const playera = await crearPlayera();

    // los dos piden las 2 de la L al mismo tiempo
    const [a, b] = await Promise.all([
      pedir([{ _id: playera.id, size: 'L', quantity: 2 }]),
      pedir([{ _id: playera.id, size: 'L', quantity: 2 }]),
    ]);

    const estados = [a.status, b.status].sort();
    expect(estados[0]).toBe(201);
    expect(estados[1]).not.toBe(201);
    const despues = await Product.findById(playera.id);
    expect(despues!.stockBySize.find((t) => t.size === 'L')!.stock).toBe(0);
  });
});
