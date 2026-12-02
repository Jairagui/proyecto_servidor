import mongoose, { Types } from 'mongoose';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { HttpError } from '../utils/httpError';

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

// el admin cambia el estado del pedido
// si lo cancela se regresa el stock a cada talla
export async function changeStatus(id: string, status: string) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de pedido inválido');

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