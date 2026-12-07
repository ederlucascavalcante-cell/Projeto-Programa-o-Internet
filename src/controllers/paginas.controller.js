// src/controllers/paginas.controller.js
// Controllers das PÁGINAS (respondem HTML via res.render). Os controllers de
// API, que respondem JSON, continuam nos outros arquivos desta pasta — misturar
// os dois no mesmo arquivo juntaria dois motivos de mudança (formato da
// resposta e regra da API).
// Aqui só se orquestra: pega dados no model e entrega à view. Nenhum SQL e
// nenhum HTML montado à mão.

const RotinaModel = require('../models/rotina.model');
const TreinoModel = require('../models/treino.model');
const UsuarioModel = require('../models/usuario.model');

// Páginas sem dado do servidor (a tela é montada pelo JS do navegador via API):
// só entregam a view. Uma fábrica em vez de uma função idêntica por página (DRY).
function renderizar(view) {
    return function (req, res) {
        res.render(view);
    };
}

// Se a consulta falhar, a página ainda abre: a view recebe null (ou um valor
// padrão) no lugar dos dados e mostra a mensagem de erro na própria seção.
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

// GET /perfil — hero (nome, e-mail, total de treinos) renderizado no servidor.
// Se a consulta falhar, mostra ao menos o nome que já está na sessão.
async function perfil(req, res) {
    const dados = await listarOuNull(() => UsuarioModel.buscarPerfil(req.session.usuarioId));
    res.render('perfil', {
        perfil: dados || { nome: req.session.usuarioNome, email: '', total_treinos: 0 }
    });
}

module.exports = {
    inicio: renderizar('inicio'),
    login: renderizar('login'),
    cadastro: renderizar('cadastro'),
    rotinaEditor: renderizar('rotina-editor'),
    treinoAtivo: renderizar('treino-ativo'),
    usuario,
    meuTreino,
    perfil
};
