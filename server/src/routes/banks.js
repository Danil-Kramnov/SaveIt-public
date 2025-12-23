import express from 'express';
import { 
  createLinkToken,
  connectBank,
  getConnectedBanks,
  syncAllBanks,
  disconnectBank
} from '../controllers/bankController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// POST /api/banks/link-token
router.post('/link-token', createLinkToken);

// POST /api/banks/connect
router.post('/connect', connectBank);

// GET /api/banks
router.get('/', getConnectedBanks);

// POST /api/banks/sync
router.post('/sync', syncAllBanks);

// DELETE /api/banks/:id
router.delete('/:id', disconnectBank);

export default router;
