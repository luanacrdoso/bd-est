const status = document.getElementById("status");
const formCadastro = document.getElementById("form-cadastro");

const linhaMatricula = document.getElementById("linha-matricula");
const inputMatricula = document.getElementById("cad-matricula");
const inputNome = document.getElementById("cad-nome");
const selectCurso = document.getElementById("cad-curso");
const inputData = document.getElementById("cad-data");
const inputIngresso = document.getElementById("cad-ingresso");
const inputCoeficiente = document.getElementById("cad-coeficiente");
const radiosTipo = document.querySelectorAll('input[name="tipo_aluno"]');

let matriculaGeradaAutomaticamente = "";

function mostrarErro(mensagem) {
    if (status) {
        status.textContent = mensagem;
        status.classList.add("erro");
    } else {
        alert(mensagem);
    }
}

function mostrarSucesso(mensagem) {
    if (status) {
        status.textContent = mensagem;
        status.classList.remove("erro");
    } else {
        alert(mensagem);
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

        selectCurso.innerHTML = '<option value="">Selecione um curso...</option>';
        dados.cursos.forEach(c => {
            const opt = document.createElement("option");
            opt.value = c.nome;
            opt.textContent = c.nome;
            selectCurso.appendChild(opt);
        });
    } catch (e) {
        mostrarErro("Erro ao carregar lista de cursos.");
    }
}

async function alternarTipoAluno() {
    const tipo = document.querySelector('input[name="tipo_aluno"]:checked').value;
    
    if (tipo === "novo") {
        // ESCONDE O CAMPO DE MATRÍCULA COMPLETAMENTE
        linhaMatricula.style.display = "none";
        inputMatricula.required = false;
        inputMatricula.value = "";
        
        // Tenta gerar a matrícula em segundo plano se já tiver curso e ano
        const ano = inputIngresso.value;
        const curso = selectCurso.value;

        if (ano && ano.length >= 2 && curso) {
            try {
                const resp = await fetch("/gerar-matricula", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ano_ingresso: ano, curso: curso })
                });
                const dados = await resp.json();
                matriculaGeradaAutomaticamente = dados.matricula;
            } catch (e) {
                console.error("Erro ao gerar matrícula:", e);
            }
        }
    } else {
        // MOSTRA O CAMPO DE MATRÍCULA PARA O USUÁRIO DIGITAR
        linhaMatricula.style.display = "flex";
        inputMatricula.required = true;
        inputMatricula.disabled = false;
        inputMatricula.readOnly = false;
    }
}

radiosTipo.forEach(radio => {
    radio.addEventListener("change", alternarTipoAluno);
});

inputIngresso.addEventListener("input", alternarTipoAluno);
selectCurso.addEventListener("change", alternarTipoAluno);

formCadastro.addEventListener("submit", async (e) => {
    e.preventDefault();
    limparStatus();

    const tipo = document.querySelector('input[name="tipo_aluno"]:checked').value;
    let matriculaFinal = "";

    if (tipo === "novo") {
        if (!matriculaGeradaAutomaticamente) {
            await alternarTipoAluno();
        }
        matriculaFinal = matriculaGeradaAutomaticamente;
    } else {
        matriculaFinal = inputMatricula.value.trim();
    }

    if (!matriculaFinal) {
        mostrarErro("Por favor, preencha o número da matrícula.");
        return;
    }

    let dataFormatada = inputData.value;
    if (dataFormatada.includes("-")) {
        const partes = dataFormatada.split("-");
        dataFormatada = `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    const novoAluno = {
        matricula: matriculaFinal,
        nome: inputNome.value.trim(),
        curso: selectCurso.value,
        data_nascimento: dataFormatada,
        ano_ingresso: parseInt(inputIngresso.value),
        coeficiente: parseFloat(inputCoeficiente.value)
    };

    try {
        const resposta = await fetch("/registros", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(novoAluno)
        });

        if (resposta.ok) {
            formCadastro.reset();
            document.querySelector('input[name="tipo_aluno"][value="novo"]').checked = true;
            alternarTipoAluno();
            mostrarSucesso("Registro salvo com sucesso!");
            setTimeout(limparStatus, 4000);
        } else {
            const erro = await resposta.json();
            mostrarErro(erro.erro || "Erro ao salvar aluno.");
        }
    } catch (f) {
        mostrarErro("Erro ao se comunicar com o servidor.");
    }
});

carregarOpcoes().then(() => {
    alternarTipoAluno();
});