// endereço do backend
const API_URL = 'http://localhost:3000';

// token e usuário ficam guardados no navegador depois do login
const pegarToken = () => localStorage.getItem('token');
const pegarUsuario = () => JSON.parse(localStorage.getItem('usuario'));

const salvarSessao = (token, usuario) => {
  localStorage.setItem('token', token);
  localStorage.setItem('usuario', JSON.stringify(usuario));
};

const limparSessao = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
};

// todas as requisições passam por aqui (manda o token e trata os erros)
async function requisitar(url, opcoes = {}) {
  const cabecalhos = { 'Content-Type': 'application/json' };
  if (pegarToken()) cabecalhos['Authorization'] = `Bearer ${pegarToken()}`;

  let resp;
  try {
    resp = await fetch(API_URL + url, { ...opcoes, headers: cabecalhos });
  } catch {
    const erro = new Error('Não foi possível conectar com a API. Ela está rodando?');
    erro.status = 0;
    throw erro;
  }

  if (!resp.ok) {
    const corpo = await resp.json().catch(() => ({}));
    const erro = new Error(corpo.erro || `Erro HTTP ${resp.status}`);
    erro.status = resp.status;
    throw erro;
  }

  return resp.status === 204 ? null : resp.json();
}

const api = {
  login: (email, senha) => requisitar('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) }),
  listar: (filtros = '') => requisitar(`/filmes${filtros}`),
  categorias: () => requisitar('/filmes/categorias'),
  buscar: (id) => requisitar(`/filmes/${id}`),
  criar: (dados) => requisitar('/filmes', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id, dados) => requisitar(`/filmes/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),
  remover: (id) => requisitar(`/filmes/${id}`, { method: 'DELETE' })
};
