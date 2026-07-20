const status = document.getElementById("status");
const formCadastro = document.getElementById("form-cadastro");

function mostrarErro(mensagem) {
    status.textContent = mensagem;
    status.classList.add("erro");
    status.style.color = "var(--erro)";
}

function mostrarSucesso(mensagem) {
    status.textContent = mensagem;
    status.classList.remove("erro");
    status.style.color = "var(--acento)";
}

function limparStatus() {
    status.textContent = "";
    status.classList.remove("erro");
    status.style.color = "";
}

// Evento de submit do formulário de cadastro
formCadastro.addEventListener("submit", async (e) => {
    e.preventDefault();
    limparStatus();

    const novoAluno = {
        matricula: parseInt(document.getElementById("cad-matricula").value),
        nome: document.getElementById("cad-nome").value,
        curso: document.getElementById("cad-curso").value,
        data_nascimento: document.getElementById("cad-data").value,
        ano_ingresso: parseInt(document.getElementById("cad-ingresso").value),
        coeficiente: parseFloat(document.getElementById("cad-coeficiente").value)
    };

    try {
        const resposta = await fetch("/registros", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(novoAluno)
        });

        if (resposta.ok) {
            formCadastro.reset();
            mostrarSucesso("Registro do aluno salvo com sucesso!");
            setTimeout(limparStatus, 4000); // Remove o aviso de sucesso após 4 segundos
        } else {
            const erro = await resposta.json();
            mostrarErro(erro.erro || "Erro ao salvar aluno.");
        }
    } catch (f) {
        mostrarErro("Erro de comunicação com o servidor.");
    }
});