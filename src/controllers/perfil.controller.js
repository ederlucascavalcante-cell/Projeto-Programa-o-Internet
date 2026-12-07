// src/controllers/perfil.controller.js
const UsuarioModel = require('../models/usuario.model');
const PesoCorporalModel = require('../models/peso-corporal.model');
const { emailValido } = require('../validacao');

const NOME_MAX = 120;
const EMAIL_MAX = 190;
const PESO_MIN_KG = 20;
const PESO_MAX_KG = 500;

// GET /api/perfil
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

// PUT /api/perfil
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
        req.session.usuarioNome = nome;
        res.json({ nome, email });
    } catch (erro) {
        if (erro.code === '23505') {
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
