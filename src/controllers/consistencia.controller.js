// src/controllers/consistencia.controller.js
const ConsistenciaModel = require('../models/consistencia.model');
const { diasDaSemanaValidos } = require('../validacao');

// GET /api/consistencia — meta (dias escolhidos) + dias treinados nesta semana
async function obter(req, res) {
    try {
        const usuarioId = req.session.usuarioId;
        const [diasMeta, diasTreinados] = await Promise.all([
            ConsistenciaModel.buscarDiasMeta(usuarioId),
            ConsistenciaModel.buscarDiasTreinadosNaSemana(usuarioId)
        ]);
        res.json({ dias_meta: diasMeta, dias_treinados: diasTreinados });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao carregar a consistência semanal.' });
    }
}

// PUT /api/consistencia/meta — body: { dias: [1, 3, 5] }
async function salvarMeta(req, res) {
    const dias = (req.body || {}).dias;
    if (!diasDaSemanaValidos(dias)) {
        return res.status(400).json({ erro: 'Escolha de 1 a 7 dias válidos.' });
    }

    try {
        await ConsistenciaModel.substituirDiasMeta(req.session.usuarioId, dias);
        res.json({ dias_meta: [...dias].sort((a, b) => a - b) });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao salvar a meta semanal.' });
    }
}

module.exports = { obter, salvarMeta };