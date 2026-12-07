// src/views/musculos.js
// Lista única de agrupamentos musculares usada nos <select> das views
// (filtro da biblioteca e modal de exercício personalizado). Antes ela estava
// copiada 3 vezes em cada HTML; agora há uma só definição (DRY).
// "valor" é o que o JS do navegador lê em data-value; "rotulo" é o texto exibido.

module.exports = [
    { valor: 'peito', rotulo: 'Peito' },
    { valor: 'costas', rotulo: 'Costas' },
    { valor: 'trapezio', rotulo: 'Trapézio' },
    { valor: 'dorsais', rotulo: 'Dorsais' },
    { valor: 'lombar', rotulo: 'Lombar' },
    { valor: 'biceps', rotulo: 'Bíceps' },
    { valor: 'triceps', rotulo: 'Tríceps' },
    { valor: 'ombro', rotulo: 'Ombro' },
    { valor: 'antebraco', rotulo: 'Antebraço' },
    { valor: 'quadriceps', rotulo: 'Quadríceps' },
    { valor: 'isquiotibiais', rotulo: 'Isquiotibiais' },
    { valor: 'panturrilha', rotulo: 'Panturrilha' },
    { valor: 'gluteos', rotulo: 'Glúteos' },
    { valor: 'adutores', rotulo: 'Adutores' }
];
