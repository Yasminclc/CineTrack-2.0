import express from 'express';
import { exigirLogin } from '../middlewares/auth.js';
import {
  listaFilmes,
  listaCategorias,
  buscaFilme,
  criaFilme,
  atualizaFilme,
  removeFilme
} from '../controllers/filmes.js';

const router = express.Router();

/* ROTAS DE /filmes */

router.get('/', listaFilmes);
router.get('/categorias', listaCategorias);
router.get('/:id', buscaFilme);
router.post('/', exigirLogin, criaFilme);
router.put('/:id', exigirLogin, atualizaFilme);
router.delete('/:id', exigirLogin, removeFilme);

export default router;
