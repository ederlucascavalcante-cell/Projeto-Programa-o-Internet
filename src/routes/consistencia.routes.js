// src/routes/consistencia.routes.js
const express = require('express');
const controller = require('../controllers/consistencia.controller');
const { exigirLogin } = require('../middleware/auth');

const router = express.Router();
router.use(exigirLogin);

router.get('/', controller.obter);
router.put('/meta', controller.salvarMeta);

module.exports = router;