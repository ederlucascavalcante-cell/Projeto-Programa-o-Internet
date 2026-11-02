// consistencia.js
// Índices dos dias seguem Date.getDay() e DAYOFWEEK()-1 do MySQL: 0 = domingo.
const DIAS_SEMANA = [
    { sigla: 'D', nome: 'Domingo' }, { sigla: 'S', nome: 'Segunda' },
    { sigla: 'T', nome: 'Terça' },   { sigla: 'Q', nome: 'Quarta' },
    { sigla: 'Q', nome: 'Quinta' },  { sigla: 'S', nome: 'Sexta' },
    { sigla: 'S', nome: 'Sábado' }
];

// ---------- Acesso à API (só fala com o servidor) ----------
const consistenciaApi = {
    async buscar() {
        const resposta = await fetch('/api/consistencia');
        if (!resposta.ok) throw new Error('Não foi possível carregar a consistência.');
        return resposta.json(); // { dias_meta: [..], dias_treinados: [..] }
    },
    async salvarMeta(dias) {
        const resposta = await fetch('/api/consistencia/meta', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dias: dias })
        });
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível salvar a meta.');
        return dados; // { dias_meta: [..] }
    }
};

// ---------- Widget ----------
function iniciarConsistencia() {
    const grade = document.getElementById('grade-semana');
    const rotuloFrequencia = document.getElementById('valor-frequencia');
    const erroEl = document.getElementById('erro-consistencia');
    const btnEditar = document.getElementById('btn-editar-meta');
    const btnSalvar = document.getElementById('btn-salvar-meta');
    const btnCancelar = document.getElementById('btn-cancelar-meta');
    const hoje = new Date().getDay();

    let estado = { diasMeta: [], diasTreinados: [] };
    let selecao = null; // null = visualizando; Set = editando

    function marcador(indice, editando) {
        if (editando) return selecao.has(indice) ? '●' : '-';
        if (estado.diasTreinados.includes(indice)) return '✓';
        if (indice === hoje) return '•';
        return estado.diasMeta.includes(indice) ? '○' : '-';
    }

    function classesDoDia(indice, editando) {
        const classes = ['dia-item'];
        if (editando) {
            if (selecao.has(indice)) classes.push('planejado');
            return classes;
        }
        if (estado.diasMeta.includes(indice)) classes.push('planejado');
        if (estado.diasTreinados.includes(indice)) classes.push('concluido');
        if (indice === hoje) classes.push('hoje');
        return classes;
    }

    function renderizar() {
        const editando = selecao !== null;
        grade.classList.toggle('editando', editando);
        grade.innerHTML = '';

        DIAS_SEMANA.forEach(function (dia, indice) {
            const item = document.createElement('div');
            item.className = classesDoDia(indice, editando).join(' ');
            item.dataset.dia = indice;
            item.title = dia.nome;
            item.innerHTML = '<span></span><small></small>';
            item.querySelector('span').textContent = dia.sigla;
            item.querySelector('small').textContent = marcador(indice, editando);
            grade.appendChild(item);
        });

        const meta = estado.diasMeta.length;
        rotuloFrequencia.textContent = meta === 0
            ? 'Defina sua meta'
            : estado.diasTreinados.length + '/' + meta + ' Dias';

        btnEditar.hidden = editando;
        btnSalvar.hidden = !editando;
        btnCancelar.hidden = !editando;
    }

    grade.addEventListener('click', function (e) {
        const item = e.target.closest('.dia-item');
        if (!item || selecao === null) return;
        const indice = Number(item.dataset.dia);
        if (selecao.has(indice)) selecao.delete(indice); else selecao.add(indice);
        renderizar();
    });

    btnEditar.addEventListener('click', function () {
        erroEl.textContent = '';
        selecao = new Set(estado.diasMeta);
        renderizar();
    });

    btnCancelar.addEventListener('click', function () {
        erroEl.textContent = '';
        selecao = null;
        renderizar();
    });

    btnSalvar.addEventListener('click', async function () {
        if (selecao.size === 0) {
            erroEl.textContent = 'Escolha pelo menos um dia.';
            return;
        }
        try {
            const dados = await consistenciaApi.salvarMeta(Array.from(selecao).sort());
            estado.diasMeta = dados.dias_meta;
            selecao = null;
            erroEl.textContent = '';
            renderizar();
        } catch (erro) {
            erroEl.textContent = erro.message;
        }
    });

    async function carregar() {
        try {
            const dados = await consistenciaApi.buscar();
            estado = { diasMeta: dados.dias_meta, diasTreinados: dados.dias_treinados };
            renderizar();
        } catch (erro) {
            console.error(erro);
            erroEl.textContent = erro.message;
            btnEditar.hidden = true; // não deixa editar em cima de dado que não carregou
            rotuloFrequencia.textContent = '—';
        }
    }

    renderizar();
    carregar();
}