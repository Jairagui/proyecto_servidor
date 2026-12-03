import type { Request, Response } from 'express';
import { z } from 'zod';
import * as orderService from '../services/order.service';

const createSchema = z.object({
    items: z
        .array(
            z.object({
                _id: z.string().min(1),
                size: z.string({ required_error: 'Elige una talla' }).min(1, 'Elige una talla'),
                quantity: z.coerce.number().int().min(1, 'La cantidad debe ser al menos 1'),
            }),
        )
        .min(1, 'No hay productos en el pedido'),
});

const statusSchema = z.object({
    status: z.enum(['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'], {
        message: 'El estado tiene que ser pendiente, pagado, enviado, entregado o cancelado',
    }),
});

const confirmSchema = z.object({
    sessionId: z.string().min(1, 'Falta el sessionId de Stripe'),
});

export async function create(req: Request, res: Response) {
    const { items } = createSchema.parse(req.body);
    const order = await orderService.createOrder(req.user!.id, items);
    res.status(201).json({ message: 'Pedido creado exitosamente', order });
}

export async function myOrders(req: Request, res: Response) {
    res.json(await orderService.getUserOrders(req.user!.id));
}

export async function listAll(_req: Request, res: Response) {
    res.json(await orderService.getAllOrders());
}

export async function changeStatus(req: Request, res: Response) {
    const { status } = statusSchema.parse(req.body);
    const order = await orderService.changeStatus(req.params.id as string, status);
    res.json({ message: 'Estado actualizado', order });
}

export async function cancelMine(req: Request, res: Response) {
    const order = await orderService.cancelMine(req.params.id as string, req.user!.id);
    res.json({ message: 'Pedido cancelado', order });
}

export async function pay(req: Request, res: Response) {
    res.json(await orderService.createPayment(req.params.id as string, req.user!.id));
}

export async function confirmPayment(req: Request, res: Response) {
    const { sessionId } = confirmSchema.parse(req.body);
    const order = await orderService.confirmPayment(sessionId, req.user!.id);
    res.json({ message: 'Pago confirmado', order });
}