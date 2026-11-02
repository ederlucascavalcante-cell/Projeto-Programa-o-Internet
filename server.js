// server.js
// Ponto de entrada: carrega o .env e sobe o servidor HTTP. Toda a montagem do
// Express (middlewares, rotas, arquivos estáticos) vive em src/app.js — "como o
// app é montado" e "em qual porta ele escuta" são responsabilidades diferentes.

require('dotenv').config(); // precisa vir ANTES do require do app (ele lê process.env)

const app = require('./src/app');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`IF Fitness rodando em http://localhost:${PORT}`);
});
