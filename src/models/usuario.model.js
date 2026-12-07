// src/models/usuario.model.js
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const SALT_ROUNDS = 10;

async function cadastrar({ nome, email, senha }) {
    const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
    const resultado = await pool.query(
        'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id',
        [nome, email, senhaHash]
    );
    return resultado.rows[0].id;
}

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

async function atualizarPerfil(id, { nome, email }) {
    await pool.query(
        'UPDATE usuarios SET nome = $1, email = $2 WHERE id = $3',
        [nome, email, id]
    );
}

module.exports = { cadastrar, autenticar, buscarPerfil, atualizarPerfil };
