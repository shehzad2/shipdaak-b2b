import express from 'express';
import { auth } from '../middleware/auth';
import { checkPermission } from '../middleware/permission';

const router = express.Router();

router.post('/', auth, checkPermission('shipment.create'), (req, res) => {
  res.json({ message: 'Shipment created' });
});

router.get('/', auth, checkPermission('shipment.view'), (req, res) => {
  res.json({ message: 'Shipment list' });
});

export default router;