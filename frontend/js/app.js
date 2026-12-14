// CineTrack - Desenvolvimento Web
// app.js: listagem, busca, login, cadastro/edição/exclusão de filmes
// (as chamadas para a API ficam no api.js)

const $ = (seletor) => document.querySelector(seletor);

const POSTER_PADRAO = 'assets/imagens/sem-poster.svg';

let filmes = [];          // lista que veio da API
let filmeAbertoId = null; // filme aberto no modal de detalhes

let modalDetalhes, modalLogin, modalFilme;

document.addEventListener('DOMContentLoaded', () => {
  modalDetalhes = new bootstrap.Modal('#filmeModal');
  modalLogin = new bootstrap.Modal('#loginModal');
  modalFilme = new bootstrap.Modal('#formFilmeModal');

  // busca, filtro e ordenação
  $('#form-filtros').addEventListener('submit', (e) => e.preventDefault());
  $('#campo-busca').addEventListener('input', carregarCatalogo);
  $('#filtro-categoria').addEventListener('change', carregarCatalogo);
  $('#filtro-ordem').addEventListener('change', carregarCatalogo);
  $('#limpar-busca').addEventListener('click', () => {
    $('#campo-busca').value = '';
    carregarCatalogo();
  });
  $('#limpar-filtros').addEventListener('click', limparFiltros);
  $('#limpar-vazio').addEventListener('click', limparFiltros);
  $('#tentar-novamente').addEventListener('click', carregarTudo);

  // detalhes
  $('#tentar-detalhes').addEventListener('click', () => abrirDetalhes(filmeAbertoId));
  $('#filmeModal').addEventListener('hidden.bs.modal', () => {
    $('#modalTrailer').src = ''; // para o vídeo quando fecha
  });

  // login
  $('#btn-entrar').addEventListener('click', () => abrirLogin(''));
  $('#btn-sair').addEventListener('click', sair);
  $('#form-login').addEventListener('submit', fazerLogin);

  // cadastro e edição
  $('#btn-novo').addEventListener('click', abrirFormularioNovo);
  $('#form-filme').addEventListener('submit', salvarFilme);

  mostrarUsuario();
  carregarTudo();
});

async function carregarTudo() {
  await carregarCatalogo();
  carregarCategorias();
  carregarResumo();
}

// ---------- LOGIN ----------

// mostra ou esconde o que depende de login
function mostrarUsuario() {
  const usuario = pegarUsuario();

  $('#area-visitante').classList.toggle('d-none', usuario !== null);
  $('#area-usuario').classList.toggle('d-none', usuario === null);
  $('#btn-novo').classList.toggle('d-none', usuario === null);

  if (usuario) {
    $('#nome-usuario').textContent = usuario.nome;
    $('#email-usuario').textContent = usuario.email;
    $('#avatar-usuario').textContent = usuario.nome[0].toUpperCase();
  }
}

function abrirLogin(aviso) {
  $('#form-login').reset();
  $('#form-login').classList.remove('was-validated');
  mostrarErroLogin(aviso);
  modalLogin.show();
}

function mostrarErroLogin(texto) {
  $('#login-erro').textContent = texto;
  $('#login-erro').classList.toggle('d-none', !texto);
}

async function fazerLogin(e) {
  e.preventDefault();
  const form = $('#form-login');

  form.classList.add('was-validated');
  if (!form.checkValidity()) return;

  try {
    const resposta = await api.login(form.email.value.trim(), form.senha.value);
    salvarSessao(resposta.token, resposta.usuario);
    modalLogin.hide();
    mostrarUsuario();
    renderizar(); // mostra os botões de editar/excluir nos filmes do usuário
    mostrarMensagem(`Olá, ${resposta.usuario.nome}!`, 'success');
  } catch (erro) {
    mostrarErroLogin(erro.message);
  }
}

function sair() {
  limparSessao();
  mostrarUsuario();
  renderizar();
}

// ---------- LISTAGEM ----------

// monta a query string com a busca, a categoria e a ordenação
function montarFiltros() {
  const busca = encodeURIComponent($('#campo-busca').value.trim());
  const categoria = encodeURIComponent($('#filtro-categoria').value);
  const [campo, ordem] = $('#filtro-ordem').value.split('-');
  return `?busca=${busca}&categoria=${categoria}&campo=${campo}&ordem=${ordem}`;
}

async function carregarCatalogo() {
  mostrarEstado('loading');
  $('#contador-resultados').textContent = 'Carregando...';

  try {
    filmes = await api.listar(montarFiltros());
    renderizar();
  } catch (erro) {
    mostrarEstado('erro');
    $('#contador-resultados').textContent = 'Não disponível';
    tratarErro(erro);
  }
}

async function carregarCategorias() {
  try {
    const categorias = await api.categorias();
    const selecionada = $('#filtro-categoria').value;

    $('#filtro-categoria').innerHTML = '<option value="">Todas</option>';
    $('#lista-categorias').innerHTML = '';

    categorias.forEach((categoria) => {
      $('#filtro-categoria').appendChild(new Option(categoria, categoria));
      $('#lista-categorias').appendChild(new Option(categoria));
    });

    $('#filtro-categoria').value = selecionada;
  } catch (erro) {
    console.error(erro);
  }
}

// números do topo da página (usa a lista completa, ordenada pela nota)
async function carregarResumo() {
  try {
    const todos = await api.listar('?campo=nota&ordem=desc');
    const categorias = new Set(todos.map((f) => f.categoria));
    const destaque = todos[0];

    $('#total-filmes').textContent = todos.length;
    $('#total-generos').textContent = categorias.size;

    if (destaque) {
      $('#maior-nota').textContent = `${destaque.nota}/10`;
      $('#hero-poster').src = destaque.imagem || POSTER_PADRAO;
      $('#hero-title').textContent = destaque.titulo;
      $('#hero-rating').textContent = destaque.nota;
    }
  } catch (erro) {
    console.error(erro);
  }
}

function limparFiltros() {
  $('#campo-busca').value = '';
  $('#filtro-categoria').value = '';
  $('#filtro-ordem').value = 'titulo-asc';
  carregarCatalogo();
}

function renderizar() {
  const grid = $('#catalogo-grid');
  grid.innerHTML = '';

  $('#contador-resultados').textContent = `${filmes.length} filme(s) encontrado(s)`;

  if (filmes.length === 0) {
    mostrarEstado('vazio');
    return;
  }

  mostrarEstado('catalogo');
  filmes.forEach((filme) => grid.appendChild(criarCard(filme)));
}

// cria o card de um filme usando createElement
function criarCard(filme) {
  const coluna = document.createElement('div');
  coluna.className = 'col';

  const card = document.createElement('article');
  card.className = 'movie-card';

  // pôster
  const posterWrap = document.createElement('div');
  posterWrap.className = 'poster-wrap';

  const img = document.createElement('img');
  img.src = filme.imagem || POSTER_PADRAO;
  img.alt = `Pôster do filme ${filme.titulo}`;
  img.loading = 'lazy';

  const nota = document.createElement('span');
  nota.className = 'movie-rating';
  nota.textContent = `★ ${filme.nota}/10`;

  const categoria = document.createElement('span');
  categoria.className = 'movie-category';
  categoria.textContent = filme.categoria;

  posterWrap.append(img, nota, categoria);

  // texto
  const corpo = document.createElement('div');
  corpo.className = 'movie-body';

  const badges = document.createElement('div');
  badges.className = 'movie-badges';
  separarGeneros(filme.generos).slice(0, 2).forEach((genero) => {
    const badge = document.createElement('span');
    badge.className = 'badge movie-badge';
    badge.textContent = genero;
    badges.appendChild(badge);
  });

  const titulo = document.createElement('h3');
  titulo.className = 'movie-title';
  titulo.textContent = filme.titulo;

  const info = document.createElement('div');
  info.className = 'movie-meta';
  info.textContent = [filme.ano, filme.pais].filter(Boolean).join(' • ');

  const resumo = document.createElement('p');
  resumo.className = 'movie-summary';
  resumo.textContent = filme.resumo || '';

  const autor = document.createElement('small');
  autor.className = 'movie-author';
  autor.textContent = `por ${filme.autor}`;

  const btnDetalhes = document.createElement('button');
  btnDetalhes.type = 'button';
  btnDetalhes.className = 'btn details-btn';
  btnDetalhes.textContent = 'Ver detalhes';
  btnDetalhes.addEventListener('click', () => abrirDetalhes(filme.id));

  corpo.append(badges, titulo, info, resumo, autor, btnDetalhes);

  // editar e excluir aparecem só para o dono (quem protege de verdade é a API)
  const usuario = pegarUsuario();
  if (usuario && filme.usuario_id === usuario.id) {
    const acoes = document.createElement('div');
    acoes.className = 'owner-actions';

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn btn-sm btn-outline-dark';
    btnEditar.textContent = 'Editar';
    btnEditar.addEventListener('click', () => abrirFormularioEdicao(filme));

    const btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.className = 'btn btn-sm btn-outline-danger';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.addEventListener('click', () => excluirFilme(filme));

    acoes.append(btnEditar, btnExcluir);
    corpo.appendChild(acoes);
  }

  card.append(posterWrap, corpo);
  coluna.appendChild(card);
  return coluna;
}

// ---------- DETALHES ----------

async function abrirDetalhes(id) {
  filmeAbertoId = id;
  $('#modal-loading').classList.remove('d-none');
  $('#modal-error').classList.add('d-none');
  $('#modal-content-data').classList.add('d-none');
  modalDetalhes.show();

  try {
    const filme = await api.buscar(id);
    preencherDetalhes(filme);
  } catch (erro) {
    $('#modal-loading').classList.add('d-none');
    $('#modal-error').classList.remove('d-none');
    $('#modal-error-texto').textContent = erro.message;
  }
}

function preencherDetalhes(filme) {
  $('#modal-loading').classList.add('d-none');
  $('#modal-content-data').classList.remove('d-none');

  $('#modalTitulo').textContent = filme.titulo;
  $('#modal-imagem').src = filme.imagem || POSTER_PADRAO;
  $('#modal-imagem').alt = `Imagem do filme ${filme.titulo}`;
  $('#modalDescricao').textContent = filme.resumo || 'Sem sinopse.';
  $('#modalNota').textContent = filme.nota;
  $('#modalAno').textContent = filme.ano || 'Não informado';
  $('#modalPais').textContent = filme.pais || 'Não informado';
  $('#modalCategoria').textContent = filme.categoria;
  $('#modalAutor').textContent = filme.autor;

  $('#modal-generos').innerHTML = '';
  separarGeneros(filme.generos).forEach((genero) => {
    const span = document.createElement('span');
    span.className = 'modal__genre';
    span.textContent = genero;
    $('#modal-generos').appendChild(span);
  });

  const estrelas = Math.round(filme.nota);
  $('#modalEstrelas').textContent = '★'.repeat(estrelas) + '☆'.repeat(10 - estrelas);
  $('#modalEstrelas').setAttribute('aria-label', `Nota ${filme.nota} de 10`);

  // aceita link normal do YouTube e transforma no link de "embed"
  const trailer = (filme.trailer || '')
    .replace('watch?v=', 'embed/')
    .replace('youtu.be/', 'www.youtube.com/embed/');
  const ehYoutube = trailer.startsWith('https://www.youtube.com/embed/');

  $('#area-trailer').classList.toggle('d-none', !ehYoutube);
  $('#modalTrailer').src = ehYoutube ? trailer : '';
}

// ---------- CADASTRO, EDIÇÃO E EXCLUSÃO ----------

// o mesmo formulário serve para criar (id vazio) e editar (id preenchido)
function abrirFormularioNovo() {
  $('#form-filme').reset();
  $('#form-filme').classList.remove('was-validated');
  $('#filme-id').value = '';
  $('#formFilmeTitulo').textContent = 'Novo filme';
  $('#btn-salvar').textContent = 'Adicionar';
  modalFilme.show();
}

function abrirFormularioEdicao(filme) {
  const form = $('#form-filme');
  form.classList.remove('was-validated');

  $('#filme-id').value = filme.id;
  form.titulo.value = filme.titulo;
  form.categoria.value = filme.categoria;
  form.nota.value = filme.nota;
  form.ano.value = filme.ano || '';
  form.pais.value = filme.pais || '';
  form.generos.value = filme.generos || '';
  form.resumo.value = filme.resumo || '';
  form.imagem.value = filme.imagem || '';
  form.trailer.value = filme.trailer || '';

  $('#formFilmeTitulo').textContent = 'Editar filme';
  $('#btn-salvar').textContent = 'Salvar alterações';
  modalFilme.show();
}

async function salvarFilme(e) {
  e.preventDefault();
  const form = $('#form-filme');

  // validação antes de enviar
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;

  const id = $('#filme-id').value;
  const dados = {
    titulo: form.titulo.value.trim(),
    categoria: form.categoria.value.trim(),
    nota: Number(form.nota.value),
    ano: form.ano.value ? Number(form.ano.value) : null,
    pais: form.pais.value.trim(),
    generos: form.generos.value.trim(),
    resumo: form.resumo.value.trim(),
    imagem: form.imagem.value.trim(),
    trailer: form.trailer.value.trim()
  };

  try {
    if (id) {
      await api.atualizar(id, dados);
      mostrarMensagem('Filme atualizado!', 'success');
    } else {
      await api.criar(dados);
      mostrarMensagem('Filme adicionado!', 'success');
    }
    modalFilme.hide();
    await carregarTudo(); // atualiza a lista sem recarregar a página
  } catch (erro) {
    modalFilme.hide();
    tratarErro(erro);
  }
}

async function excluirFilme(filme) {
  if (!confirm(`Excluir "${filme.titulo}"?`)) return;

  try {
    await api.remover(filme.id);
    mostrarMensagem('Filme excluído.', 'success');
    await carregarTudo();
  } catch (erro) {
    tratarErro(erro);
  }
}

// ---------- MENSAGENS E ERROS ----------

// mostra um alerta do Bootstrap no canto da tela
function mostrarMensagem(texto, tipo) {
  const alerta = document.createElement('div');
  alerta.className = `alert alert-${tipo} alert-dismissible fade show`;
  alerta.setAttribute('role', 'alert');
  alerta.textContent = texto;

  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'btn-close';
  fechar.setAttribute('data-bs-dismiss', 'alert');
  fechar.setAttribute('aria-label', 'Fechar');
  alerta.appendChild(fechar);

  $('#mensagens').appendChild(alerta);
  setTimeout(() => alerta.remove(), 5000);
}

function tratarErro(erro) {
  console.error(erro);

  if (erro.status === 401) {
    // token inválido ou vencido: volta para o login
    sair();
    abrirLogin('Sua sessão expirou. Faça login novamente.');
  } else if (erro.status === 404) {
    mostrarMensagem('Filme não encontrado.', 'danger');
  } else if (erro.status === 500) {
    mostrarMensagem('Erro no servidor. Tente novamente.', 'danger');
  } else {
    mostrarMensagem(erro.message, 'danger'); // 400, 403 e falta de conexão
  }
}

// ---------- AUXILIARES ----------

// mostra só um estado da lista: carregando, erro, vazio ou os cards
function mostrarEstado(estado) {
  $('#estado-carregamento').classList.toggle('d-none', estado !== 'loading');
  $('#estado-erro').classList.toggle('d-none', estado !== 'erro');
  $('#estado-vazio').classList.toggle('d-none', estado !== 'vazio');
  $('#catalogo-grid').classList.toggle('d-none', estado !== 'catalogo');
}

// "Ação, Terror" -> ["Ação", "Terror"]
function separarGeneros(texto) {
  return (texto || '').split(',').map((g) => g.trim()).filter((g) => g !== '');
}
