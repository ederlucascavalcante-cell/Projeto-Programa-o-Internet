// src/controllers/estatisticas.controller.js
const EstatisticaModel = require('../models/estatistica.model');
const { mesValido } = require('../validacao');

// GET /api/estatisticas/semanal
async function semanal(req, res) {
    try {
        res.json(await EstatisticaModel.semanal(req.session.usuarioId));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao calcular estatísticas semanais.' });
    }
}

// GET /api/estatisticas/calendario?mes=YYYY-MM
async function calendario(req, res) {
    const mes = req.query.mes;
    if (!mesValido(mes)) {
        return res.status(400).json({ erro: 'Informe o mês no formato AAAA-MM.' });
    }

    try {
        res.json(await EstatisticaModel.calendario(req.session.usuarioId, mes));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar calendário de treinos.' });
    }
}

// GET /api/estatisticas/volume-muscular?periodo=semana|mes|ano
async function volumeMuscular(req, res) {
    const periodo = req.query.periodo;
    if (!EstatisticaModel.periodoValido(periodo)) {
        return res.status(400).json({ erro: 'Período inválido. Use semana, mes ou ano.' });
    }

    try {
        res.json(await EstatisticaModel.volumeMuscular(req.session.usuarioId, periodo));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao calcular volume por agrupamento.' });
    }
}

module.exports = { semanal, calendario, volumeMuscular };
