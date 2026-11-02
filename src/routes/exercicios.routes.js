// src/routes/exercicios.routes.js
const express = require('express');
const controller = require('../controllers/exercicios.controller');
const { exigirLogin } = require('../middleware/auth');

const router = express.Router();

router.get('/', exigirLogin, controller.listar);
router.get('/grupos-musculares', exigirLogin, controller.listarGruposMusculares);
router.post('/', exigirLogin, controller.criar);

module.exports = router;
