// src/erros.js
// Erros de NEGÓCIO lançados pelos models. Eles dizem O QUE deu errado
// ("não achei", "dado inválido"), nunca COMO responder ao cliente — traduzir
// isso em status HTTP (404, 400) e mensagem é trabalho do controller.
// Assim o model continua sem saber que existe HTTP (separação de interesses).

class NaoEncontradoError extends Error {}
class DadosInvalidosError extends Error {}

module.exports = { NaoEncontradoError, DadosInvalidosError };
