// src/routes/estatisticas.routes.js
const express = require('express');
const controller = require('../controllers/estatisticas.controller');
const { exigirLogin } = require('../middleware/auth');

const router = express.Router();
router.use(exigirLogin);

router.get('/semanal', controller.semanal);
router.get('/calendario', controller.calendario);
router.get('/volume-muscular', controller.volumeMuscular);

module.exports = router;
