// src/routes/auth.routes.js
// Só mapeia URL -> controller (nenhuma regra aqui).
const express = require('express');
const controller = require('../controllers/auth.controller');

const router = express.Router();

router.post('/cadastro', controller.cadastro);
router.post('/login', controller.login);
router.post('/logout', controller.logout);
router.get('/me', controller.me);

module.exports = router;
