// usuario.js
// A página /usuario agora é renderizada no servidor (src/views/usuario.ejs):
// o nome e a lista de rotinas já chegam no HTML, e a checagem de login é feita
// pelo middleware exigirLoginPagina. Este arquivo cuida só do COMPORTAMENTO
// (cliques e chamadas à API). Depende de sessao.js (ligarLogout) e de
// consistencia.js (iniciarConsistencia), carregados antes na view.

document.addEventListener('DOMContentLoaded', function () {

    ligarLogout();

    // ---------- Treino livre (sem rotina) ----------
    document.getElementById('btn-treino-livre').addEventListener('click', async function () {
        await iniciarTreino(null, 'Treino Livre');
    });

    document.getElementById('btn-ver-historico').addEventListener('click', function () {
        window.location.href = '/meu-treino';
    });

    document.getElementById('btn-registrar-peso').addEventListener('click', function () {
        window.location.href = 'perfil.html#registrar-peso';
    });

    document.getElementById('btn-nova-rotina').addEventListener('click', function () {
        window.location.href = 'rotina-editor.html';
    });

    async function iniciarTreino(rotinaId, nomeTreino) {
        try {
            const resposta = await fetch('/api/treinos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rotina_id: rotinaId, nome_treino: nomeTreino })
            });
            const dados = await resposta.json();
            if (!resposta.ok) {
                alert(dados.erro || 'Não foi possível iniciar o treino.');
                return;
            }
            window.location.href = 'treino-ativo.html?treino=' + dados.id;
        } catch (erro) {
            console.error(erro);
            alert('Não foi possível conectar ao servidor.');
        }
    }

    async function excluirRotina(rotinaId, nomeRotina) {
        const confirmar = confirm('Excluir a rotina "' + nomeRotina + '"? Isso não apaga o histórico de treinos já feitos com ela.');
        if (!confirmar) return;

        const resposta = await fetch('/api/rotinas/' + rotinaId, { method: 'DELETE' });
        if (resposta.ok) {
            // A lista vem pronta do servidor; recarregar a página é o jeito
            // mais simples de redesenhá-la sem duplicar o HTML do card aqui.
            window.location.reload();
        } else {
            alert('Não foi possível excluir a rotina.');
        }
    }

    // ---------- Cards de rotina ----------
    // Um único listener na lista (delegação de eventos): os cards já existem
    // no HTML, então não há onde ligar um listener por botão na criação.
    document.getElementById('lista-rotinas').addEventListener('click', function (e) {
        const card = e.target.closest('.card-rotina');
        if (!card) return;

        const rotinaId = Number(card.dataset.rotinaId);
        const nomeRotina = card.dataset.rotinaNome;

        if (e.target.closest('.btn-iniciar-rotina')) {
            iniciarTreino(rotinaId, nomeRotina);
        } else if (e.target.closest('.botao-editar')) {
            window.location.href = 'rotina-editor.html?rotina=' + rotinaId;
        } else if (e.target.closest('.botao-excluir')) {
            excluirRotina(rotinaId, nomeRotina);
        }
    });

    iniciarConsistencia();
});
