import db from '../db/mysql.js';

// traz o filme junto com o nome de quem cadastrou
const SELECT_FILMES = `
  SELECT filmes.*, usuarios.nome AS autor
  FROM filmes
  JOIN usuarios ON usuarios.id = filmes.usuario_id`;

// confere os campos obrigatórios; devolve a mensagem de erro ou null
const validar = (dados) => {
  const { titulo, categoria, nota, trailer } = dados;

  if (!titulo || !categoria)
    return 'titulo e categoria são obrigatórios';
  if (typeof nota !== 'number' || nota < 0 || nota > 10)
    return 'nota deve ser um número de 0 a 10';
  if (trailer && !trailer.startsWith('https://'))
    return 'o trailer deve ser um link começando com https://';
  return null;
};

// GET /filmes?busca=&categoria=&campo=&ordem=
export const listaFilmes = async (req, res) => {
  try {
    const busca = `%${req.query.busca ?? ''}%`;
    const categoria = req.query.categoria;

    // ORDER BY não aceita ?, então uso uma lista fechada
    const campo = ['titulo', 'nota', 'ano'].includes(req.query.campo) ? req.query.campo : 'titulo';
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC';

    let sql = `${SELECT_FILMES} WHERE (titulo LIKE ? OR generos LIKE ? OR resumo LIKE ?)`;
    const valores = [busca, busca, busca];

    if (categoria) {
      sql += ' AND categoria = ?';
      valores.push(categoria);
    }

    sql += ` ORDER BY ${campo} ${ordem}`;

    const [rows] = await db.query(sql, valores);
    res.status(200).json(rows);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar os filmes' });
  }
};

// GET /filmes/categorias
export const listaCategorias = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT DISTINCT categoria FROM filmes ORDER BY categoria');
    res.status(200).json(rows.map(r => r.categoria));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar as categorias' });
  }
};

// GET /filmes/:id
export const buscaFilme = async (req, res) => {
  try {
    const [rows] = await db.query(`${SELECT_FILMES} WHERE filmes.id = ?`, [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ erro: 'Filme não encontrado' });

    res.status(200).json(rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar o filme' });
  }
};

// POST /filmes (precisa de login)
export const criaFilme = async (req, res) => {
  try {
    const { titulo, categoria, ano, pais, nota, generos, resumo, imagem, trailer } = req.body || {};

    const erro = validar({ titulo, categoria, nota, trailer });
    if (erro) return res.status(400).json({ erro });

    // o dono vem do token, nunca do req.body
    const [r] = await db.query(
      `INSERT INTO filmes (titulo, categoria, ano, pais, nota, generos, resumo, imagem, trailer, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [titulo, categoria, ano || null, pais || null, nota, generos || null,
        resumo || null, imagem || null, trailer || null, req.usuario.id]);

    const [rows] = await db.query(`${SELECT_FILMES} WHERE filmes.id = ?`, [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao cadastrar o filme' });
  }
};

// PUT /filmes/:id (precisa de login e ser o dono)
export const atualizaFilme = async (req, res) => {
  try {
    const id = req.params.id;
    const [existe] = await db.query('SELECT * FROM filmes WHERE id = ?', [id]);

    if (existe.length === 0)
      return res.status(404).json({ erro: 'Filme não encontrado' });
    if (existe[0].usuario_id !== req.usuario.id)
      return res.status(403).json({ erro: 'Você não é o dono deste filme' });

    const { titulo, categoria, ano, pais, nota, generos, resumo, imagem, trailer } = req.body || {};

    const erro = validar({ titulo, categoria, nota, trailer });
    if (erro) return res.status(400).json({ erro });

    await db.query(
      `UPDATE filmes SET titulo = ?, categoria = ?, ano = ?, pais = ?, nota = ?,
       generos = ?, resumo = ?, imagem = ?, trailer = ? WHERE id = ?`,
      [titulo, categoria, ano || null, pais || null, nota, generos || null,
        resumo || null, imagem || null, trailer || null, id]);

    const [rows] = await db.query(`${SELECT_FILMES} WHERE filmes.id = ?`, [id]);
    res.status(200).json(rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao atualizar o filme' });
  }
};

// DELETE /filmes/:id (precisa de login e ser o dono)
export const removeFilme = async (req, res) => {
  try {
    const id = req.params.id;
    const [existe] = await db.query('SELECT * FROM filmes WHERE id = ?', [id]);

    if (existe.length === 0)
      return res.status(404).json({ erro: 'Filme não encontrado' });
    if (existe[0].usuario_id !== req.usuario.id)
      return res.status(403).json({ erro: 'Você não é o dono deste filme' });

    await db.query('DELETE FROM filmes WHERE id = ?', [id]);
    res.status(204).end();
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao excluir o filme' });
  }
};
