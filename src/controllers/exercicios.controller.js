// src/controllers/exercicios.controller.js
const ExercicioModel = require('../models/exercicio.model');
const { DadosInvalidosError } = require('../erros');

// GET /api/exercicios
async function listar(req, res) {
    try {
        res.json(await ExercicioModel.listarDisponiveis(req.session.usuarioId));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao listar exercícios.' });
    }
}

// GET /api/exercicios/grupos-musculares
async function listarGruposMusculares(req, res) {
    try {
        res.json(await ExercicioModel.listarGruposMusculares());
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao listar grupos musculares.' });
    }
}

// POST /api/exercicios — cadastra exercício PERSONALIZADO do usuário logado.
async function criar(req, res) {
    const { nome, grupo_primario_chave, secundarios, descricao } = req.body;

    if (!nome || !nome.trim()) return res.status(400).json({ erro: 'Nome do exercício é obrigatório.' });
    if (!grupo_primario_chave) return res.status(400).json({ erro: 'Agrupamento primário é obrigatório.' });

    try {
        const id = await ExercicioModel.criarPersonalizado(req.session.usuarioId, {
            nome,
            grupoPrimarioChave: grupo_primario_chave,
            secundarios,
            descricao
        });
        res.status(201).json({ id });
    } catch (erro) {
        if (erro instanceof DadosInvalidosError) {
            return res.status(400).json({ erro: 'Agrupamento primário inválido.' });
        }
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar exercício.' });
    }
}

module.exports = { listar, listarGruposMusculares, criar };
