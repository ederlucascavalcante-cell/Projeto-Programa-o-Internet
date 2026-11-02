// src/config/session.js
// Configuração da sessão (infraestrutura), separada do app.js: "como a sessão
// é guardada e protegida" muda por motivos diferentes de "quais rotas existem".
// Importante: SESSION_SECRET é lido AQUI, no momento do require — por isso
// server.js carrega o .env antes de importar o app.

const session = require('express-session');

module.exports = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    proxy: true, // IMPORTANTE: Informa ao Express que está atrás de um proxy reverso (como o Render)
    cookie: {
        maxAge: 1000 * 60 * 60 * 8, // 8 horas
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // Ativa 'secure' automaticamente no Render (HTTPS)
        sameSite: 'lax' // Permite que o cookie seja enviado corretamente nas navegações padrão
    }
});
