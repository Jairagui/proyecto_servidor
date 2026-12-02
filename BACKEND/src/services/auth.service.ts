import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { HttpError } from '../utils/httpError';

// lo que regresamos del usuario, sin la contraseña
function toPublicUser(u: any) {
  return { id: String(u._id), name: u.name, email: u.email, role: u.role };
}

function signToken(u: any) {
  return jwt.sign({ id: String(u._id), role: u.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
}

export async function register(data: { name: string; email: string; password: string }) {
  const email = data.email.toLowerCase();
  if (await User.exists({ email })) throw HttpError.conflict('Correo ya registrado');

  const password = await bcrypt.hash(data.password, 10);
  // El rol nunca viene del request  todo registro público es customer
  const user = await User.create({ name: data.name, email, password, role: 'customer' });
  return { user: toPublicUser(user), token: signToken(user) };
}

export async function login(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  // Mismo mensaje si el correo no existe o la contraseña falla.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw HttpError.unauthorized('Credenciales incorrectas');
  }
  return { user: toPublicUser(user), token: signToken(user) };
}

export async function getUserById(id: string) {
  const user = await User.findById(id);
  if (!user) throw HttpError.notFound('Usuario no encontrado');
  return toPublicUser(user);
}

// Administración de usuarios solo admin

export async function listUsers() {
  const users = await User.find();
  return users.map(toPublicUser);
}

export async function changeRole(adminId: string, userId: string, role: string) {
  // Un admin no puede cambiarse su propio rol  para no dejar la tienda sin administrador
  if (adminId === userId) throw HttpError.badRequest('No puedes cambiar tu propio rol');

  const user = await User.findByIdAndUpdate(userId, { role }, { new: true });
  if (!user) throw HttpError.notFound('Usuario no encontrado');
  return toPublicUser(user);
}