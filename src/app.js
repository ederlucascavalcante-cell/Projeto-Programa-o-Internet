// src/app.js
const path = require('path');
const express = require('express');
const sessao = require('./config/session');
const rotasDaApi = require('./routes');
const rotasDePaginas = require('./routes/paginas.routes');
const helpersDasViews = require('./views/helpers');

const PASTA_PUBLICA = path.join(__dirname, '..', 'public');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
Object.assign(app.locals, helpersDasViews);

app.set('etag', false);

app.use(express.json());
app.use(sessao);

app.use('/api', rotasDaApi);

app.get('/', (req, res) => {
    res.sendFile(path.join(PASTA_PUBLICA, 'inicio.html'));
});


app.use(rotasDePaginas);

app.use(express.static(PASTA_PUBLICA));

app.use((req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
});

module.exports = app;
