// src/controllers/rotinas.controller.js
const RotinaModel = require('../models/rotina.model');
const { NaoEncontradoError, DadosInvalidosError } = require('../erros');

const MSG_EXERCICIO_INVALIDO = 'A lista contém um exercício inválido.';

// GET /api/rotinas
async function listar(req, res) {
    try {
        res.json(await RotinaModel.listarPorUsuario(req.session.usuarioId));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao listar rotinas.' });
    }
}

// GET /api/rotinas/:id
async function obter(req, res) {
    try {
        const rotina = await RotinaModel.buscarDetalhe(req.params.id, req.session.usuarioId);
        if (!rotina) return res.status(404).json({ erro: 'Rotina não encontrada.' });
        res.json(rotina);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar rotina.' });
    }
}

// POST /api/rotinas
async function criar(req, res) {
    const { nome, descricao, exercicios } = req.body;

    if (!nome || !nome.trim()) return res.status(400).json({ erro: 'Nome da rotina é obrigatório.' });

    try {
        const id = await RotinaModel.criar(req.session.usuarioId, { nome, descricao, exercicios });
        res.status(201).json({ id });
    } catch (erro) {
        if (erro instanceof DadosInvalidosError) {
            return res.status(400).json({ erro: MSG_EXERCICIO_INVALIDO });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao criar rotina.' });
    }
}

// PUT /api/rotinas/:id
async function atualizar(req, res) {
    const { nome, descricao, exercicios } = req.body;

    if (!nome || !nome.trim()) return res.status(400).json({ erro: 'Nome da rotina é obrigatório.' });

    try {
        await RotinaModel.atualizar(req.params.id, req.session.usuarioId, { nome, descricao, exercicios });
        res.json({ id: Number(req.params.id) });
    } catch (erro) {
        if (erro instanceof NaoEncontradoError) {
            return res.status(404).json({ erro: 'Rotina não encontrada.' });
        }
        if (erro instanceof DadosInvalidosError) {
            return res.status(400).json({ erro: MSG_EXERCICIO_INVALIDO });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao atualizar rotina.' });
    }
}

// DELETE /api/rotinas/:id
async function excluir(req, res) {
    try {
        const apagou = await RotinaModel.excluir(req.params.id, req.session.usuarioId);
        if (!apagou) return res.status(404).json({ erro: 'Rotina não encontrada.' });
        res.status(204).end();
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao excluir rotina.' });
    }
}

module.exports = { listar, obter, criar, atualizar, excluir };
