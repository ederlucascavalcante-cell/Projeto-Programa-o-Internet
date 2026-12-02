// src/routes/paginas.routes.js
// Rotas das PÁGINAS renderizadas no servidor (EJS). Ficam separadas das rotas
// de API (src/routes/index.js, montado em /api) porque respondem HTML e, sem
// login, REDIRECIONAM em vez de devolver 401 em JSON.

const express = require('express');
const { exigirLoginPagina } = require('../middleware/auth');
const paginas = require('../controllers/paginas.controller');

const router = express.Router();

router.get('/usuario', exigirLoginPagina, paginas.usuario);
router.get('/meu-treino', exigirLoginPagina, paginas.meuTreino);

// Compatibilidade: as outras páginas (ainda .html estático), o login.js, o
// cadastro.js e o link do README ainda apontam para os endereços antigos.
// Remover estas linhas quando todas as referências forem atualizadas.
router.get('/usuario.html', (req, res) => res.redirect('/usuario'));
router.get('/meu-treino.html', (req, res) => res.redirect('/meu-treino'));

module.exports = router;
