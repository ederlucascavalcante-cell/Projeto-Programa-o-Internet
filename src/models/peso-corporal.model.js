// src/models/peso-corporal.model.js
const { pool } = require('../config/db');

async function listarHistorico(usuarioId) {
    const { rows } = await pool.query(
        `SELECT peso_kg, registrado_em
         FROM registros_peso_corporal
         WHERE usuario_id = $1
         ORDER BY registrado_em ASC`,
        [usuarioId]
    );
    return rows.map(l => ({ peso_kg: Number(l.peso_kg), registrado_em: l.registrado_em }));
}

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
