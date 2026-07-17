import { Router } from 'express';
import { signUp, login, refresh } from '../controllers/auth.controller.js';
import { protect, hasRole } from '../middleware/auth.js';

const router = Router();

router.post('/signup', signUp);
router.post('/login', login);
router.post('/refresh', refresh);

router.get('/me', protect, (req, res) => {
  const user = req.user.toJSON();
  delete user.password_hash;
  res.status(200).json({
    status: 'success',
    data: { user }
  });
});

router.get('/admin-only', protect, hasRole('Admin'), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome Admin!'
  });
});

export default router;
