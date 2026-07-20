const status = document.getElementById("status");
const tabelaCorpo = document.getElementById("tabela-corpo");
const buscaMatricula = document.getElementById("busca-matricula");
const btnBuscar = document.getElementById("btn-buscar");
const btnLimparBusca = document.getElementById("btn-limpar-busca");

function mostrarErro(mensagem) {
    status.textContent = mensagem;
    status.classList.add("erro");
}

function limparStatus() {
    status.textContent = "";
    status.classList.remove("erro");
}

// 1. Carregar todos os alunos na inicialização
async function carregarAlunos() {
    try {
        const resposta = await fetch("/registros");
        const alunos = await resposta.json();
        renderizarTabela(alunos);
    } catch (erro) {
        mostrarErro("Erro ao carregar lista de alunos.");
    }
}

// 2. Renderizar os dados na tabela HTML
function renderizarTabela(alunos) {
    tabelaCorpo.innerHTML = "";
    alunos.forEach(aluno => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><b>${aluno.matricula}</b></td>
            <td>${aluno.nome}</td>
            <td>${aluno.curso}</td>
            <td>${aluno.data_nascimento}</td>
            <td>${aluno.ano_ingresso}</td>
            <td>${parseFloat(aluno.coeficiente).toFixed(2)}</td>
            <td>
                <button class="btn-deletar" onclick="deletarAluno(${aluno.matricula})">Excluir</button>
            </td>
        `;
        tabelaCorpo.appendChild(tr);
    });
}

// 3. Deletar Aluno do banco local
async function deletarAluno(matricula) {
    if (!confirm(`Tem certeza que deseja excluir a matrícula ${matricula}?`)) return;
    limparStatus();

    try {
        const resposta = await fetch(`/registros/${matricula}`, { method: "DELETE" });
        if (resposta.ok) {
            carregarAlunos();
        } else {
            mostrarErro("Não foi possível deletar o aluno.");
        }
    } catch (erro) {
        mostrarErro("Erro ao tentar deletar.");
    }
}

// Vincula a função de exclusão ao escopo global (window) 
// para que o atributo 'onclick' nativo do HTML consiga encontrá-la
window.deletarAluno = deletarAluno;

// 4. Buscar Aluno por Matrícula
btnBuscar.addEventListener("click", async () => {
    const mat = buscaMatricula.value;
    if (!mat) return;
    limparStatus();

    try {
        const resposta = await fetch(`/registros/${mat}`);
        if (resposta.status === 404) {
            mostrarErro("Aluno não encontrado.");
            tabelaCorpo.innerHTML = "<tr><td colspan='7' style='text-align:center;'>Nenhum resultado encontrado.</td></tr>";
            return;
        }
        const aluno = await resposta.json();
        renderizarTabela([aluno]); // Exibe apenas o aluno buscado
    } catch (erro) {
        mostrarErro("Erro ao realizar busca.");
    }
});

// 5. Limpar filtro de busca
btnLimparBusca.addEventListener("click", () => {
    buscaMatricula.value = "";
    limparStatus();
    carregarAlunos();
});

// Inicia o carregamento
carregarAlunos();