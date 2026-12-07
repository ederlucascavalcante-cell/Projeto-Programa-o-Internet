// src/app.js
// Monta o app Express (sem escutar porta — isso é do server.js).
// Um único servidor Express serve as páginas (EJS em src/views), os arquivos
// estáticos (public/: CSS, JS do navegador e imagens) e a API (/api/...).
// Escolha deliberada: como front-end e back-end são a mesma origem
// (mesmo host:porta), o cookie de sessão funciona sem nenhuma configuração
// de CORS. Separar em dois servidores é a arquitetura "certa" pra um projeto
// que vai crescer e ter deploy independente de front/back, mas aqui isso
// seria complexidade que o projeto não pediu (YAGNI).

const path = require('path');
const express = require('express');
const sessao = require('./config/session');
const rotasDaApi = require('./routes');
const rotasDePaginas = require('./routes/paginas.routes');
const helpersDasViews = require('./views/helpers');

const PASTA_PUBLICA = path.join(__dirname, '..', 'public');

const app = express();

// Motor de templates: as páginas convertidas vivem em src/views/*.ejs.
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// Helpers de formatação ficam disponíveis em todas as views (ver src/views/helpers.js).
Object.assign(app.locals, helpersDasViews);
app.locals.MUSCULOS = require('./views/musculos'); // lista usada nos <select> de músculos

// Sem isso, o Express gera ETag pra toda resposta (inclusive JSON de API) e,
// quando o navegador reenvia esse ETag num If-None-Match, responde 304 SEM
// corpo. Pra uma página estática isso é ótimo; pra uma rota de API que o
// front-end espera poder chamar `.json()` em cima, é exatamente o bug que
// derrubou o carregamento de treino-ativo.html — 304 chega sem corpo, o
// `.json()` explode com "Unexpected end of JSON input", cai no catch, e a
// pessoa só vê um alert genérico sem entender por quê.
app.set('etag', false);

app.use(express.json());
app.use(sessao);

app.use('/api', rotasDaApi);

// Páginas EJS (inclui "/"). Precisam vir ANTES do express.static, senão um
// arquivo esquecido em public/ responderia no lugar da página renderizada.
app.use(rotasDePaginas);

app.use(express.static(PASTA_PUBLICA));

app.use((req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
});

module.exports = app;
