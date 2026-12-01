const { Pool, types } = require('pg');

types.setTypeParser(20, valor => parseInt(valor, 10));

types.setTypeParser(1082, valor => valor);                          // DATE
types.setTypeParser(1114, valor => valor.replace(/\.\d+$/, ''));    // TIMESTAMP

const hostLocal = ['localhost', '127.0.0.1'].includes(process.env.DB_HOST || 'localhost');
const usarSsl = process.env.DB_SSL !== undefined
    ? process.env.DB_SSL === 'true'
    : !hostLocal;

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'if_fitness',
    ssl: usarSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    connectionTimeoutMillis: 10000
});

pool.on('error', erro => {
    console.error('Erro inesperado numa conexão ociosa do banco:', erro);
});

async function comConexao(fn) {
    const conexao = await pool.connect();
    try {
        return await fn(conexao);
    } finally {
        conexao.release();
    }
}

async function comTransacao(conexao, fn) {
    await conexao.query('BEGIN');
    try {
        const resultado = await fn();
        await conexao.query('COMMIT');
        return resultado;
    } catch (erro) {
        await conexao.query('ROLLBACK');
        throw erro;
    }
}

module.exports = { pool, comConexao, comTransacao };