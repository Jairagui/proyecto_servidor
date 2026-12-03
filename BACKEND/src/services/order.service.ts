import mongoose, { Types } from 'mongoose';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { HttpError } from '../utils/httpError';
import { stripe } from '../config/stripe';
import { env } from '../config/env';

export interface CartItem {
  _id: string;
  size: string;
  quantity: number;
}

// el precio siempre lo sacamos de la bd, no del cliente
// todo va en una transaccion para que si algo falla no se descuente el stock
export async function createOrder(userId: string, cart: CartItem[]) {
  // si el mismo producto y talla viene repetido sumamos las cantidades
  const lineas = new Map<string, CartItem>();
  for (const item of cart) {
    if (!Types.ObjectId.isValid(item._id)) throw HttpError.badRequest(`Id de producto inválido: ${item._id}`);
    const clave = item._id + '-' + item.size;
    const yaEsta = lineas.get(clave);
    if (yaEsta) yaEsta.quantity += item.quantity;
    else lineas.set(clave, { ...item });
  }

  return mongoose.connection.transaction(async (session) => {
    const lines = [];

    for (const { _id, size, quantity } of lineas.values()) {
      // solo resta si hay stock suficiente en total y en esa talla, si no regresa null
      const product = await Product.findOneAndUpdate(
          { _id, stock: { $gte: quantity }, stockBySize: { $elemMatch: { size, stock: { $gte: quantity } } } },
          { $inc: { stock: -quantity, 'stockBySize.$.stock': -quantity } },
          { new: true, session },
      );

      if (!product) {
        const existe = await Product.findById(_id).session(session);
        if (!existe) throw HttpError.notFound(`Producto no encontrado: ${_id}`);

        const talla = existe.stockBySize.find((t) => t.size === size);
        if (!talla) throw HttpError.badRequest(`"${existe.name}" no tiene la talla ${size}`);

        throw HttpError.conflict(
            `Stock insuficiente para "${existe.name}" talla ${size} (pediste ${quantity}, disponible: ${talla.stock})`,
        );
      }

      lines.push({ _id, name: product.name, size, price: product.price, quantity });
    }

    const total = Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;

    // con session se manda como arreglo
    const [order] = await Order.create([{ userId, items: lines, total }], { session });
    return order;
  });
}

export const getUserOrders = (userId: string) => Order.find({ userId }).sort({ createdAt: -1 });

// Todos los pedidos de la tienda con el nombre y correo del cliente solo admin
export const getAllOrders = () => Order.find().sort({ createdAt: -1 }).populate('userId', 'name email');

// antes de cancelar revisamos en stripe que no lo hayan pagado y cerramos el pago si sigue abierto
async function cerrarPagoDeStripe(stripeSessionId?: string | null) {
  if (!stripeSessionId || !stripe) return;
  const pago = await stripe.checkout.sessions.retrieve(stripeSessionId);
  if (pago.payment_status === 'paid') throw HttpError.badRequest('Este pedido ya se pagó en Stripe, no se puede cancelar');
  if (pago.status === 'open') await stripe.checkout.sessions.expire(stripeSessionId);
}

// el admin cambia el estado del pedido
// si lo cancela se regresa el stock a cada talla
export async function changeStatus(id: string, status: string) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de pedido inválido');

  if (status === 'cancelado') {
    const actual = await Order.findById(id);
    if (actual && actual.status !== 'cancelado') await cerrarPagoDeStripe(actual.stripeSessionId);
  }

  return mongoose.connection.transaction(async (session) => {
    const order = await Order.findById(id).session(session);
    if (!order) throw HttpError.notFound('Pedido no encontrado');
    if (order.status === 'cancelado') throw HttpError.badRequest('El pedido ya está cancelado, ya no se puede cambiar');
    if (status === 'cancelado' && order.status === 'entregado') {
      throw HttpError.badRequest('No se puede cancelar un pedido que ya se entregó');
    }

    order.set({ status });
    await order.save({ session });

    if (status === 'cancelado') {
      for (const item of order.items) {
        // si el producto ya se borro no hay a donde regresarlo
        await Product.updateOne(
            { _id: item._id, 'stockBySize.size': item.size },
            { $inc: { stock: item.quantity, 'stockBySize.$.stock': item.quantity } },
            { session },
        );
      }
    }

    return order;
  });
}

// el cliente cancela su pedido, solo si sigue pendiente
export async function cancelMine(id: string, userId: string) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de pedido inválido');
  const order = await Order.findOne({ _id: id, userId });
  if (!order) throw HttpError.notFound('Pedido no encontrado');
  if (order.status !== 'pendiente') throw HttpError.badRequest('Solo puedes cancelar pedidos pendientes');

  return changeStatus(id, 'cancelado');
}

// crea el pago en stripe y regresa el link a donde mandamos al cliente
export async function createPayment(id: string, userId: string) {
  if (!stripe) throw new HttpError(500, 'Falta poner la llave de Stripe en el .env');
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de pedido inválido');

  const order = await Order.findOne({ _id: id, userId });
  if (!order) throw HttpError.notFound('Pedido no encontrado');
  if (order.status !== 'pendiente') throw HttpError.badRequest('Este pedido ya no se puede pagar');

  // stripe maneja los precios en centavos
  const productos = order.items.map((item) => ({
    price_data: {
      currency: 'mxn',
      product_data: { name: item.name + ' (talla ' + item.size + ')' },
      unit_amount: Math.round(item.price! * 100),
    },
    quantity: item.quantity!,
  }));

  let pago;
  try {
    pago = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: productos,
      success_url: env.FRONTEND_URL + '/pago?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: env.FRONTEND_URL + '/mis-pedidos',
      metadata: { orderId: String(order._id) },
    });
  } catch {
    throw new HttpError(502, 'No se pudo crear el pago en Stripe, revisa la llave del .env');
  }

  order.stripeSessionId = pago.id;
  await order.save();
  return { url: pago.url, sessionId: pago.id };
}

// cuando el cliente regresa de stripe le preguntamos a stripe si de verdad pago
export async function confirmPayment(sessionId: string, userId: string) {
  if (!stripe) throw new HttpError(500, 'Falta poner la llave de Stripe en el .env');

  let pago;
  try {
    pago = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    throw HttpError.notFound('No se encontró ese pago en Stripe');
  }

  // el id del pedido lo mandamos en metadata cuando creamos el pago
  const orderId = pago.metadata?.orderId;
  if (!orderId) throw HttpError.notFound('Pedido no encontrado');

  const order = await Order.findOne({ _id: orderId, userId });
  if (!order) throw HttpError.notFound('Pedido no encontrado');
  if (pago.payment_status !== 'paid') throw HttpError.badRequest('El pago todavía no se completa');

  // solo si sigue pendiente, asi si confirman dos veces no pasa nada
  await Order.updateOne({ _id: order._id, status: 'pendiente' }, { status: 'pagado', stripeSessionId: sessionId });
  return Order.findById(order._id);
}