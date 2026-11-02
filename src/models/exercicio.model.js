// src/models/exercicio.model.js
// Catálogo de exercícios (globais + personalizados do usuário) e grupos musculares.

const { pool, comConexao, comTransacao } = require('../config/db');
const { DadosInvalidosError } = require('../erros');

// Catálogo global + personalizados do usuário, cada um já com o array de
// grupos secundários embutido (evita o front-end ter que fazer N+1 chamadas
// pra montar as badges de cada exercício).
async function listarDisponiveis(usuarioId) {
    const [exercicios] = await pool.query(
        `SELECT e.id, e.nome, e.usuario_id,
                gp.chave AS grupo_primario_chave, gp.rotulo AS grupo_primario_rotulo
         FROM exercicios e
         JOIN grupos_musculares gp ON gp.id = e.grupo_primario_id
         WHERE e.ativo = 1 AND (e.usuario_id IS NULL OR e.usuario_id = ?)
         ORDER BY e.nome`,
        [usuarioId]
    );

    const [secundarios] = await pool.query(
        `SELECT egs.exercicio_id, gm.chave, gm.rotulo
         FROM exercicio_grupos_secundarios egs
         JOIN grupos_musculares gm ON gm.id = egs.grupo_id
         WHERE egs.exercicio_id IN (?)
         ORDER BY egs.exercicio_id, egs.ordem`,
        [exercicios.length > 0 ? exercicios.map(e => e.id) : [0]]
    );

    const secundariosPorExercicio = {};
    secundarios.forEach(s => {
        if (!secundariosPorExercicio[s.exercicio_id]) secundariosPorExercicio[s.exercicio_id] = [];
        secundariosPorExercicio[s.exercicio_id].push({ chave: s.chave, rotulo: s.rotulo });
    });

    return exercicios.map(e => ({
        id: e.id,
        nome: e.nome,
        personalizado: e.usuario_id !== null,
        primario: { chave: e.grupo_primario_chave, rotulo: e.grupo_primario_rotulo },
        secundarios: secundariosPorExercicio[e.id] || []
    }));
}

// Os 14 grupos, pra montar os <select> de agrupamento sem precisar manter
// uma cópia hardcoded no front.
async function listarGruposMusculares() {
    const [grupos] = await pool.query('SELECT id, chave, rotulo FROM grupos_musculares ORDER BY id');
    return grupos;
}

// Cadastra exercício PERSONALIZADO (sempre com usuario_id do usuário logado;
// não existe caminho pra criar exercício global pela API — isso é dado de
// catálogo, curado, não input de usuário final).
// Lança DadosInvalidosError se a chave do grupo primário não existir.
async function criarPersonalizado(usuarioId, { nome, grupoPrimarioChave, secundarios, descricao }) {
    return comConexao(async conexao => {
        const [grupoPrimario] = await conexao.query(
            'SELECT id FROM grupos_musculares WHERE chave = ?', [grupoPrimarioChave]
        );
        if (grupoPrimario.length === 0) throw new DadosInvalidosError();

        return comTransacao(conexao, async () => {
            const [resultado] = await conexao.query(
                'INSERT INTO exercicios (usuario_id, nome, grupo_primario_id, descricao) VALUES (?, ?, ?, ?)',
                [usuarioId, nome.trim(), grupoPrimario[0].id, descricao || null]
            );
            const exercicioId = resultado.insertId;

            const chavesSecundarias = Array.isArray(secundarios)
                ? secundarios.filter(chave => chave !== grupoPrimarioChave)
                : [];

            for (let i = 0; i < chavesSecundarias.length; i++) {
                const [grupoSecundario] = await conexao.query(
                    'SELECT id FROM grupos_musculares WHERE chave = ?', [chavesSecundarias[i]]
                );
                if (grupoSecundario.length === 0) continue; // ignora chave desconhecida em vez de abortar tudo
                await conexao.query(
                    'INSERT INTO exercicio_grupos_secundarios (exercicio_id, grupo_id, ordem) VALUES (?, ?, ?)',
                    [exercicioId, grupoSecundario[0].id, i + 1]
                );
            }

            return exercicioId;
        });
    });
}

module.exports = { listarDisponiveis, listarGruposMusculares, criarPersonalizado };
