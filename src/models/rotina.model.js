// src/models/rotina.model.js
// Rotinas (modelos de treino) e seus exercícios.
//
// Toda query que recebe o id de uma rotina também filtra por "usuario_id".
// Isso não é redundância — sem isso, qualquer usuário logado poderia editar
// ou apagar a rotina de outro só adivinhando o id (autenticação garante
// "alguém está logado", não garante "esse alguém pode mexer nisso aqui";
// essa segunda checagem é autorização, e cada consulta precisa da sua).

const { pool, comConexao, comTransacao } = require('../config/db');
const { NaoEncontradoError, DadosInvalidosError } = require('../erros');

// Lista as rotinas do usuário, com contadores (o "4 Exercícios / 12 Séries
// Totais" que já existe nos cards de usuario.html).
// GROUP BY r.id basta no Postgres porque id é a chave primária de rotinas.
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

// Detalhe de uma rotina com seus exercícios em ordem; null se não for do usuário.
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

// Cria rotina + lista de exercícios numa transação: se a inserção de um
// exercício falhar no meio, a rotina inteira não fica meio-criada no banco
// (rollback), em vez de deixar um registro inconsistente.
// Lança DadosInvalidosError se algum exercício da lista não puder ser usado.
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

// Atualiza nome/descrição e SUBSTITUI a lista de exercícios inteira (apaga os
// antigos, insere os novos). É mais simples e menos sujeito a bug do que
// tentar calcular um "diff" entre lista antiga e nova (quem mudou de posição,
// quem foi removido, quem é novo) — pra uma rotina com no máximo umas duas
// dezenas de exercícios, o custo de recriar tudo a cada edição é irrelevante.
// Lança NaoEncontradoError (rotina não é do usuário) ou DadosInvalidosError.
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

// true se apagou; false se a rotina não existe ou não é do usuário.
async function excluir(id, usuarioId) {
    const resultado = await pool.query(
        'DELETE FROM rotinas WHERE id = $1 AND usuario_id = $2',
        [id, usuarioId]
    );
    return resultado.rowCount > 0;
}

// Garante que todo exercicio_id da lista é do catálogo global ou do PRÓPRIO
// usuário. A FK do banco só confirma que o exercício existe — sem esta checagem,
// quem chamasse a API direto poderia colocar na sua rotina o exercício
// personalizado de outro usuário (mesma lógica de "autenticação não é
// autorização" explicada no topo deste arquivo).
// Não filtra por `ativo`: um exercício desativado pode continuar numa rotina
// antiga, e editar essa rotina não pode passar a falhar por causa disso.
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
