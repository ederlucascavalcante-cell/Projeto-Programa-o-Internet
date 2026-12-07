// src/models/rotina.model.js
const { pool, comConexao, comTransacao } = require('../config/db');
const { NaoEncontradoError, DadosInvalidosError } = require('../erros');

async function listarPorUsuario(usuarioId) {
    const { rows } = await pool.query(
        `SELECT r.id, r.nome, r.descricao, r.criado_em,
                COUNT(re.id) AS total_exercicios,
                COALESCE(SUM(re.series_alvo), 0) AS total_series_alvo
         FROM rotinas r
         LEFT JOIN rotina_exercicios re ON re.rotina_id = r.id
         WHERE r.usuario_id = $1
         GROUP BY r.id
         ORDER BY r.criado_em DESC`,
        [usuarioId]
    );
    return rows;
}

async function buscarDetalhe(id, usuarioId) {
    const { rows: rotinas } = await pool.query(
        'SELECT id, nome, descricao FROM rotinas WHERE id = $1 AND usuario_id = $2',
        [id, usuarioId]
    );
    if (rotinas.length === 0) return null;

    const { rows: exercicios } = await pool.query(
        `SELECT re.id AS rotina_exercicio_id, re.ordem, re.series_alvo,
                re.reps_alvo_min, re.reps_alvo_max,
                e.id AS exercicio_id, e.nome, e.grupo_primario_id
         FROM rotina_exercicios re
         JOIN exercicios e ON e.id = re.exercicio_id
         WHERE re.rotina_id = $1
         ORDER BY re.ordem`,
        [id]
    );

    return { ...rotinas[0], exercicios };
}

async function criar(usuarioId, { nome, descricao, exercicios }) {
    return comConexao(async conexao => {
        await garantirExerciciosPermitidos(conexao, usuarioId, exercicios);

        return comTransacao(conexao, async () => {
            const resultado = await conexao.query(
                'INSERT INTO rotinas (usuario_id, nome, descricao) VALUES ($1, $2, $3) RETURNING id',
                [usuarioId, nome.trim(), descricao || null]
            );
            const rotinaId = resultado.rows[0].id;

            await inserirExerciciosDaRotina(conexao, rotinaId, exercicios);
            return rotinaId;
        });
    });
}

async function atualizar(id, usuarioId, { nome, descricao, exercicios }) {
    return comConexao(async conexao => {
        const rotinas = await conexao.query(
            'SELECT id FROM rotinas WHERE id = $1 AND usuario_id = $2',
            [id, usuarioId]
        );
        if (rotinas.rows.length === 0) throw new NaoEncontradoError();

        await garantirExerciciosPermitidos(conexao, usuarioId, exercicios);

        return comTransacao(conexao, async () => {
            await conexao.query('UPDATE rotinas SET nome = $1, descricao = $2 WHERE id = $3', [
                nome.trim(), descricao || null, id
            ]);
            await conexao.query('DELETE FROM rotina_exercicios WHERE rotina_id = $1', [id]);
            await inserirExerciciosDaRotina(conexao, id, exercicios);
        });
    });
}

async function excluir(id, usuarioId) {
    const resultado = await pool.query(
        'DELETE FROM rotinas WHERE id = $1 AND usuario_id = $2',
        [id, usuarioId]
    );
    return resultado.rowCount > 0;
}

async function garantirExerciciosPermitidos(conexao, usuarioId, exercicios) {
    if (!Array.isArray(exercicios) || exercicios.length === 0) return;

    const ids = Array.from(new Set(exercicios.map(ex => Number(ex.exercicio_id))));
    if (ids.some(id => !Number.isInteger(id) || id < 1)) throw new DadosInvalidosError();

    const { rows } = await conexao.query(
        'SELECT id FROM exercicios WHERE id = ANY($1::int[]) AND (usuario_id IS NULL OR usuario_id = $2)',
        [ids, usuarioId]
    );
    if (rows.length !== ids.length) throw new DadosInvalidosError();
}

async function inserirExerciciosDaRotina(conexao, rotinaId, exercicios) {
    if (!Array.isArray(exercicios) || exercicios.length === 0) return;

    for (let i = 0; i < exercicios.length; i++) {
        const ex = exercicios[i];
        await conexao.query(
            `INSERT INTO rotina_exercicios
                (rotina_id, exercicio_id, ordem, series_alvo, reps_alvo_min, reps_alvo_max)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                rotinaId,
                ex.exercicio_id,
                i + 1,
                ex.series_alvo || null,
                ex.reps_alvo_min || null,
                ex.reps_alvo_max || null
            ]
        );
    }
}

module.exports = { listarPorUsuario, buscarDetalhe, criar, atualizar, excluir };
