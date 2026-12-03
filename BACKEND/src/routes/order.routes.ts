import { Router } from 'express';
import * as ctrl from '../controllers/order.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, ctrl.create);
router.get('/my-orders', authenticate, ctrl.myOrders);
router.post('/confirm-payment', authenticate, ctrl.confirmPayment);
router.post('/:id/pay', authenticate, ctrl.pay);
router.patch('/:id/cancel', authenticate, ctrl.cancelMine);
router.get('/', authenticate, authorize('admin'), ctrl.listAll); // solo admin
router.patch('/:id/status', authenticate, authorize('admin'), ctrl.changeStatus); // solo admin

export default router;