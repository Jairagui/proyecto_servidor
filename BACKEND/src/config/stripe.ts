import Stripe from 'stripe';
import { env } from './env';

// cliente de stripe con la llave secreta del .env
// si no hay llave se queda en null y pagar regresa un error
export const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;