// meu-treino.js
// A página /meu-treino é renderizada no servidor (src/views/meu-treino.ejs):
// a lista do histórico já chega no HTML e o login é checado pelo middleware
// exigirLoginPagina. Este arquivo só cuida de abrir/fechar cada treino e de
// carregar o detalhe sob demanda. Depende de sessao.js (ligarLogout),
// carregado antes na view.

document.addEventListener('DOMContentLoaded', function () {

    ligarLogout();

    const listaEl = document.getElementById('lista-historico');

    // Um único listener na lista (delegação): os itens já existem no HTML.
    listaEl.addEventListener('click', async function (e) {
        const botaoCabecalho = e.target.closest('.historico-item-cabecalho');
        if (!botaoCabecalho) return;

        const item = botaoCabecalho.closest('.historico-item');
        const detalheEl = item.querySelector('.historico-item-detalhe');

        detalheEl.hidden = !detalheEl.hidden;
        if (detalheEl.hidden || item.dataset.carregado) return;
        item.dataset.carregado = 'true';

        try {
            const respostaDetalhe = await fetch('/api/treinos/' + item.dataset.treinoId);
            const detalhe = await respostaDetalhe.json();
            detalheEl.innerHTML = detalhe.exercicios.map(function (ex) {
                const linhasSeries = ex.series.map(function (s, i) {
                    const status = s.concluida ? '✓' : '—';
                    const peso = s.peso_kg !== null ? s.peso_kg + ' kg' : '—';
                    const reps = s.repeticoes !== null ? s.repeticoes + ' reps' : '—';
                    return '<tr><td>' + (i + 1) + '</td><td>' + peso + '</td><td>' + reps + '</td><td>' + status + '</td></tr>';
                }).join('');

                return '<div class="historico-exercicio">' +
                    '<h4></h4>' +
                    '<table class="tabela-series-historico">' +
                        '<thead><tr><th>Série</th><th>Kg</th><th>Reps</th><th>✓</th></tr></thead>' +
                        '<tbody>' + linhasSeries + '</tbody>' +
                    '</table>' +
                '</div>';
            }).join('');

            // nome do exercício via textContent pra cada <h4> (evita innerHTML com dado do usuário)
            detalheEl.querySelectorAll('.historico-exercicio h4').forEach(function (h4, i) {
                h4.textContent = detalhe.exercicios[i].nome;
            });
        } catch (erro) {
            console.error(erro);
            detalheEl.innerHTML = '<p class="rotinas-vazio">Não foi possível carregar os detalhes.</p>';
        }
    });
});
