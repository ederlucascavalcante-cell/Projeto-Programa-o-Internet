// src/models/consistencia.model.js
// Meta de dias de treino da semana (tabela usuario_dias_meta) e quais dias da
// semana atual o usuário treinou. Dias seguem Date.getDay(): 0 = domingo.

const { pool, comConexao, comTransacao } = require('../config/db');

async function buscarDiasMeta(usuarioId) {
    const { rows } = await pool.query(
        'SELECT dia_semana FROM usuario_dias_meta WHERE usuario_id = $1 ORDER BY dia_semana',
        [usuarioId]
    );
    return rows.map(l => l.dia_semana);
}

// Mesma definição de "dia do treino" do calendário do perfil: iniciado_em, só
// treino finalizado. A semana começa no domingo (igual ao widget do front).
// No Postgres, EXTRACT(DOW ...) já devolve 0 = domingo (por isso sem o "- 1"
// do DAYOFWEEK do MySQL). O ::int evita o retorno como string (numeric).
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

// Substitui a meta inteira. Em transação: se o INSERT falhar, o DELETE é
// desfeito e o usuário não perde a meta que já tinha.
// O INSERT usa unnest() para inserir o array de dias de uma vez (no mysql2
// era o "VALUES ?" com array de arrays, que não existe no pg).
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
