import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/mysql.js';

// POST /auth/login
export const login = async (req, res) => {
  try {
    const { email, senha } = req.body || {};

    if (!email || !senha)
      return res.status(400).json({ erro: 'email e senha são obrigatórios' });

    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    const usuario = rows[0];

    // compara a senha digitada com o hash salvo no banco
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash)))
      return res.status(401).json({ erro: 'E-mail ou senha incorretos' });

    const token = jwt.sign(
      { id: usuario.id, nome: usuario.nome, email: usuario.email },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.status(200).json({
      token,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao fazer login' });
  }
};
