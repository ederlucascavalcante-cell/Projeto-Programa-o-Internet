// src/models/usuario.model.js
// Dados da conta: cadastro, autenticação, perfil. Concentra as regras que são
// do DOMÍNIO (como a senha é guardada, o que significa "credenciais válidas"),
// deixando o controller só com a parte HTTP.

const bcrypt = require('bcrypt');
const { pool } = require('../config/db');

const SALT_ROUNDS = 10;

// Lança o erro do Postgres com code '23505' (unique_violation) se o e-mail já
// existir; o controller decide o que responder. (No MySQL era 'ER_DUP_ENTRY'.)
async function cadastrar({ nome, email, senha }) {
    const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
    const resultado = await pool.query(
        'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id',
        [nome, email, senhaHash]
    );
    return resultado.rows[0].id;
}

// Devolve { id, nome } se as credenciais conferem, ou null.
// null tanto pra e-mail inexistente quanto pra senha errada, de propósito — o
// controller dá a MESMA mensagem nos dois casos, pra não facilitar enumeração
// de e-mails cadastrados.
async function autenticar(email, senha) {
    const { rows } = await pool.query(
        'SELECT id, nome, senha_hash FROM usuarios WHERE email = $1',
        [email]
    );
    if (rows.length === 0) return null;

    const usuario = rows[0];
    const senhaConfere = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaConfere) return null;

    return { id: usuario.id, nome: usuario.nome };
}

// nome, e-mail e total de treinos finalizados (a métrica do hero do perfil).
async function buscarPerfil(id) {
    const { rows } = await pool.query(
        `SELECT u.nome, u.email,
                (SELECT COUNT(*) FROM treinos_realizados t
                 WHERE t.usuario_id = u.id AND t.finalizado_em IS NOT NULL) AS total_treinos
         FROM usuarios u
         WHERE u.id = $1`,
        [id]
    );
    return rows.length === 0 ? null : rows[0];
}

// Lança erro com code '23505' se o novo e-mail já pertence a outra conta.
async function atualizarPerfil(id, { nome, email }) {
    await pool.query(
        'UPDATE usuarios SET nome = $1, email = $2 WHERE id = $3',
        [nome, email, id]
    );
}

module.exports = { cadastrar, autenticar, buscarPerfil, atualizarPerfil };
