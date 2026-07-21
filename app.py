from flask import Flask, request, jsonify, send_file, render_template
import pandas as pd
import os
from gerar_dados import nomes, sobrenomes, cursos
import unicodedata

app = Flask(__name__)

CSV_PATH = "dados.csv"

if os.path.exists(CSV_PATH):
    df = pd.read_csv(CSV_PATH, dtype={"matricula": str})
else:
    df = pd.DataFrame(columns=["matricula", "nome", "curso", "data_nascimento", "ano_ingresso", "coeficiente"])

def salvar_csv():
    global df
    df.to_csv(CSV_PATH, index=False)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/visualizar-alunos")
def pagina_alunos():
    return render_template("alunos.html")

@app.route("/novo-aluno")
def pagina_cadastro():
    return render_template("cadastrar.html")

@app.route("/visualizar-graficos")
def pagina_graficos():
    return render_template("graficos.html")

@app.route("/opcoes-formulario", methods=["GET"])
def obter_opcoes():
    lista_nomes = sorted(list(set([f"{n} {s}" for n in nomes for s in sobrenomes])))
    return jsonify({
        "nomes": lista_nomes,
        "cursos": cursos
    })

@app.route("/gerar-matricula", methods=["POST"])
def gerar_matricula_endpoint():
    global df
    dados = request.json
    ano_ingresso = str(dados.get("ano_ingresso"))
    curso_nome = dados.get("curso")
    
    id_curso = "00"
    for c in cursos:
        if c["nome"] == curso_nome:
            id_curso = c["id"]
            break
            
    ano_dois = ano_ingresso[-2:]
    proximo_id = len(df)
    matricula = f"{ano_dois}15{id_curso}{proximo_id:04d}"
    
    while matricula in df["matricula"].astype(str).values:
        proximo_id += 1
        matricula = f"{ano_dois}15{id_curso}{proximo_id:04d}"
        
    return jsonify({"matricula": matricula})

@app.route("/registros", methods=["GET"])
def listar():
    return jsonify(df.to_dict(orient="records"))

def normalizar_texto(texto):
    """Remove acentos e converte o texto para minúsculas."""
    if not isinstance(texto, str):
        return ""
    # Decompõe os caracteres acentuados e remove as marcas de acentuação (diacríticos)
    texto_normalizado = unicodedata.normalize('NFD', texto)
    texto_sem_acento = ''.join(c for c in texto_normalizado if unicodedata.category(c) != 'Mn')
    return texto_sem_acento.lower()

@app.route("/registros/buscar", methods=["GET"])
def buscar_flexivel():
    global df
    termo = request.args.get("q", "").strip()
    
    if not termo:
        return jsonify(df.to_dict(orient="records"))
    
    termo_norm = normalizar_texto(termo)
    
    mascara = df.apply(
        lambda row: termo_norm in normalizar_texto(str(row["matricula"])) or 
                    termo_norm in normalizar_texto(str(row["nome"])),
        axis=1
    )
    
    resultados = df[mascara]
    
    if resultados.empty:
        return jsonify({"erro": "Nenhum aluno encontrado"}), 404
        
    return jsonify(resultados.to_dict(orient="records"))

@app.route("/registros/<matricula>", methods=["GET"])
def buscar(matricula):
    global df
    reg = df[df["matricula"].astype(str) == str(matricula)]
    if reg.empty:
        return jsonify({"erro": "Registro não encontrado"}), 404
    return jsonify(reg.to_dict(orient="records")[0])

@app.route("/registros", methods=["POST"])
def criar():
    global df
    novo = request.json
    campos_obrigatorios = ["matricula", "nome", "curso", "data_nascimento", "ano_ingresso", "coeficiente"]
    if not all(k in novo for k in campos_obrigatorios):
        return jsonify({"erro": "Todos os campos do formulário são obrigatórios."}), 400
    novo["matricula"] = str(novo["matricula"])
    if novo["matricula"] in df["matricula"].astype(str).values:
        return jsonify({"erro": f"A matrícula {novo['matricula']} já existe no sistema."}), 400
    df = pd.concat([df, pd.DataFrame([novo])], ignore_index=True)
    salvar_csv()
    return jsonify(novo), 201

@app.route("/registros/<matricula>", methods=["DELETE"])
def deletar(matricula):
    global df
    matricula = str(matricula)
    if matricula not in df["matricula"].astype(str).values:
        return jsonify({"erro": "Registro não encontrado para remoção."}), 404
    df = df[df["matricula"].astype(str) != matricula]
    salvar_csv()
    return jsonify({"mensagem": "Registro removido com sucesso"}), 200

@app.route("/exportar")
def exportar_csv():
    return send_file(CSV_PATH, mimetype="text/csv", as_attachment=True, download_name="dados_atualizados.csv")

CAMPO_ID = ["matricula", "nome", "data_nascimento"]

@app.route("/campos", methods=["GET"])
def listar_campos():
    campos = [coluna for coluna in df.columns if coluna not in CAMPO_ID]
    return jsonify(campos)

@app.route("/grafico", methods=["GET"])
def dados_grafico():
    campo = request.args.get("campo")
    tipo = request.args.get("tipo")
    if campo is None or campo in CAMPO_ID or campo not in df.columns:
        return jsonify({"erro": "Campo inválido"}), 400
    if tipo not in ("pizza", "barras", "dispersao"):
        return jsonify({"erro": "Tipo de gráfico inválido"}), 400
    if tipo == "dispersao":
        return jsonify({
            "x": df.index.tolist(),
            "y": df[campo].tolist()
        })
    contagem = df[campo].value_counts()
    return jsonify({
        "labels": contagem.index.tolist(),
        "valores": contagem.values.tolist()
    })

@app.route("/registros/<matricula>", methods=["PUT"])
def atualizar(matricula):
    global df
    matricula = str(matricula)
    if matricula not in df["matricula"].astype(str).values:
        return jsonify({"erro": "Registro não encontrado para atualização."}), 404
    atualizado = request.json
    for campo in atualizado:
        if campo in df.columns and campo != "matricula":
            df.loc[df["matricula"].astype(str) == matricula, campo] = atualizado[campo]
    salvar_csv()
    return jsonify({"mensagem": "Registro atualizado com sucesso"}), 200

if __name__ == "__main__":
    app.run(debug=True)