const status = document.getElementById("status");
const tabelaCorpo = document.getElementById("tabela-corpo");
const buscaAluno = document.getElementById("busca-aluno");
const btnBuscar = document.getElementById("btn-buscar");
const btnLimparBusca = document.getElementById("btn-limpar-busca");

const selectOrdenar = document.getElementById("ordenar-por");
const selectFiltrarCurso = document.getElementById("filtrar-curso");
const btnConfirmarFiltro = document.getElementById("btn-confirmar-filtro");

const modalEditar = document.getElementById("modal-editar");
const formEditar = document.getElementById("form-editar");
const editMatriculaTexto = document.getElementById("edit-matricula-texto");
const editMatricula = document.getElementById("edit-matricula");
const editNome = document.getElementById("edit-nome");
const editCurso = document.getElementById("edit-curso");
const editDataNasc = document.getElementById("edit-data-nasc");
const editAnoIngresso = document.getElementById("edit-ano-ingresso");
const editCoeficiente = document.getElementById("edit-coeficiente");

let todosAlunos = [];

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

async function carregarOpcoes() {
    try {
        const resp = await fetch("/opcoes-formulario");
        const dados = await resp.json();
        
        selectFiltrarCurso.innerHTML = '<option value="TODOS">Todos os Cursos</option>';
        dados.cursos.forEach(c => {
            const opt = document.createElement("option");
            opt.value = c.nome;
            opt.textContent = c.nome;
            selectFiltrarCurso.appendChild(opt);
        });

        editCurso.innerHTML = '';
        dados.cursos.forEach(c => {
            const opt = document.createElement("option");
            opt.value = c.nome;
            opt.textContent = c.nome;
            editCurso.appendChild(opt);
        });
    } catch (e) {
        mostrarErro("Erro ao carregar opções de cursos.");
    }
}

async function carregarAlunos() {
    try {
        const resposta = await fetch("/registros");
        todosAlunos = await resposta.json();
        aplicarOrdenacaoEFiltro();
    } catch (erro) {
        mostrarErro("Erro ao carregar lista de alunos.");
    }
}

function aplicarOrdenacaoEFiltro() {
    let alunosFiltrados = [...todosAlunos];
    
    const cursoSelecionado = selectFiltrarCurso.value;
    if (cursoSelecionado && cursoSelecionado !== "TODOS") {
        alunosFiltrados = alunosFiltrados.filter(a => a.curso === cursoSelecionado);
    }

    const criterio = selectOrdenar.value;
    if (criterio === "alfabetica") {
        alunosFiltrados.sort((a, b) => a.nome.localeCompare(b.nome));
    } else if (criterio === "recentes") {
        alunosFiltrados.sort((a, b) => b.ano_ingresso - a.ano_ingresso);
    } else if (criterio === "antigos") {
        alunosFiltrados.sort((a, b) => a.ano_ingresso - b.ano_ingresso);
    }

    renderizarTabela(alunosFiltrados);
}

function renderizarTabela(alunos) {
    tabelaCorpo.innerHTML = "";
    const listaAlunos = Array.isArray(alunos) ? alunos : [alunos];
    
    if (listaAlunos.length === 0) {
        tabelaCorpo.innerHTML = "<tr><td colspan='7' style='text-align:center;'>Nenhum resultado encontrado.</td></tr>";
        return;
    }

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
                    <button class="btn-editar" style="background: #f59e0b; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;" onclick="abrirFormularioEdicao('${aluno.matricula}')">Editar</button>
                    <button class="btn-deletar" onclick="deletarAluno('${aluno.matricula}')">Excluir</button>
                </div>
            </td>
        `;
        tabelaCorpo.appendChild(tr);
    });
}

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

// Evento de busca que consome a rota flexível (/registros/buscar?q=...)
btnBuscar.addEventListener("click", async () => {
    const termo = buscaAluno.value.trim();
    if (!termo) {
        carregarAlunos();
        return;
    }
    limparStatus();
    try {
        const resposta = await fetch(`/registros/buscar?q=${encodeURIComponent(termo)}`);
        if (resposta.status === 404) {
            mostrarErro("Nenhum aluno encontrado com o termo informado.");
            tabelaCorpo.innerHTML = "<tr><td colspan='7' style='text-align:center;'>Nenhum resultado encontrado.</td></tr>";
            return;
        }
        const alunosEncontrados = await resposta.json();
        renderizarTabela(alunosEncontrados);
    } catch (erro) {
        mostrarErro("Erro ao realizar busca.");
    }
});

// Permite acionar a busca ao pressionar a tecla Enter na caixa de texto
buscaAluno.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
        btnBuscar.click();
    }
});

btnLimparBusca.addEventListener("click", () => {
    buscaAluno.value = "";
    selectOrdenar.value = "alfabetica";
    selectFiltrarCurso.value = "TODOS";
    limparStatus();
    carregarAlunos();
});

btnConfirmarFiltro.addEventListener("click", () => {
    limparStatus();
    aplicarOrdenacaoEFiltro();
});

selectOrdenar.addEventListener("change", () => {
    aplicarOrdenacaoEFiltro();
});

async function abrirFormularioEdicao(matricula) {
    limparStatus();
    try {
        const resposta = await fetch(`/registros/${matricula}`);
        if (!resposta.ok) {
            mostrarErro("Erro ao buscar dados do aluno para editar.");
            return;
        }
        const aluno = await resposta.json();

        editMatriculaTexto.textContent = aluno.matricula;
        editMatricula.value = aluno.matricula;
        editNome.value = aluno.nome;
        editCurso.value = aluno.curso;
        
        if (aluno.data_nascimento && aluno.data_nascimento.includes("/")) {
            const partes = aluno.data_nascimento.split("/");
            if (partes.length === 3) {
                editDataNasc.value = `${partes[2]}-${partes[1]}-${partes[0]}`;
            }
        } else {
            editDataNasc.value = aluno.data_nascimento;
        }

        editAnoIngresso.value = aluno.ano_ingresso;
        editCoeficiente.value = aluno.coeficiente;

        modalEditar.style.display = "flex";
    } catch (erro) {
        alert("Erro detalhado: " + erro.message);
    }
}

function fecharModal() {
    modalEditar.style.display = "none";
    formEditar.reset();
}

if (formEditar) {
    formEditar.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const matricula = editMatricula.value;

        let dataFormatada = editDataNasc.value;
        if (dataFormatada.includes("-")) {
            const partes = dataFormatada.split("-");
            dataFormatada = `${partes[2]}/${partes[1]}/${partes[0]}`;
        }

        const dadosAtualizados = {
            nome: editNome.value.trim(),
            curso: editCurso.value,
            data_nascimento: dataFormatada,
            ano_ingresso: parseInt(editAnoIngresso.value),
            coeficiente: parseFloat(editCoeficiente.value)
        };

        try {
            const resposta = await fetch(`/registros/${matricula}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosAtualizados)
            });
            if (resposta.ok) {
                fecharModal();
                carregarAlunos();
            } else {
                const resultado = await resposta.json();
                alert(resultado.erro || "Erro ao atualizar dados.");
            }
        } catch (erro) {
            alert("Erro de rede ao salvar as alterações.");
        }
    });
}

const btnCancelarEditar = document.getElementById("btn-cancelar-editar");
if (btnCancelarEditar) {
    btnCancelarEditar.addEventListener("click", fecharModal);
}

window.deletarAluno = deletarAluno;
window.abrirFormularioEdicao = abrirFormularioEdicao;
window.fecharModal = fecharModal;

carregarOpcoes().then(() => {
    carregarAlunos();
});