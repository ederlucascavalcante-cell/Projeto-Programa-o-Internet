// src/controllers/treinos.controller.js
const TreinoModel = require('../models/treino.model');
const { NaoEncontradoError } = require('../erros');

// POST /api/treinos
async function iniciar(req, res) {
    const { rotina_id, nome_treino } = req.body;

    if (!nome_treino || !nome_treino.trim()) {
        return res.status(400).json({ erro: 'Nome do treino é obrigatório.' });
    }

    try {
        const id = await TreinoModel.iniciar(req.session.usuarioId, {
            rotinaId: rotina_id,
            nomeTreino: nome_treino
        });
        res.status(201).json({ id });
    } catch (erro) {
        if (erro instanceof NaoEncontradoError) {
            return res.status(404).json({ erro: 'Rotina não encontrada.' });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao iniciar treino.' });
    }
}

// GET /api/treinos/:id
async function obter(req, res) {
    try {
        const treino = await TreinoModel.buscarDetalhe(req.params.id, req.session.usuarioId);
        if (!treino) return res.status(404).json({ erro: 'Treino não encontrado.' });
        res.json(treino);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar treino.' });
    }
}

// PUT /api/treinos/:id
async function finalizar(req, res) {
    const { exercicios, observacoes } = req.body;

    try {
        const volumeTotal = await TreinoModel.finalizar(req.params.id, req.session.usuarioId, {
            exercicios,
            observacoes
        });
        res.json({ id: Number(req.params.id), volume_total_kg: volumeTotal });
    } catch (erro) {
        if (erro instanceof NaoEncontradoError) {
            return res.status(404).json({ erro: 'Treino não encontrado.' });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao finalizar treino.' });
    }
}

// GET /api/treinos
async function listar(req, res) {
    try {
        res.json(await TreinoModel.listarHistorico(req.session.usuarioId));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao listar histórico de treinos.' });
    }
}

// DELETE /api/treinos/:id
async function descartar(req, res) {
    try {
        const descartou = await TreinoModel.descartarEmAndamento(req.params.id, req.session.usuarioId);
        if (!descartou) {
            return res.status(404).json({ erro: 'Treino não encontrado ou já finalizado.' });
        }
        res.status(204).end();
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao descartar treino.' });
    }
}

module.exports = { iniciar, obter, finalizar, listar, descartar };
