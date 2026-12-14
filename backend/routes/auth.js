import express from 'express';
import { login } from '../controllers/auth.js';

const router = express.Router();

/* ROTAS DE /auth */

router.post('/login', login);

export default router;
