// src/models/consistencia.model.js

const { pool, comConexao, comTransacao } = require('../config/db');

async function buscarDiasMeta(usuarioId) {
    const { rows } = await pool.query(
        'SELECT dia_semana FROM usuario_dias_meta WHERE usuario_id = $1 ORDER BY dia_semana',
        [usuarioId]
    );
    return rows.map(l => l.dia_semana);
}

async function buscarDiasTreinadosNaSemana(usuarioId) {
    const { rows } = await pool.query(
        `SELECT DISTINCT EXTRACT(DOW FROM iniciado_em)::int AS dia
         FROM treinos_realizados
         WHERE usuario_id = $1 AND finalizado_em IS NOT NULL
           AND iniciado_em >= CURRENT_DATE - EXTRACT(DOW FROM CURRENT_DATE)::int
         ORDER BY dia`,
        [usuarioId]
    );
    return rows.map(l => l.dia);
}

async function substituirDiasMeta(usuarioId, dias) {
    await comConexao(conexao => comTransacao(conexao, async () => {
        await conexao.query('DELETE FROM usuario_dias_meta WHERE usuario_id = $1', [usuarioId]);
        await conexao.query(
            'INSERT INTO usuario_dias_meta (usuario_id, dia_semana) SELECT $1, unnest($2::smallint[])',
            [usuarioId, dias]
        );
    }));
}

module.exports = { buscarDiasMeta, buscarDiasTreinadosNaSemana, substituirDiasMeta };
