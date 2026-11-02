// src/config/db.js
// Ponto único de acesso ao MySQL (infraestrutura). Só os MODELS importam este
// arquivo — controllers e rotas nunca falam com o banco direto. Se cada model
// criasse sua própria conexão, seria duplicar a mesma configuração em vários
// lugares (viola DRY) e não haveria controle de quantas conexões simultâneas
// o app abre.
//
// As variáveis de ambiente (.env) são carregadas uma única vez, em server.js,
// antes de qualquer módulo deste arquivo ser importado.

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'if_fitness',
    // Sem isso, o driver conecta com charset padrão diferente do utf8mb4 que
    // as tabelas usam, e todo acento vira mojibake (ex: "máquina" virando
    // "mÃ¡quina" na resposta JSON) — não é cosmético, é leitura errada do byte.
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
    // Manda pacotes keep-alive na conexão TCP; sem isso, uma conexão ociosa pode ser
    // derrubada por baixo (suspensão do PC, reinício do MySQL, rede) e o pool só
    // descobre isso quando entrega a conexão morta pra uma rota (ECONNRESET).
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    maxIdle: 5,
    idleTimeout: 30000
});

// Pega uma conexão do pool, entrega pra `trabalho(conexao)` e GARANTE a
// devolução ao pool, aconteça o que acontecer. Antes, cada rota que usava
// transação repetia o par getConnection/try/finally/release (DRY).
async function comConexao(trabalho) {
    const conexao = await pool.getConnection();
    try {
        return await trabalho(conexao);
    } finally {
        conexao.release();
    }
}

// Abre a transação, executa `trabalho()` e faz commit; se qualquer coisa
// lançar erro, faz rollback e repassa o erro. Fica separado de comConexao de
// propósito: as validações (SELECTs) que antecedem a transação continuam
// rodando FORA dela, exatamente como era antes da reestruturação.
async function comTransacao(conexao, trabalho) {
    await conexao.beginTransaction();
    try {
        const resultado = await trabalho();
        await conexao.commit();
        return resultado;
    } catch (erro) {
        await conexao.rollback().catch(() => {});
        throw erro;
    }
}

module.exports = { pool, comConexao, comTransacao };
