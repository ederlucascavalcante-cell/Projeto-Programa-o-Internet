// src/routes/index.js
// Único lugar que diz qual prefixo da API pertence a qual grupo de rotas.
// Adicionar um recurso novo = uma linha aqui + os arquivos dele.

const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/rotinas', require('./rotinas.routes'));
router.use('/exercicios', require('./exercicios.routes'));
router.use('/treinos', require('./treinos.routes'));
router.use('/perfil', require('./perfil.routes'));
router.use('/estatisticas', require('./estatisticas.routes'));
router.use('/consistencia', require('./consistencia.routes'));

module.exports = router;
