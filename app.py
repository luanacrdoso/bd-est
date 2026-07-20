from flask import Flask, request, jsonify, send_file,  render_template
import pandas as pd
import os

app = Flask(__name__)
CSV_PATH = "dados.csv"

# Carrega o CSV 
df = pd.read_csv(CSV_PATH)

@app.route("/")
def home():
    return render_template("index.html")

# 1. Listar todos
@app.route("/registros", methods=["GET"])
def listar():
    return jsonify(df.to_dict(orient="records"))

# 2. Busca pela matrícula
@app.route("/registros/<int:matricula>", methods=["GET"])
def buscar(matricula):
    reg = df[df["matricula"] == matricula]
    if reg.empty:
        return jsonify({"erro": "Registro não encontrado"}), 404
    return jsonify(reg.to_dict(orient="records")[0])

# 3. Adiciona um novo
@app.route("/registros", methods=["POST"])
def criar():
    global df
    novo = request.json
    # Adiciona o novo  ao DataFrame
    df = pd.concat([df, pd.DataFrame([novo])], ignore_index=True)
    df.to_csv(CSV_PATH, index=False)
    return jsonify(novo), 201

# 4. Deleta
@app.route("/registros/<int:matricula>", methods=["DELETE"])
def deletar(matricula):
    global df
    df = df[df["matricula"] != matricula]
    df.to_csv(CSV_PATH, index=False)
    return jsonify({"mensagem": "Registro removido com sucesso"}), 200

# 5. Exportar  SV
@app.route("/exportar")
def exportar_csv():
    return send_file(CSV_PATH, mimetype="text/csv", as_attachment=True, download_name="dados_atualizados.csv")

CAMPO_ID = "matricula"

# 6. Lista os campos que o usuário pode escolher para gerar o gráfico
@app.route("/campos", methods=["GET"])
def listar_campos():
    campos = [coluna for coluna in df.columns if coluna != CAMPO_ID]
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

if __name__ == "__main__":
    app.run(debug=True)