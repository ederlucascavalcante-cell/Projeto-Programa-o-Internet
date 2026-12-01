// src/models/peso-corporal.model.js
// Registros de peso corporal do usuário (tabela registros_peso_corporal).
// Model próprio porque é outra entidade, com outro ciclo de vida, que a conta.

const { pool } = require('../config/db');

// Histórico completo, do mais antigo pro mais novo (a ordem que o gráfico de
// linha precisa). O "peso atual" é só o último elemento: derivar no front
// evita guardar o mesmo dado duas vezes.
async function listarHistorico(usuarioId) {
    const { rows } = await pool.query(
        `SELECT peso_kg, registrado_em
         FROM registros_peso_corporal
         WHERE usuario_id = $1
         ORDER BY registrado_em ASC`,
        [usuarioId]
    );
    // NUMERIC chega como string no pg; converte aqui pra o front não precisar.
    return rows.map(l => ({ peso_kg: Number(l.peso_kg), registrado_em: l.registrado_em }));
}

// Registra o peso de HOJE; se já existe registro de hoje, sobrescreve. Casa
// com o UNIQUE (usuario_id, registrado_em) do schema: "registrar" e
// "atualizar" são a mesma operação do ponto de vista do usuário. A data vem
// do banco (CURRENT_DATE) e não do cliente: o relógio do navegador não é fonte
// confiável pra um dado que vai pro histórico.
// ON CONFLICT é o equivalente do ON DUPLICATE KEY UPDATE do MySQL.
async function registrarHoje(usuarioId, pesoKg) {
    await pool.query(
        `INSERT INTO registros_peso_corporal (usuario_id, peso_kg, registrado_em)
         VALUES ($1, $2, CURRENT_DATE)
         ON CONFLICT (usuario_id, registrado_em)
         DO UPDATE SET peso_kg = EXCLUDED.peso_kg`,
        [usuarioId, pesoKg]
    );
}

module.exports = { listarHistorico, registrarHoje };
