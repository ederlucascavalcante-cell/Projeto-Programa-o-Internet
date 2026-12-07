// sessao.js
// Logout compartilhado pelas páginas logadas. A CHECAGEM de sessão não fica
// mais no navegador: o servidor barra quem não está logado antes de entregar a
// página (middleware exigirLoginPagina). Script clássico (sem módulos), como o
// resto do projeto: carregar ANTES do JS da página.

function ligarLogout() {
    document.getElementById('link-sair').addEventListener('click', async function (e) {
        e.preventDefault();
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    });
}
