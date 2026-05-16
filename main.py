from flask import Flask, render_template, request, jsonify, send_file
import sqlite3
from datetime import datetime, timedelta
import os
import csv
import io

app = Flask(__name__)

# Função para conectar ao banco de dados SQLite
def get_db_connection():
    conn = sqlite3.connect('gestao.db')
    conn.row_factory = sqlite3.Row
    return conn

# Inicialização e criação da tabela aprimorada
def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS financas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ganhos REAL NOT NULL,
            casa REAL NOT NULL,
            compra REAL NOT NULL,
            gasolina REAL NOT NULL,
            total_despesas REAL NOT NULL,
            saldo REAL NOT NULL,
            data_registro TEXT NOT NULL
        )
    """)
    
    # Tabela para metas financeiras
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS metas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            descricao TEXT NOT NULL,
            valor_alvo REAL NOT NULL,
            valor_atual REAL DEFAULT 0,
            data_criacao TEXT NOT NULL,
            data_alvo TEXT,
            status TEXT DEFAULT 'ativa'
        )
    """)
    
    conn.commit()
    conn.close()

# Inicia o banco ao rodar o arquivo
init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/relatorios')
def relatorios():
    return render_template('relatorios.html')

@app.route('/api/processar', methods=['POST'])
def processar():
    # Recebe os dados do JavaScript
    data = request.get_json()
    
    # Converte os valores para float (se vier vazio, assume 0)
    ganhos = float(data.get('ganhos') or 0)
    casa = float(data.get('casa') or 0)
    compra = float(data.get('compra') or 0)
    gasolina = float(data.get('gasolina') or 0)

    # Cálculos Financeiros
    total_despesas = casa + compra + gasolina
    saldo = ganhos - total_despesas

    # Projeções Anuais
    projecao_ganhos_ano = ganhos * 12
    projecao_despesas_ano = total_despesas * 12
    projecao_saldo_ano = saldo * 12

    # Lógica de Inteligência/Sugestões Avançada (Jarvis Insights)
    sugestoes = gerar_insights_inteligentes(ganhos, casa, compra, gasolina, total_despesas, saldo)

    # Salva os dados no banco SQLite
    conn = get_db_connection()
    cursor = conn.cursor()
    data_atual = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    cursor.execute("""
        INSERT INTO financas (ganhos, casa, compra, gasolina, total_despesas, saldo, data_registro)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (ganhos, casa, compra, gasolina, total_despesas, saldo, data_atual))
    conn.commit()
    conn.close()

    # Retorna os dados processados para o Front-end
    return jsonify({
        "status": "sucesso",
        "dados": {
            "ganhos": ganhos,
            "total_despesas": total_despesas,
            "saldo": saldo,
            "projecao_ganhos_ano": projecao_ganhos_ano,
            "projecao_despesas_ano": projecao_despesas_ano,
            "projecao_saldo_ano": projecao_saldo_ano,
            "sugestoes": sugestoes
        }
    })

def gerar_insights_inteligentes(ganhos, casa, compra, gasolina, total_despesas, saldo):
    """Gera insights baseados em análise de padrões e comparações históricas"""
    sugestoes = []
    
    # Análise de Saldo
    if saldo < 0:
        deficit_percentual = abs(saldo / ganhos * 100) if ganhos > 0 else 0
        sugestoes.append(f"🚨 ALERTA CRÍTICO: Déficit de {deficit_percentual:.1f}%! Você está gastando R$ {abs(saldo):.2f} a mais do que ganha. Ação imediata necessária.")
    elif saldo < (ganhos * 0.10):
        sugestoes.append("⚠️ MARGEM CRÍTICA: Saldo abaixo de 10%. Risco alto de endividamento. Priorize cortar despesas variáveis.")
    elif saldo < (ganhos * 0.20):
        sugestoes.append("⚠️ ATENÇÃO: Margem de sobra está baixa. Meta ideal: poupar 20-30% dos ganhos.")
    elif saldo >= (ganhos * 0.30):
        sugestoes.append("✅ EXCELENTE PERFORMANCE: Saldo acima de 30%! Você está no caminho certo para independência financeira.")
    else:
        sugestoes.append("✅ BOM DESEMPENHO: Saldo positivo e saudável. Continue monitorando para manter o padrão.")

    # Análise por Categoria
    if total_despesas > 0:
        perc_casa = (casa / total_despesas) * 100
        perc_compra = (compra / total_despesas) * 100
        perc_gasolina = (gasolina / total_despesas) * 100

        # Análise de Moradia
        if perc_casa > 50:
            sugestoes.append(f"🏠 ALERTA MORADIA: {perc_casa:.1f}% das despesas são fixas (casa/contas). Considere renegociar contratos ou buscar alternativas mais econômicas.")
        
        # Análise de Compras
        if perc_compra > 30:
            sugestoes.append(f"🛒 INSIGHT COMPRAS: {perc_compra:.1f}% vão para compras. Alto potencial de economia aqui. Revise gastos supérfluos.")
        elif perc_compra > 40:
            sugestoes.append(f"🚨 COMPRAS EXCESSIVAS: {perc_compra:.1f}%! Estabeleça um teto mensal e liste compras antes de sair.")
        
        # Análise de Transporte
        if perc_gasolina > 20:
            sugestoes.append(f"⛽ TRANSPORTE ELEVADO: {perc_gasolina:.1f}% com gasolina. Avalie caronas, transporte público ou otimização de rotas.")

    # Análise comparativa com histórico
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Pega últimos 3 meses
    cursor.execute("""
        SELECT AVG(saldo) as media_saldo, AVG(total_despesas) as media_despesas
        FROM (
            SELECT saldo, total_despesas 
            FROM financas 
            ORDER BY data_registro DESC 
            LIMIT 3
        )
    """)
    historico = cursor.fetchone()
    
    if historico and historico['media_saldo'] is not None:
        media_saldo = historico['media_saldo']
        media_despesas = historico['media_despesas']
        
        # Comparação de tendência
        if saldo > media_saldo * 1.2:
            sugestoes.append("📈 TENDÊNCIA POSITIVA: Seu saldo está 20% acima da média dos últimos meses. Continue assim!")
        elif saldo < media_saldo * 0.8:
            sugestoes.append("📉 TENDÊNCIA NEGATIVA: Saldo 20% abaixo da média recente. Investigue o que mudou.")
        
        if total_despesas > media_despesas * 1.15:
            sugestoes.append("⚡ DESPESAS AUMENTARAM: Gastos 15% acima da média. Identifique a causa e ajuste o orçamento.")
    
    conn.close()

    # Sugestão de Investimento
    if saldo > (ganhos * 0.25):
        valor_investir = saldo * 0.7  # Sugere investir 70% do saldo
        sugestoes.append(f"💰 OPORTUNIDADE: Com esse saldo, você pode investir aproximadamente R$ {valor_investir:.2f}. Considere renda fixa ou fundos indexados.")

    return sugestoes

@app.route('/api/historico', methods=['GET'])
def get_historico():
    """Retorna histórico completo de registros financeiros"""
    limit = request.args.get('limit', 50, type=int)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT * FROM financas 
        ORDER BY data_registro DESC 
        LIMIT ?
    """, (limit,))
    
    registros = cursor.fetchall()
    conn.close()
    
    # Converte para lista de dicionários
    dados = []
    for reg in registros:
        dados.append({
            'id': reg['id'],
            'ganhos': reg['ganhos'],
            'casa': reg['casa'],
            'compra': reg['compra'],
            'gasolina': reg['gasolina'],
            'total_despesas': reg['total_despesas'],
            'saldo': reg['saldo'],
            'data_registro': reg['data_registro']
        })
    
    return jsonify(dados)

@app.route('/api/estatisticas', methods=['GET'])
def get_estatisticas():
    """Retorna estatísticas e análises agregadas"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Estatísticas gerais
    cursor.execute("""
        SELECT 
            COUNT(*) as total_registros,
            AVG(ganhos) as media_ganhos,
            AVG(total_despesas) as media_despesas,
            AVG(saldo) as media_saldo,
            MAX(saldo) as melhor_saldo,
            MIN(saldo) as pior_saldo,
            SUM(ganhos) as total_ganhos_historico,
            SUM(total_despesas) as total_despesas_historico
        FROM financas
    """)
    
    stats = cursor.fetchone()
    
    # Evolução mensal (últimos 12 meses)
    cursor.execute("""
        SELECT 
            strftime('%Y-%m', data_registro) as mes,
            AVG(ganhos) as ganhos,
            AVG(total_despesas) as despesas,
            AVG(saldo) as saldo,
            AVG(casa) as casa,
            AVG(compra) as compra,
            AVG(gasolina) as gasolina
        FROM financas
        WHERE data_registro >= datetime('now', '-12 months')
        GROUP BY mes
        ORDER BY mes ASC
    """)
    
    evolucao = cursor.fetchall()
    
    # Melhores e piores meses
    cursor.execute("""
        SELECT data_registro, saldo, ganhos, total_despesas
        FROM financas
        ORDER BY saldo DESC
        LIMIT 1
    """)
    melhor_mes = cursor.fetchone()
    
    cursor.execute("""
        SELECT data_registro, saldo, ganhos, total_despesas
        FROM financas
        ORDER BY saldo ASC
        LIMIT 1
    """)
    pior_mes = cursor.fetchone()
    
    conn.close()
    
    # Prepara dados de evolução
    evolucao_dados = []
    for ev in evolucao:
        evolucao_dados.append({
            'mes': ev['mes'],
            'ganhos': ev['ganhos'] or 0,
            'despesas': ev['despesas'] or 0,
            'saldo': ev['saldo'] or 0,
            'casa': ev['casa'] or 0,
            'compra': ev['compra'] or 0,
            'gasolina': ev['gasolina'] or 0
        })
    
    return jsonify({
        'resumo': {
            'total_registros': stats['total_registros'] or 0,
            'media_ganhos': stats['media_ganhos'] or 0,
            'media_despesas': stats['media_despesas'] or 0,
            'media_saldo': stats['media_saldo'] or 0,
            'melhor_saldo': stats['melhor_saldo'] or 0,
            'pior_saldo': stats['pior_saldo'] or 0,
            'total_ganhos_historico': stats['total_ganhos_historico'] or 0,
            'total_despesas_historico': stats['total_despesas_historico'] or 0
        },
        'evolucao_mensal': evolucao_dados,
        'extremos': {
            'melhor_mes': dict(melhor_mes) if melhor_mes else None,
            'pior_mes': dict(pior_mes) if pior_mes else None
        }
    })

@app.route('/api/exportar/csv', methods=['GET'])
def exportar_csv():
    """Exporta dados para CSV"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT 
            data_registro as 'Data',
            ganhos as 'Ganhos',
            casa as 'Casa/Contas',
            compra as 'Compras',
            gasolina as 'Gasolina',
            total_despesas as 'Total Despesas',
            saldo as 'Saldo'
        FROM financas
        ORDER BY data_registro DESC
    """)
    
    registros = cursor.fetchall()
    conn.close()
    
    # Cria CSV em memória
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Cabeçalho
    writer.writerow(['Data', 'Ganhos', 'Casa/Contas', 'Compras', 'Gasolina', 'Total Despesas', 'Saldo'])
    
    # Dados
    for reg in registros:
        writer.writerow([
            reg['Data'],
            f"{reg['Ganhos']:.2f}",
            f"{reg['Casa/Contas']:.2f}",
            f"{reg['Compras']:.2f}",
            f"{reg['Gasolina']:.2f}",
            f"{reg['Total Despesas']:.2f}",
            f"{reg['Saldo']:.2f}"
        ])
    
    # Prepara resposta
    output.seek(0)
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name=f'financas_{datetime.now().strftime("%Y%m%d")}.csv'
    )

@app.route('/api/deletar/<int:id>', methods=['DELETE'])
def deletar_registro(id):
    """Deleta um registro específico"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("DELETE FROM financas WHERE id = ?", (id,))
    conn.commit()
    
    if cursor.rowcount > 0:
        conn.close()
        return jsonify({"status": "sucesso", "mensagem": "Registro deletado"})
    else:
        conn.close()
        return jsonify({"status": "erro", "mensagem": "Registro não encontrado"}), 404

if __name__ == '__main__':
    # Roda o servidor Flask na porta 5000
    app.run(debug=True)