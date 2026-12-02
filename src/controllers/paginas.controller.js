// src/controllers/paginas.controller.js
// Controllers das PÁGINAS (respondem HTML via res.render). Os controllers de
// API, que respondem JSON, continuam nos outros arquivos desta pasta — misturar
// os dois no mesmo arquivo juntaria dois motivos de mudança (formato da
// resposta e regra da API).
// Aqui só se orquestra: pega dados no model e entrega à view. Nenhum SQL e
// nenhum HTML montado à mão.

const RotinaModel = require('../models/rotina.model');
const TreinoModel = require('../models/treino.model');

// Se a consulta falhar, a página ainda abre: a view recebe null no lugar da
// lista e mostra a mensagem de erro dentro da própria seção.
async function listarOuNull(consulta) {
    try {
        return await consulta();
    } catch (erro) {
        console.error(erro);
        return null;
    }
}

// GET /usuario
async function usuario(req, res) {
    const rotinas = await listarOuNull(() => RotinaModel.listarPorUsuario(req.session.usuarioId));
    res.render('usuario', { nome: req.session.usuarioNome, rotinas });
}

// GET /meu-treino
async function meuTreino(req, res) {
    const treinos = await listarOuNull(() => TreinoModel.listarHistorico(req.session.usuarioId));
    res.render('meu-treino', { treinos });
}

module.exports = { usuario, meuTreino };
