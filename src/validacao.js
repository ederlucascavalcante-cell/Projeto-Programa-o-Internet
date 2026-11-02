// src/validacao.js
// Regras de validação de ENTRADA compartilhadas entre controllers. Antes,
// emailValido vivia dentro de auth.routes.js; como perfil (editar e-mail)
// precisa da MESMA regra, centralizar evita cópias que podem divergir (DRY).

function emailValido(email) {
    return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Mesma regra que já existia em Forms-Validar.js no front-end (senha com 8+
// caracteres, letras e números). Repetida aqui de propósito: validação só no
// cliente é sugestão, não garantia — qualquer um pode chamar a API direto
// pulando o HTML inteiro. O front-end continua validando pra dar feedback
// rápido, mas quem decide o que entra no banco é o servidor.
function senhaValida(senha) {
    return typeof senha === 'string'
        && senha.trim().length >= 8
        && /(?=.*[a-zA-Z])(?=.*[0-9])/.test(senha.trim());
}

// Mês no formato AAAA-MM (ex.: 2026-10), usado pelo calendário de treinos.
function mesValido(mes) {
    return typeof mes === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

module.exports = { emailValido, senhaValida, mesValido };
