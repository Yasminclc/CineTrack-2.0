# CineTrack

**Integrante:** Yasmin Conceição de Lima Carvalho
**Disciplina:** Desenvolvimento Web (FACET-SNP-307) - UNEMAT Sinop - 2026/2
**Professor:** Ivan Luiz Pedroso Pires
**Trabalho:** Avaliação Final - Aplicação Full-Stack (Frontend + Backend)

## Tema e descrição

O CineTrack é um catálogo de filmes. Comecei com ele na etapa de Introdução a Desenvolvimento Web, como um site estático com 40 filmes que já assisti (pôster, sinopse, trailer e a minha nota). Os dados ficavam em arquivos JSON.

Nesta versão final o site ganhou um backend:

- os filmes ficam salvos em um banco MySQL;
- o site busca os dados de uma API feita em Node.js com Express;
- qualquer pessoa pode ver, buscar, filtrar e ordenar os filmes;
- quem faz login pode cadastrar, editar e excluir filmes;
- cada filme fica ligado ao usuário que cadastrou. Só o dono consegue editar ou excluir; para os outros a API devolve 403.

## Tecnologias

- **Frontend:** HTML, CSS, JavaScript (fetch com async/await) e Bootstrap 5
- **Backend:** Node.js, Express, mysql2, jsonwebtoken, bcryptjs, dotenv, cors e nodemon
- **Banco:** MySQL

Usei o `bcryptjs` no lugar do `bcrypt` porque ele não precisa compilar nada no Windows. Os comandos são os mesmos.

## Autenticação escolhida

**Opção A - JWT.** O login confere o e-mail e a senha no banco (a senha fica salva com hash) e devolve um token que vale por 2 horas. O frontend guarda o token e o envia no cabeçalho `Authorization: Bearer <token>` nas rotas de criar, editar e excluir.

## Estrutura

```text
frontend/
  index.html
  css/style.css
  js/api.js        -> funções que chamam a API (fetch + token)
  js/app.js        -> lista, busca, login, cadastro, edição e exclusão
  assets/imagens/
backend/
  server.js
  banco.sql
  .env.example
  testes.http
  db/mysql.js
  middlewares/auth.js, erros.js
  routes/auth.js, filmes.js
  controllers/auth.js, filmes.js
```

## Banco de dados

São duas tabelas:

- `usuarios`: id, nome, email, senha_hash
- `filmes`: id, titulo, categoria, ano, pais, nota, generos, resumo, imagem, trailer, **usuario_id** (chave estrangeira para `usuarios.id`)

O `banco.sql` cria o banco `cinetrack`, as tabelas e já insere os 40 filmes e dois usuários para teste:

| E-mail | Senha |
|---|---|
| yasmin@cinetrack.com | cinetrack123 |
| visitante@cinetrack.com | cinetrack123 |

O usuário visitante serve para testar o 403: ele não consegue editar os filmes da Yasmin.

## Como executar

**1. Criar o banco**

Abra o `backend/banco.sql` no MySQL Workbench e execute tudo (botão do raio). Pelo terminal também funciona:

```bash
mysql -u root -p < backend/banco.sql
```

**2. Rodar a API**

```bash
cd backend
npm install
```

Copie o arquivo `.env.example` para `.env` e coloque a senha do seu MySQL em `DB_PASSWORD`. Depois:

```bash
npm run dev
```

Vai aparecer `Servidor rodando em http://localhost:3000`.

**3. Abrir o site**

Abra a pasta `frontend` no VS Code e use o Live Server no `index.html`. Ele abre em `http://127.0.0.1:5500`.

Se o Live Server abrir em outra porta, adicione o endereço em `CORS_ORIGIN` no `.env` e reinicie a API.

## Endpoints

| Método e rota | O que faz | Status |
|---|---|---|
| POST /auth/login | Faz login e devolve o token | 200, 400, 401 |
| GET /filmes?busca=&categoria=&campo=&ordem= | Lista os filmes. A busca e a ordenação são feitas no SQL; `campo` pode ser titulo, nota ou ano, e `ordem` pode ser asc ou desc | 200 |
| GET /filmes/categorias | Lista as categorias (para o filtro) | 200 |
| GET /filmes/:id | Busca um filme | 200, 404 |
| POST /filmes (com token) | Cadastra um filme. O dono vem do token | 201, 400, 401 |
| PUT /filmes/:id (com token) | Edita um filme (só o dono) | 200, 400, 401, 403, 404 |
| DELETE /filmes/:id (com token) | Exclui um filme (só o dono) | 204, 401, 403, 404 |

Os testes de cada rota estão no arquivo `backend/testes.http`.

## Uso de IA

Usei IA (Claude) como apoio para organizar o código seguindo os exemplos das aulas 13 a 16 e da avaliação final, para revisar e testar o projeto e para escrever este README.
