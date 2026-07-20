const status = document.getElementById("status");
const tabelaCorpo = document.getElementById("tabela-corpo");
const buscaMatricula = document.getElementById("busca-matricula");
const btnBuscar = document.getElementById("btn-buscar");
const btnLimparBusca = document.getElementById("btn-limpar-busca");

// Elementos da Janela Modal de Edição (PUT)
const modalEditar = document.getElementById("modal-editar");
const formEditar = document.getElementById("form-editar");
const editMatriculaTexto = document.getElementById("edit-matricula-texto");
const editMatricula = document.getElementById("edit-matricula");
const editNome = document.getElementById("edit-nome");
const editCurso = document.getElementById("edit-curso");
const editDataNasc = document.getElementById("edit-data-nasc");
const editAnoIngresso = document.getElementById("edit-ano-ingresso");
const editCoeficiente = document.getElementById("edit-coeficiente");

// Proteção caso o elemento de status não exista na página HTML
function mostrarErro(mensagem) {
    if (status) {
        status.textContent = mensagem;
        status.classList.add("erro");
    } else {
        console.error(mensagem);
    }
}

function limparStatus() {
    if (status) {
        status.textContent = "";
        status.classList.remove("erro");
    }
}

// 1. Carregar todos os alunos na inicialização (Original)
async function carregarAlunos() {
    try {
        const resposta = await fetch("/registros");
        const alunos = await resposta.json();
        renderizarTabela(alunos);
    } catch (erro) {
        mostrarErro("Erro ao carregar lista de alunos.");
    }
}

// 2. Renderizar os dados na tabela HTML (Com o botão Editar adicionado)
function renderizarTabela(alunos) {
    tabelaCorpo.innerHTML = "";
    
    // Se a busca retornar apenas um aluno isolado (objeto), transformamos em lista []
    const listaAlunos = Array.isArray(alunos) ? alunos : [alunos];

    listaAlunos.forEach(aluno => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><b>${aluno.matricula}</b></td>
            <td>${aluno.nome}</td>
            <td>${aluno.curso}</td>
            <td>${aluno.data_nascimento}</td>
            <td>${aluno.ano_ingresso}</td>
            <td>${parseFloat(aluno.coeficiente).toFixed(2)}</td>
            <td>
                <div style="display: flex; gap: 0.5rem; justify-content: center;">
                    <button class="btn-editar" style="background: #f59e0b; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;" onclick="abrirFormularioEdicao(${aluno.matricula})">Editar</button>
                    <button class="btn-deletar" onclick="deletarAluno(${aluno.matricula})">Excluir</button>
                </div>
            </td>
        `;
        tabelaCorpo.appendChild(tr);
    });
}

// 3. Deletar Aluno do banco local (Original)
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

// 4. Buscar Aluno por Matrícula (Original)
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
        renderizarTabela(aluno); 
    } catch (erro) {
        mostrarErro("Erro ao realizar busca.");
    }
});

// 5. Limpar filtro de busca (Original)
btnLimparBusca.addEventListener("click", () => {
    buscaMatricula.value = "";
    limparStatus();
    carregarAlunos();
});

// 6. Buscar dados e abrir a caixinha de Edição (Modal)
async function abrirFormularioEdicao(matricula) {
    limparStatus();
    try {
        const resposta = await fetch(`/registros/${matricula}`);
        
        if (!resposta.ok) {
            mostrarErro("Erro ao buscar dados do aluno para editar.");
            return;
        }

        const aluno = await resposta.json();

        // Preenche os campos do formulário flutuante com as informações do aluno
        editMatriculaTexto.textContent = aluno.matricula;
        editMatricula.value = aluno.matricula;
        editNome.value = aluno.nome;
        editCurso.value = aluno.curso;
        editDataNasc.value = aluno.data_nascimento;
        editAnoIngresso.value = aluno.ano_ingresso;
        editCoeficiente.value = aluno.coeficiente;

        // Torna a janela flutuante visível mudando o estilo de display
        modalEditar.style.display = "flex";
    } catch (erro) {
        console.error("Erro interno no JS ao abrir modal:", erro);
        // Altere a linha do alert para esta abaixo:
        alert("Erro detalhado: " + erro.message);
    }
}

// 7. Esconder a caixinha de edição (Fechar Modal)
function fecharModal() {
    modalEditar.style.display = "none";
    formEditar.reset();
}

// 8. Evento de envio do formulário (Chama a rota PUT)
if (formEditar) {
    formEditar.addEventListener("submit", async (evento) => {
        evento.preventDefault(); // Impede que a página recarregue
        const matricula = editMatricula.value;

        // Monta o objeto com os novos valores preenchidos na janela
        const dadosAtualizados = {
            nome: editNome.value.trim(),
            curso: editCurso.value.trim(),
            data_nascimento: editDataNasc.value,
            ano_ingresso: parseInt(editAnoIngresso.value),
            coeficiente: parseFloat(editCoeficiente.value)
        };

        try {
            // Dispara o PUT para o Python
            const resposta = await fetch(`/registros/${matricula}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosAtualizados)
            });

            if (resposta.ok) {
                fecharModal();
                carregarAlunos(); // Atualiza a tabela com as novas informações
            } else {
                const resultado = await resposta.json();
                alert(resultado.erro || "Erro ao atualizar dados.");
            }
        } catch (erro) {
            alert("Erro de rede ao salvar as alterações.");
        }
    });
}

// Configura o clique do botão Cancelar dentro do modal
const btnCancelarEditar = document.getElementById("btn-cancelar-editar");
if (btnCancelarEditar) {
    btnCancelarEditar.addEventListener("click", fecharModal);
}

// Vincula as funções ao escopo global (window) para que o HTML consiga executá-las nos cliques nativos
window.deletarAluno = deletarAluno;
window.abrirFormularioEdicao = abrirFormularioEdicao;
window.fecharModal = fecharModal;

// Inicia o carregamento da tabela assim que a página abre
carregarAlunos();