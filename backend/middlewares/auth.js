import jwt from 'jsonwebtoken';

// confere o token enviado no cabeçalho Authorization: Bearer <token>
export const exigirLogin = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');

  if (tipo !== 'Bearer' || !token)
    return res.status(401).json({ erro: 'Token não informado' });

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, nome, email }
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
};
