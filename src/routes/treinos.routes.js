// src/routes/treinos.routes.js
const express = require('express');
const controller = require('../controllers/treinos.controller');
const { exigirLogin } = require('../middleware/auth');

const router = express.Router();
router.use(exigirLogin);

router.post('/', controller.iniciar);
router.get('/:id', controller.obter);
router.put('/:id', controller.finalizar);
router.get('/', controller.listar);
router.delete('/:id', controller.descartar);

module.exports = router;
