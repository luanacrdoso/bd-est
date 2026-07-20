const selectCampo = document.getElementById("campo-select");
const selectTipo = document.getElementById("tipo-select");
const status = document.getElementById("status");
const btnGerar = document.getElementById("btn-gerar");

function mostrarErro(mensagem) {
    status.textContent = mensagem;
    status.classList.add("erro");
}

function limparStatus() {
    status.textContent = "";
    status.classList.remove("erro");
}

// carrega as opções de colunas vindas do backend
async function carregarCampos() {
    try {
        const resposta = await fetch("/campos");
        if (!resposta.ok) throw new Error("Não foi possível carregar os campos");
        const campos = await resposta.json();
        
        selectCampo.innerHTML = "";
        campos.forEach(campo => {
            const opcao = document.createElement("option");
            opcao.value = campo;
            opcao.textContent = campo;
            selectCampo.appendChild(opcao);
        });
        
        if (campos.length > 0) {
            atualizarGrafico();
        }
    } catch (erro) {
        mostrarErro("Erro ao carregar campos: " + erro.message);
    }
}

// consulta o backend e renderiza o gráfico com Plotly
async function atualizarGrafico() {
    const campo = selectCampo.value;
    const tipo = selectTipo.value;
    
    if (!campo) {
        mostrarErro("Nenhum campo disponível para gerar gráfico.");
        return;
    }
    
    limparStatus();
    btnGerar.disabled = true;
    
    try {
        const url = `/grafico?campo=${encodeURIComponent(campo)}&tipo=${encodeURIComponent(tipo)}`;
        const resposta = await fetch(url);
        const dados = await resposta.json();
        
        if (!resposta.ok) {
            mostrarErro(dados.erro || "Erro ao gerar o gráfico.");
            return;
        }
        
        let trace;
        if (tipo === "pizza") {
            trace = { type: "pie", labels: dados.labels, values: dados.valores };
        } else if (tipo === "barras") {
            trace = { type: "bar", x: dados.labels, y: dados.valores };
        } else {
            trace = { type: "scatter", mode: "markers", x: dados.x, y: dados.y };
        }
        
        const layout = {
            paper_bgcolor: "transparent",
            plot_bgcolor: "transparent",
            font: { color: "#e8ecf1" },
            margin: { t: 20, l: 55, r: 25, b: 55 },
            xaxis: { automargin: true },
            yaxis: { automargin: true }
        };
        
        Plotly.newPlot("grafico", [trace], layout, { responsive: true, displaylogo: false });
    } catch (erro) {
        mostrarErro("Erro de conexão: " + erro.message);
    } finally {
        btnGerar.disabled = false;
    }
}

// Evento para botão manual de gerar
btnGerar.addEventListener("click", atualizarGrafico);

// Inicia o fluxo carregando as colunas
carregarCampos();