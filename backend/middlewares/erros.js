// quando nenhuma rota responde
export const rotaNaoEncontrada = (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
};

// quando acontece um erro que não foi tratado (ex: JSON mal escrito)
export const tratarErros = (erro, req, res, next) => {
  console.error(erro);
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  res.status(500).json({ erro: 'Erro no servidor' });
};
