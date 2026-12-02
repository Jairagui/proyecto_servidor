import { Types } from 'mongoose';
import { Product } from '../models/product.model';
import { HttpError } from '../utils/httpError';

interface Talla {
  size: string;
  stock: number;
}

interface ProductData {
  name: string;
  description?: string;
  price: number;
  stock: number;
  stockBySize: Talla[];
}

interface Filters {
  search?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: string;
  sort?: string;
}

// no se pueden repetir tallas y la suma de las tallas no puede pasar del stock total
function revisarTallas(stock: number, tallas: Talla[]) {
  const nombres = tallas.map((t) => t.size);
  if (new Set(nombres).size !== nombres.length) throw HttpError.badRequest('Hay tallas repetidas');

  const suma = tallas.reduce((total, t) => total + t.stock, 0);
  if (suma > stock) {
    throw HttpError.badRequest(`La suma de las tallas (${suma}) no puede pasar del stock total (${stock})`);
  }
}

// escapa los caracteres especiales para que se busque el texto tal cual
function escaparRegex(texto: string) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listProducts(filters: Filters) {
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    throw HttpError.badRequest('minPrice no puede ser mayor que maxPrice');
  }

  const query: any = {};

  // Búsqueda por nombre (sin importar mayúsculas)
  if (filters.search) query.name = { $regex: escaparRegex(filters.search), $options: 'i' };

  // Talla: busca dentro del arreglo de tallas
  if (filters.size) query.size = filters.size;

  // Rango de precio
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.price = {};
    if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice;
  }

  // Solo productos con existencias
  if (filters.inStock === 'true') query.stock = { $gt: 0 };

  // si piden talla y con existencias, que esa talla tenga stock
  if (filters.size && filters.inStock === 'true') {
    query.stockBySize = { $elemMatch: { size: filters.size, stock: { $gt: 0 } } };
  }

  let sort = {};
  if (filters.sort === 'price_asc') sort = { price: 1 };
  if (filters.sort === 'price_desc') sort = { price: -1 };

  return Product.find(query).sort(sort);
}

export async function getProduct(id: string) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de producto inválido');
  const product = await Product.findById(id);
  if (!product) throw HttpError.notFound('Producto no encontrado');
  return product;
}

export async function createProduct(data: ProductData) {
  revisarTallas(data.stock, data.stockBySize);
  // Talla se guarda aparte para el filtro de tallas y para mostrarlas en el catalogo
  return Product.create({ ...data, size: data.stockBySize.map((t) => t.size) });
}

export async function updateProduct(id: string, data: Partial<ProductData>) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de producto inválido');
  const product = await Product.findById(id);
  if (!product) throw HttpError.notFound('Producto no encontrado');

  // si no mandan stock o tallas usamos los que ya tenia
  const stock = data.stock ?? product.stock;
  const tallas = data.stockBySize ?? product.stockBySize;
  revisarTallas(stock, tallas);

  product.set({ ...data, size: tallas.map((t) => t.size) });
  return product.save();
}

// Los pedidos guardan una copia del nombre y precio, así que borrar el producto no afecta el historial
export async function deleteProduct(id: string) {
  if (!Types.ObjectId.isValid(id)) throw HttpError.badRequest('Id de producto inválido');
  const product = await Product.findByIdAndDelete(id);
  if (!product) throw HttpError.notFound('Producto no encontrado');
}