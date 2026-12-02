// src/models/estatistica.model.js

const { pool } = require('../config/db');

// ---- Regra de negócio do volume músculo-série ----
const PESO_GRUPO_PRIMARIO = 1.0;
const PESO_GRUPO_SECUNDARIO = 0.5;

const SEMANAS_NO_GRAFICO = 8;

const INICIO_DO_PERIODO = {
    semana: "date_trunc('week', CURRENT_DATE::timestamp)",
    mes: "date_trunc('month', CURRENT_DATE::timestamp)",
    ano: "date_trunc('year', CURRENT_DATE::timestamp)"
};

function periodoValido(periodo) {
    return typeof periodo === 'string' && Object.hasOwn(INICIO_DO_PERIODO, periodo);
}

function somarDias(dataIso, dias) {
    const d = new Date(dataIso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
}

async function semanal(usuarioId) {
    const { rows: [{ segunda }] } = await pool.query(
        "SELECT to_char(date_trunc('week', CURRENT_DATE::timestamp), 'YYYY-MM-DD') AS segunda"
    );

    const { rows: linhas } = await pool.query(
        `SELECT to_char(date_trunc('week', iniciado_em), 'YYYY-MM-DD') AS inicio,
                COUNT(*) AS treinos,
                COALESCE(SUM(volume_total_kg), 0) AS volume_kg,
                COALESCE(SUM(FLOOR(EXTRACT(EPOCH FROM (finalizado_em - iniciado_em)) / 60)), 0) AS duracao_min
         FROM treinos_realizados
         WHERE usuario_id = $1 AND finalizado_em IS NOT NULL
           AND iniciado_em >= date_trunc('week', CURRENT_DATE::timestamp) - $2::int * INTERVAL '1 week'
         GROUP BY 1`,
        [usuarioId, SEMANAS_NO_GRAFICO - 1]
    );

    const porInicio = {};
    linhas.forEach(l => { porInicio[l.inicio] = l; });

    const semanas = [];
    for (let i = SEMANAS_NO_GRAFICO - 1; i >= 0; i--) {
        const inicio = somarDias(segunda, -7 * i);
        const l = porInicio[inicio];
        semanas.push({
            inicio,
            treinos: l ? Number(l.treinos) : 0,
            volume_kg: l ? Number(l.volume_kg) : 0,
            duracao_min: l ? Number(l.duracao_min) : 0
        });
    }
    return semanas;
}

async function calendario(usuarioId, mes) {
    const primeiroDia = mes + '-01';

    const { rows: linhas } = await pool.query(
        `SELECT id, nome_treino, volume_total_kg,
                to_char(iniciado_em, 'YYYY-MM-DD') AS dia
         FROM treinos_realizados
         WHERE usuario_id = $1 AND finalizado_em IS NOT NULL
           AND iniciado_em >= $2::date AND iniciado_em < ($2::date + INTERVAL '1 month')
         ORDER BY iniciado_em`,
        [usuarioId, primeiroDia]
    );
    return linhas.map(l => ({
        id: l.id,
        nome_treino: l.nome_treino,
        volume_total_kg: Number(l.volume_total_kg || 0),
        dia: l.dia
    }));
}

async function volumeMuscular(usuarioId, periodo) {
    const { rows: linhas } = await pool.query(
        `SELECT g.chave, g.rotulo, SUM(sx.total_series * pg.peso) AS series
         FROM (
             SELECT te.exercicio_id, COUNT(s.id) AS total_series
             FROM treinos_realizados t
             JOIN treino_exercicios te ON te.treino_id = t.id
             JOIN treino_series s ON s.treino_exercicio_id = te.id AND s.concluida = TRUE
             WHERE t.usuario_id = $1 AND t.finalizado_em IS NOT NULL
               AND t.iniciado_em >= ${INICIO_DO_PERIODO[periodo]}
             GROUP BY te.exercicio_id
         ) sx
         JOIN (
             SELECT id AS exercicio_id, grupo_primario_id AS grupo_id, $2::numeric AS peso FROM exercicios
             UNION ALL
             SELECT exercicio_id, grupo_id, $3::numeric AS peso FROM exercicio_grupos_secundarios
         ) pg ON pg.exercicio_id = sx.exercicio_id
         JOIN grupos_musculares g ON g.id = pg.grupo_id
         GROUP BY g.id, g.chave, g.rotulo
         ORDER BY series DESC, g.rotulo`,
        [usuarioId, PESO_GRUPO_PRIMARIO, PESO_GRUPO_SECUNDARIO]
    );
    return linhas.map(l => ({ chave: l.chave, rotulo: l.rotulo, series: Number(l.series) }));
}

module.exports = { periodoValido, semanal, calendario, volumeMuscular };
