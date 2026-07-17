import pandas as pd
import random

random.seed(42)

nomes = ['Ana', 'João', 'Maria', 'Pedro', 'Luana', 'Lucas', 'Julia', 'Gabriel', 'Beatriz', 'Rafael', 'Camila', 'Jéssica',
         'Felipe', 'Carla', 'Bruno', 'Fernanda', 'Thiago', 'Amanda', 'Gustavo', 'Larissa', 'Nelson', 'Vera', 'Walter', 
         'Ana Laura', 'Mateus', 'Yasmin', 'Leonardo', 'Laura', 'Ricardo', 'Rose', 'Yago']
sobrenomes = ['Silva', 'da Silva', 'Costa', 'da Costa', 'Lima', 'Cardoso', 'Barros', 'Oliveira', 'Carvalho', 'Nunes', 
              'Santos', 'Souza', 'Meireles', 'Nogueira', 'Almeida', 'Fernandes', 'Ferreira', 'Rodrigues', 'Barbosa',
              'Barroso', 'Mendes', 'Moura', 'Pereira', 'Mendonça']

cursos = [
    {'nome': 'Engenharia da Computação', 'id': '08'},  {'nome': 'Engenharia Civil', 'id': '07'}, 
    {'nome': 'Licenciatura em Computação', 'id': '28'}, {'nome': 'Engenharia de Controle e Automação', 'id': '18'},
    {'nome': 'Engenharia de Materiais', 'id': '29'}, {'nome': 'Engenharia de Produção', 'id': '12'}, 
    {'nome': 'Engenharia Elétrica', 'id': '09'}, {'nome': 'Engenharia Eletrônica', 'id': '30'}, 
    {'nome': 'Engenharia Mecânica', 'id': '10'},{'nome': 'Engenharia Naval', 'id': '20'}, 
    {'nome': 'Engenharia Química', 'id': '14'}, {'nome': 'Meteorologia', 'id': '13'}, 
    {'nome': 'Sistemas da Informção', 'id': '31'}
]

registros = []

def bissexto(ano):
    return ano % 4 == 0 and (ano % 100 != 0 or ano % 400 == 0)

def gerar_data_nascimento(ano):
    mes = random.randint(1, 12)
    if mes in [4, 6, 9, 11]:
        dias_no_mes = 30
    elif mes == 2:
        dias_no_mes = 29 if bissexto(ano) else 28
    else:
        dias_no_mes = 31
        
    dia = random.randint(1, dias_no_mes)
    return f"{dia:02d}/{mes:02d}/{ano}"


for i in range(200):
    nome_completo = f"{random.choice(nomes)} {random.choice(sobrenomes)}"
    
    ano_nasc = random.randint(2000, 2009)
    ano_ingresso = random.randint(2018, 2026)
    
    while (ano_ingresso - ano_nasc) < 17:
        ano_nasc = random.randint(2000, 2009)
        ano_ingresso = random.randint(2018, 2026)
        
    curso_sorteado = random.choice(cursos)
    ano_dois_digitos = str(ano_ingresso)[-2:]
    id_curso = curso_sorteado['id']
    id_pessoa = f"{i:04d}"
    matricula = f"{ano_dois_digitos}15{id_curso}{id_pessoa}"
        
    registros.append({
        "matricula": matricula,
        "nome": nome_completo,
        "curso": curso_sorteado['nome'],
        "data_nascimento": gerar_data_nascimento(ano_nasc), 
        "ano_ingresso": ano_ingresso,
        "coeficiente": round(random.uniform(5.00, 10.00), 2)
    })

df = pd.DataFrame(registros)
df.to_csv("dados.csv", index=False)
print(df.head())