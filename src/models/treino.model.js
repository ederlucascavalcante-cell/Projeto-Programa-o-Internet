// src/models/treino.model.js
// Treinos realizados (histórico) e em andamento: treinos_realizados ->
// treino_exercicios -> treino_series. Toda query filtra também por usuario_id
// (autorização, mesma lógica explicada em rotina.model.js).

const { pool, comConexao, comTransacao } = require('../config/db');
const { NaoEncontradoError } = require('../erros');

// Inicia um treino. Se vier rotinaId, copia os exercícios (e cria as linhas de
// série vazias, uma por series_alvo) da rotina pro treino, pra tela de treino
// ativo já abrir preenchida — é exatamente o que "Iniciar Treino Agora" em
// cima de um card de rotina precisa fazer. Sem rotinaId, o treino nasce vazio
// (o caso "treino em branco" que já era intencional na tela treino-ativo.html).
// Lança NaoEncontradoError se a rotina não existir ou não for do usuário.
async function iniciar(usuarioId, { rotinaId, nomeTreino }) {
    return comConexao(async conexao => {
        let exerciciosDaRotina = [];
        if (rotinaId) {
            const rotina = await conexao.query(
                'SELECT id FROM rotinas WHERE id = $1 AND usuario_id = $2', [rotinaId, usuarioId]
            );
            if (rotina.rows.length === 0) throw new NaoEncontradoError();

            const resultadoExercicios = await conexao.query(
                'SELECT exercicio_id, ordem, series_alvo FROM rotina_exercicios WHERE rotina_id = $1 ORDER BY ordem',
                [rotinaId]
            );
            exerciciosDaRotina = resultadoExercicios.rows;
        }

        return comTransacao(conexao, async () => {
            const resultadoTreino = await conexao.query(
                'INSERT INTO treinos_realizados (usuario_id, rotina_id, nome_treino, iniciado_em) VALUES ($1, $2, $3, NOW()) RETURNING id',
                [usuarioId, rotinaId || null, nomeTreino.trim()]
            );
            const treinoId = resultadoTreino.rows[0].id;

            for (const ex of exerciciosDaRotina) {
                const resultadoTreEx = await conexao.query(
                    'INSERT INTO treino_exercicios (treino_id, exercicio_id, ordem) VALUES ($1, $2, $3) RETURNING id',
                    [treinoId, ex.exercicio_id, ex.ordem]
                );
                const treinoExercicioId = resultadoTreEx.rows[0].id;

                const numeroDeSeries = ex.series_alvo || 1; // sem meta definida, começa com 1 série em branco
                for (let n = 1; n <= numeroDeSeries; n++) {
                    await conexao.query(
                        'INSERT INTO treino_series (treino_exercicio_id, numero_serie) VALUES ($1, $2)',
                        [treinoExercicioId, n]
                    );
                }
            }

            return treinoId;
        });
    });
}

// Detalhe (usado tanto pra retomar um treino em andamento quanto pra abrir um
// item do histórico); null se não for do usuário.
async function buscarDetalhe(id, usuarioId) {
    const { rows: treinos } = await pool.query(
        'SELECT id, rotina_id, nome_treino, iniciado_em, finalizado_em, volume_total_kg, observacoes FROM treinos_realizados WHERE id = $1 AND usuario_id = $2',
        [id, usuarioId]
    );
    if (treinos.length === 0) return null;

    const { rows: exercicios } = await pool.query(
        `SELECT te.id AS treino_exercicio_id, te.ordem, e.id AS exercicio_id, e.nome
         FROM treino_exercicios te
         JOIN exercicios e ON e.id = te.exercicio_id
         WHERE te.treino_id = $1
         ORDER BY te.ordem`,
        [id]
    );

    const { rows: series } = await pool.query(
        `SELECT s.treino_exercicio_id, s.numero_serie, s.peso_kg, s.repeticoes, s.concluida
         FROM treino_series s
         JOIN treino_exercicios te ON te.id = s.treino_exercicio_id
         WHERE te.treino_id = $1
         ORDER BY s.treino_exercicio_id, s.numero_serie`,
        [id]
    );

    const seriesPorExercicio = {};
    series.forEach(s => {
        if (!seriesPorExercicio[s.treino_exercicio_id]) seriesPorExercicio[s.treino_exercicio_id] = [];
        seriesPorExercicio[s.treino_exercicio_id].push(s);
    });

    const exerciciosComSeries = exercicios.map(ex => ({
        ...ex,
        series: seriesPorExercicio[ex.treino_exercicio_id] || []
    }));

    return { ...treinos[0], exercicios: exerciciosComSeries };
}

// Salva o estado final do treino (chamado quando o usuário clica "Fechar
// Treino") e marca finalizado_em. Assim como em rotina.model.js, substitui
// exercícios/séries inteiros em vez de tentar diff — mesma justificativa: mais
// simples, e o volume de dados por treino é baixo. Devolve o volume total (kg),
// regra de negócio: só séries CONCLUÍDAS contam (peso x repetições).
// Lança NaoEncontradoError se o treino não for do usuário.
async function finalizar(id, usuarioId, { exercicios, observacoes }) {
    return comConexao(async conexao => {
        const treinos = await conexao.query(
            'SELECT id FROM treinos_realizados WHERE id = $1 AND usuario_id = $2',
            [id, usuarioId]
        );
        if (treinos.rows.length === 0) throw new NaoEncontradoError();

        return comTransacao(conexao, async () => {
            await conexao.query('DELETE FROM treino_exercicios WHERE treino_id = $1', [id]);
            // treino_series é apagado em cascata pelo FK ON DELETE CASCADE (ver schema_postgres.sql)

            let volumeTotal = 0;

            if (Array.isArray(exercicios)) {
                for (let i = 0; i < exercicios.length; i++) {
                    const ex = exercicios[i];
                    const resultadoTreEx = await conexao.query(
                        'INSERT INTO treino_exercicios (treino_id, exercicio_id, ordem) VALUES ($1, $2, $3) RETURNING id',
                        [id, ex.exercicio_id, i + 1]
                    );
                    const treinoExercicioId = resultadoTreEx.rows[0].id;

                    const seriesDoExercicio = Array.isArray(ex.series) ? ex.series : [];
                    for (let n = 0; n < seriesDoExercicio.length; n++) {
                        const serie = seriesDoExercicio[n];
                        const peso = Number(serie.peso_kg) || null;
                        const reps = Number(serie.repeticoes) || null;
                        const concluida = !!serie.concluida;

                        await conexao.query(
                            'INSERT INTO treino_series (treino_exercicio_id, numero_serie, peso_kg, repeticoes, concluida) VALUES ($1, $2, $3, $4, $5)',
                            [treinoExercicioId, n + 1, peso, reps, concluida]
                        );

                        if (concluida) volumeTotal += (peso || 0) * (reps || 0);
                    }
                }
            }

            await conexao.query(
                'UPDATE treinos_realizados SET finalizado_em = NOW(), volume_total_kg = $1, observacoes = $2 WHERE id = $3',
                [volumeTotal, observacoes || null, id]
            );

            return volumeTotal;
        });
    });
}

// Histórico (só treinos já finalizados; um treino aberto e nunca fechado não
// deveria poluir a lista de histórico do usuário).
// GROUP BY t.id basta no Postgres porque id é a chave primária de treinos_realizados.
async function listarHistorico(usuarioId) {
    const { rows } = await pool.query(
        `SELECT t.id, t.nome_treino, t.iniciado_em, t.finalizado_em, t.volume_total_kg,
                COUNT(DISTINCT te.id) AS total_exercicios,
                COUNT(s.id) AS total_series
         FROM treinos_realizados t
         LEFT JOIN treino_exercicios te ON te.treino_id = t.id
         LEFT JOIN treino_series s ON s.treino_exercicio_id = te.id AND s.concluida = TRUE
         WHERE t.usuario_id = $1 AND t.finalizado_em IS NOT NULL
         GROUP BY t.id
         ORDER BY t.finalizado_em DESC`,
        [usuarioId]
    );
    return rows;
}

// Descarta um treino ainda não finalizado (usado por "Fechar Treino" sem
// salvar, na tela de treino ativo). Só apaga se finalizado_em for NULL: um
// treino já finalizado é histórico consumado, não resíduo — misturar
// "descartar rascunho" com "apagar histórico" na mesma operação criaria algo
// com dois níveis de risco atrás do mesmo nome.
//
// Um único DELETE em treinos_realizados basta: treino_exercicios e
// treino_series são apagados em cascata pelas FKs ON DELETE CASCADE
// definidas no schema (ver schema_postgres.sql) — não há necessidade de
// transação nem de deletar tabela por tabela aqui.
// true se descartou; false se não existe, não é do usuário ou já foi finalizado.
async function descartarEmAndamento(id, usuarioId) {
    const resultado = await pool.query(
        'DELETE FROM treinos_realizados WHERE id = $1 AND usuario_id = $2 AND finalizado_em IS NULL',
        [id, usuarioId]
    );
    return resultado.rowCount > 0;
}

module.exports = { iniciar, buscarDetalhe, finalizar, listarHistorico, descartarEmAndamento };
