// src/views/helpers.js
// Funções de APRESENTAÇÃO usadas pelas views EJS (formatar data, formatar número).
// Ficam aqui — e não no controller nem no model — porque "como mostrar um dado"
// é responsabilidade da camada de visão. Em src/app.js elas são registradas em
// app.locals, o que as deixa disponíveis em todo .ejs sem precisar passá-las
// em cada res.render().

// "YYYY-MM-DD HH:MM:SS" (o pool devolve assim, já na hora local) -> "DD/MM/YYYY às HH:MM".
// Só reformata o texto, sem conversão de fuso.
function formatarDataHora(dataHoraSql) {
    if (!dataHoraSql) return '';
    const [data, hora] = dataHoraSql.split(' ');
    const [ano, mes, dia] = data.split('-');
    return dia + '/' + mes + '/' + ano + ' às ' + hora.slice(0, 5);
}

// 12500 -> "12.500" (padrão brasileiro). Valor vazio/nulo vira "0".
function formatarNumero(valor) {
    return Number(valor || 0).toLocaleString('pt-BR');
}

// "eder" -> "E". Nome vazio vira "?" (avatar do perfil).
function inicialDoNome(nome) {
    return (nome || '').trim().charAt(0).toUpperCase() || '?';
}

module.exports = { formatarDataHora, formatarNumero, inicialDoNome };
