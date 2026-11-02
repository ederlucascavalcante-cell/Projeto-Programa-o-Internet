// src/models/consistencia.model.js
// Meta de dias de treino da semana (tabela usuario_dias_meta) e quais dias da
// semana atual o usuário treinou. Dias seguem Date.getDay(): 0 = domingo.

const { pool, comConexao, comTransacao } = require('../config/db');

async function buscarDiasMeta(usuarioId) {
    const [linhas] = await pool.query(
        'SELECT dia_semana FROM usuario_dias_meta WHERE usuario_id = ? ORDER BY dia_semana',
        [usuarioId]
    );
    return linhas.map(l => l.dia_semana);
}

// Mesma definição de "dia do treino" do calendário do perfil: iniciado_em, só
// treino finalizado. A semana começa no domingo (igual ao widget do front).
async function buscarDiasTreinadosNaSemana(usuarioId) {
    const [linhas] = await pool.query(
        `SELECT DISTINCT DAYOFWEEK(iniciado_em) - 1 AS dia
         FROM treinos_realizados
         WHERE usuario_id = ? AND finalizado_em IS NOT NULL
           AND iniciado_em >= DATE_SUB(CURDATE(), INTERVAL DAYOFWEEK(CURDATE()) - 1 DAY)
         ORDER BY dia`,
        [usuarioId]
    );
    return linhas.map(l => l.dia);
}

// Substitui a meta inteira. Em transação: se o INSERT falhar, o DELETE é
// desfeito e o usuário não perde a meta que já tinha.
async function substituirDiasMeta(usuarioId, dias) {
    await comConexao(conexao => comTransacao(conexao, async () => {
        await conexao.query('DELETE FROM usuario_dias_meta WHERE usuario_id = ?', [usuarioId]);
        await conexao.query(
            'INSERT INTO usuario_dias_meta (usuario_id, dia_semana) VALUES ?',
            [dias.map(d => [usuarioId, d])]
        );
    }));
}

module.exports = { buscarDiasMeta, buscarDiasTreinadosNaSemana, substituirDiasMeta };