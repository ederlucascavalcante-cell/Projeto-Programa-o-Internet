// src/controllers/auth.controller.js
// Camada HTTP da autenticação: lê a requisição, valida a entrada, chama o
// model e decide status/mensagem. Nenhum SQL aqui.

const UsuarioModel = require('../models/usuario.model');
const { emailValido, senhaValida } = require('../validacao');

// POST /api/auth/cadastro
async function cadastro(req, res) {
    const nome = (req.body.nome || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const senha = req.body.senha || '';

    if (!nome) return res.status(400).json({ erro: 'Nome é obrigatório.' });
    if (!emailValido(email)) return res.status(400).json({ erro: 'Email inválido.' });
    if (!senhaValida(senha)) {
        return res.status(400).json({ erro: 'Senha precisa ter 8+ caracteres, com letras e números.' });
    }

    try {
        const id = await UsuarioModel.cadastrar({ nome, email, senha });

        req.session.usuarioId = id;
        req.session.usuarioNome = nome;

        res.status(201).json({ id, nome, email });
    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe uma conta com esse email.' });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
    }
}

// POST /api/auth/login
async function login(req, res) {
    const email = (req.body.email || '').trim().toLowerCase();
    const senha = req.body.senha || '';

    if (!email || !senha) {
        return res.status(400).json({ erro: 'Email e senha são obrigatórios.' });
    }

    try {
        const usuario = await UsuarioModel.autenticar(email, senha);

        // Mensagem de erro genérica de propósito, tanto pra email inexistente
        // quanto pra senha errada — não dar dica de qual dos dois está errado
        // é o mínimo esperado pra não facilitar enumeração de emails cadastrados.
        if (!usuario) {
            return res.status(401).json({ erro: 'Email ou senha incorretos.' });
        }

        req.session.usuarioId = usuario.id;
        req.session.usuarioNome = usuario.nome;

        res.json({ id: usuario.id, nome: usuario.nome, email });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao fazer login.' });
    }
}

// POST /api/auth/logout
function logout(req, res) {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.status(204).end();
    });
}

// GET /api/auth/me — usado pelas páginas pra saber se tem alguém logado
// (e pegar o nome, pro "Bem-vindo de volta, {nome}" de usuario.html)
function me(req, res) {
    if (!req.session.usuarioId) {
        return res.status(401).json({ erro: 'Não autenticado.' });
    }
    res.json({ id: req.session.usuarioId, nome: req.session.usuarioNome });
}

module.exports = { cadastro, login, logout, me };
