from flask import Flask, request, jsonify, send_file, render_template
import pandas as pd
import os

app = Flask(__name__)
CSV_PATH = "dados.csv"

# Carrega o CSV 
if os.path.exists(CSV_PATH):
    df = pd.read_csv(CSV_PATH)
else:
    df = pd.DataFrame(columns=["matricula", "nome", "curso", "data_nascimento", "ano_ingresso", "coeficiente"])

def salvar_csv():
    global df
    df.to_csv(CSV_PATH, index=False)


#página inicial
@app.route("/")
def home():
    return render_template("index.html")

#página de listar/buscar alunos
@app.route("/visualizar-alunos")
def pagina_alunos():
    return render_template("alunos.html")

#página de cadastrar aluno
@app.route("/novo-aluno")
def pagina_cadastro():
    return render_template("cadastrar.html")

#página de gráficos estatísticos
@app.route("/visualizar-graficos")
def pagina_graficos():
    return render_template("graficos.html")


#ENDPOINTS REST DA API (CRUD E DADOS)
# 1. Listar todos
@app.route("/registros", methods=["GET"])
def listar():
    return jsonify(df.to_dict(orient="records"))

# 2. Busca pela matrícula
@app.route("/registros/<int:matricula>", methods=["GET"])
def buscar(matricula):
    global df
    reg = df[df["matricula"] == matricula]
    if reg.empty:
        return jsonify({"erro": "Registro não encontrado"}), 404
    return jsonify(reg.to_dict(orient="records")[0])

# 3. Adiciona um novo
@app.route("/registros", methods=["POST"])
def criar():
    global df
    novo = request.json
    
    # validação de campos obrigatórios
    campos_obrigatorios = ["matricula", "nome", "curso", "data_nascimento", "ano_ingresso", "coeficiente"]
    if not all(k in novo for k in campos_obrigatorios):
        return jsonify({"erro": "Todos os campos do formulário são obrigatórios."}), 400

    # evita duplicidade de matrícula
    if novo["matricula"] in df["matricula"].values:
        return jsonify({"erro": f"A matrícula {novo['matricula']} já existe no sistema."}), 400

    df = pd.concat([df, pd.DataFrame([novo])], ignore_index=True)
    salvar_csv()
    return jsonify(novo), 201

# 4. Deleta
@app.route("/registros/<int:matricula>", methods=["DELETE"])
def deletar(matricula):
    global df
    if matricula not in df["matricula"].values:
        return jsonify({"erro": "Registro não encontrado para remoção."}), 404
    
    df = df[df["matricula"] != matricula]
    salvar_csv()
    return jsonify({"mensagem": "Registro removido com sucesso"}), 200

# 5. Exportar CSV
@app.route("/exportar")
def exportar_csv():
    return send_file(CSV_PATH, mimetype="text/csv", as_attachment=True, download_name="dados_atualizados.csv")

CAMPO_ID = ["matricula", "nome", "data_nascimento"]

# 6. Lista os campos que o usuário pode escolher para gerar o gráfico
@app.route("/campos", methods=["GET"])
def listar_campos():
    campos = [coluna for coluna in df.columns if coluna not in CAMPO_ID]
    return jsonify(campos)

# 7. Retorna os dados prontos para gerar o gráfico que o usuário escolheu
@app.route("/grafico", methods=["GET"])
def dados_grafico():
    campo = request.args.get("campo")
    tipo = request.args.get("tipo")

    if campo is None or campo == CAMPO_ID or campo not in df.columns:
        return jsonify({"erro": "Campo inválido"}), 400

    if tipo not in ("pizza", "barras", "dispersao"):
        return jsonify({"erro": "Tipo de gráfico inválido"}), 400

    if tipo == "dispersao":
        return jsonify({
            "x": df.index.tolist(),
            "y": df[campo].tolist()
        })

    # para pizza e barras
    contagem = df[campo].value_counts()
    return jsonify({
        "labels": contagem.index.tolist(),
        "valores": contagem.values.tolist()
    })

# 8. Atualiza um registro existente , bendito seja o PUT 
@app.route("/registros/<int:matricula>", methods=["PUT"])
def atualizar(matricula):
    global df
    if matricula not in df["matricula"].values:
        return jsonify({"erro": "Registro não encontrado para atualização."}), 404

    atualizado = request.json
    for campo in atualizado:
        if campo in df.columns and campo != "matricula":
            df.loc[df["matricula"] == matricula, campo] = atualizado[campo]

    salvar_csv()
    return jsonify({"mensagem": "Registro atualizado com sucesso"}), 200


if __name__ == "__main__":
    app.run(debug=True)