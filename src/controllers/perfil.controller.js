// src/controllers/perfil.controller.js
// Dados da conta do usuário logado (nome, e-mail) e registro de peso corporal.
// Estatísticas de treino ficam em estatisticas.controller.js: são leituras
// agregadas sobre o histórico, uma responsabilidade diferente de "cuidar dos
// dados da conta".

const UsuarioModel = require('../models/usuario.model');
const PesoCorporalModel = require('../models/peso-corporal.model');
const { emailValido } = require('../validacao');

const NOME_MAX = 120;   // VARCHAR(120) em usuarios.nome
const EMAIL_MAX = 190;  // VARCHAR(190) em usuarios.email
const PESO_MIN_KG = 20;
const PESO_MAX_KG = 500;

// GET /api/perfil — nome, e-mail e total de treinos finalizados (a métrica
// do hero). /api/auth/me não serve aqui: só devolve id e nome.
async function obter(req, res) {
    try {
        const perfil = await UsuarioModel.buscarPerfil(req.session.usuarioId);
        if (!perfil) return res.status(404).json({ erro: 'Usuário não encontrado.' });
        res.json(perfil);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar perfil.' });
    }
}

// PUT /api/perfil — atualiza nome e e-mail. Senha fica de fora de propósito:
// ninguém pediu troca de senha nesta tela (YAGNI).
async function atualizar(req, res) {
    const nome = ((req.body || {}).nome || '').trim();
    const email = ((req.body || {}).email || '').trim().toLowerCase();

    if (!nome) return res.status(400).json({ erro: 'Nome é obrigatório.' });
    if (nome.length > NOME_MAX) return res.status(400).json({ erro: 'Nome muito longo.' });
    if (!emailValido(email) || email.length > EMAIL_MAX) {
        return res.status(400).json({ erro: 'Email inválido.' });
    }

    try {
        await UsuarioModel.atualizarPerfil(req.session.usuarioId, { nome, email });
        // /api/auth/me lê o nome da sessão; sem atualizar aqui, o "Bem-vindo,
        // {nome}" de usuario.html continuaria mostrando o nome antigo.
        req.session.usuarioNome = nome;
        res.json({ nome, email });
    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe uma conta com esse email.' });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao atualizar perfil.' });
    }
}

// GET /api/perfil/peso
async function listarPeso(req, res) {
    try {
        res.json(await PesoCorporalModel.listarHistorico(req.session.usuarioId));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar histórico de peso.' });
    }
}

// POST /api/perfil/peso
async function registrarPeso(req, res) {
    const peso = Number((req.body || {}).peso_kg);

    if (!Number.isFinite(peso) || peso < PESO_MIN_KG || peso > PESO_MAX_KG) {
        return res.status(400).json({ erro: `Informe um peso entre ${PESO_MIN_KG} e ${PESO_MAX_KG} kg.` });
    }

    try {
        await PesoCorporalModel.registrarHoje(req.session.usuarioId, peso);
        res.status(201).json({ peso_kg: peso });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao registrar peso.' });
    }
}

module.exports = { obter, atualizar, listarPeso, registrarPeso };
