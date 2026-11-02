// src/routes/perfil.routes.js
const express = require('express');
const controller = require('../controllers/perfil.controller');
const { exigirLogin } = require('../middleware/auth');

const router = express.Router();
router.use(exigirLogin);

router.get('/', controller.obter);
router.put('/', controller.atualizar);
router.get('/peso', controller.listarPeso);
router.post('/peso', controller.registrarPeso);

module.exports = router;
