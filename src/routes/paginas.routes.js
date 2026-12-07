// src/routes/paginas.routes.js
// Rotas das PÁGINAS renderizadas no servidor (EJS). Ficam separadas das rotas
// de API (src/routes/index.js, montado em /api) porque respondem HTML e, sem
// login, REDIRECIONAM em vez de devolver 401 em JSON.

const express = require('express');
const { exigirLoginPagina } = require('../middleware/auth');
const paginas = require('../controllers/paginas.controller');

const router = express.Router();

// ---------- Públicas ----------
router.get('/', paginas.inicio);
router.get('/login', paginas.login);
router.get('/cadastro', paginas.cadastro);

// ---------- Exigem login ----------
router.get('/usuario', exigirLoginPagina, paginas.usuario);
router.get('/meu-treino', exigirLoginPagina, paginas.meuTreino);
router.get('/perfil', exigirLoginPagina, paginas.perfil);
router.get('/rotina-editor', exigirLoginPagina, paginas.rotinaEditor);
router.get('/treino-ativo', exigirLoginPagina, paginas.treinoAtivo);

// ---------- Compatibilidade com os endereços .html antigos ----------
// Favoritos, o link do README (.../inicio.html) e histórico do navegador ainda
// podem apontar para eles. Mantém a query string (ex.: treino-ativo.html?treino=5).
const ENDERECOS_ANTIGOS = {
    '/inicio.html': '/',
    '/login.html': '/login',
    '/Pcadastro.html': '/cadastro',
    '/usuario.html': '/usuario',
    '/meu-treino.html': '/meu-treino',
    '/perfil.html': '/perfil',
    '/rotina-editor.html': '/rotina-editor',
    '/treino-ativo.html': '/treino-ativo'
};

Object.entries(ENDERECOS_ANTIGOS).forEach(function ([antigo, novo]) {
    router.get(antigo, function (req, res) {
        const posicaoQuery = req.url.indexOf('?');
        const query = posicaoQuery === -1 ? '' : req.url.slice(posicaoQuery);
        res.redirect(novo + query);
    });
});

module.exports = router;
