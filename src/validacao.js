function emailValido(email) {
    return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function senhaValida(senha) {
    return typeof senha === 'string'
        && senha.trim().length >= 8
        && /(?=.*[a-zA-Z])(?=.*[0-9])/.test(senha.trim());
}

function mesValido(mes) {
    return typeof mes === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

function diasDaSemanaValidos(dias) {
    return Array.isArray(dias)
        && dias.length >= 1 && dias.length <= 7
        && dias.every(d => Number.isInteger(d) && d >= 0 && d <= 6)
        && new Set(dias).size === dias.length;
}

module.exports = { emailValido, senhaValida, mesValido, diasDaSemanaValidos };
