document.addEventListener('DOMContentLoaded', async () => {
    // Variáveis globais para os gráficos
    let graficoEvolucao, graficoSaldo, graficoPizza, graficoCategorias;

    // Função para formatar valores em Reais (BRL)
    const formatarMoeda = (valor) => {
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    // Função para formatar data
    const formatarData = (dataString) => {
        const data = new Date(dataString);
        return data.toLocaleDateString('pt-BR', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Carregar dados ao iniciar
    await carregarTodosDados();

    // Event Listeners
    document.getElementById('btn-atualizar').addEventListener('click', carregarTodosDados);
    document.getElementById('btn-exportar-csv').addEventListener('click', exportarCSV);

    async function carregarTodosDados() {
        try {
            // Carrega estatísticas e histórico em paralelo
            const [statsData, historicoData] = await Promise.all([
                fetch('/api/estatisticas').then(res => res.json()),
                fetch('/api/historico?limit=100').then(res => res.json())
            ]);

            // Popula cards de resumo
            popularCardsResumo(statsData.resumo);

            // Gera gráficos
            gerarGraficos(statsData);

            // Popula insights
            popularInsights(statsData);

            // Popula tabela de histórico
            popularTabelaHistorico(historicoData);

        } catch (error) {
            console.error('Erro ao carregar dados:', error);
            alert('Erro ao carregar dados. Verifique se há registros salvos.');
        }
    }

    function popularCardsResumo(resumo) {
        document.getElementById('stat-media-ganhos').innerText = formatarMoeda(resumo.media_ganhos);
        document.getElementById('stat-media-despesas').innerText = formatarMoeda(resumo.media_despesas);
        document.getElementById('stat-media-saldo').innerText = formatarMoeda(resumo.media_saldo);
        document.getElementById('stat-total-registros').innerText = resumo.total_registros;
    }

    function gerarGraficos(statsData) {
        const evolucao = statsData.evolucao_mensal;

        if (evolucao.length === 0) {
            mostrarMensagemSemDados();
            return;
        }

        // Prepara dados para os gráficos
        const labels = evolucao.map(e => {
            const [ano, mes] = e.mes.split('-');
            return `${mes}/${ano}`;
        });
        const ganhos = evolucao.map(e => e.ganhos);
        const despesas = evolucao.map(e => e.despesas);
        const saldos = evolucao.map(e => e.saldo);
        const casa = evolucao.map(e => e.casa);
        const compra = evolucao.map(e => e.compra);
        const gasolina = evolucao.map(e => e.gasolina);

        // Configuração de cores
        const cores = {
            primary: 'rgb(59, 130, 246)',
            success: 'rgb(16, 185, 129)',
            warning: 'rgb(245, 158, 11)',
            danger: 'rgb(239, 68, 68)',
            info: 'rgb(139, 92, 246)'
        };

        // Gráfico 1: Evolução Mensal (Ganhos vs Despesas)
        const ctx1 = document.getElementById('grafico-evolucao').getContext('2d');
        if (graficoEvolucao) graficoEvolucao.destroy();
        
        graficoEvolucao = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Ganhos',
                        data: ganhos,
                        borderColor: cores.success,
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'Despesas',
                        data: despesas,
                        borderColor: cores.danger,
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: { color: '#f8fafc' }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + formatarMoeda(context.parsed.y);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { 
                            color: '#94a3b8',
                            callback: function(value) {
                                return 'R$ ' + value.toLocaleString('pt-BR');
                            }
                        },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    },
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    }
                }
            }
        });

        // Gráfico 2: Análise de Saldo
        const ctx2 = document.getElementById('grafico-saldo').getContext('2d');
        if (graficoSaldo) graficoSaldo.destroy();

        graficoSaldo = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Saldo',
                    data: saldos,
                    backgroundColor: saldos.map(s => s >= 0 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(239, 68, 68, 0.7)'),
                    borderColor: saldos.map(s => s >= 0 ? cores.success : cores.danger),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: { color: '#f8fafc' }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Saldo: ' + formatarMoeda(context.parsed.y);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { 
                            color: '#94a3b8',
                            callback: function(value) {
                                return 'R$ ' + value.toLocaleString('pt-BR');
                            }
                        },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    },
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    }
                }
            }
        });

        // Gráfico 3: Pizza de Distribuição (média)
        const mediaCasa = casa.reduce((a, b) => a + b, 0) / casa.length;
        const mediaCompra = compra.reduce((a, b) => a + b, 0) / compra.length;
        const mediaGasolina = gasolina.reduce((a, b) => a + b, 0) / gasolina.length;

        const ctx3 = document.getElementById('grafico-pizza').getContext('2d');
        if (graficoPizza) graficoPizza.destroy();

        graficoPizza = new Chart(ctx3, {
            type: 'doughnut',
            data: {
                labels: ['Casa/Contas', 'Compras', 'Gasolina/Transporte'],
                datasets: [{
                    data: [mediaCasa, mediaCompra, mediaGasolina],
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.7)',
                        'rgba(245, 158, 11, 0.7)',
                        'rgba(139, 92, 246, 0.7)'
                    ],
                    borderColor: [
                        cores.primary,
                        cores.warning,
                        cores.info
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#f8fafc' }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percent = ((context.parsed / total) * 100).toFixed(1);
                                return context.label + ': ' + formatarMoeda(context.parsed) + ' (' + percent + '%)';
                            }
                        }
                    }
                }
            }
        });

        // Gráfico 4: Categorias ao Longo do Tempo
        const ctx4 = document.getElementById('grafico-categorias').getContext('2d');
        if (graficoCategorias) graficoCategorias.destroy();

        graficoCategorias = new Chart(ctx4, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Casa/Contas',
                        data: casa,
                        borderColor: cores.primary,
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        tension: 0.4
                    },
                    {
                        label: 'Compras',
                        data: compra,
                        borderColor: cores.warning,
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        borderWidth: 2,
                        tension: 0.4
                    },
                    {
                        label: 'Gasolina',
                        data: gasolina,
                        borderColor: cores.info,
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        borderWidth: 2,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#f8fafc' }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + formatarMoeda(context.parsed.y);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { 
                            color: '#94a3b8',
                            callback: function(value) {
                                return 'R$ ' + value.toLocaleString('pt-BR');
                            }
                        },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    },
                    x: {
                        ticks: { color: '#94a3b8' },
                        grid: { color: 'rgba(51, 65, 85, 0.3)' }
                    }
                }
            }
        });
    }

    function popularInsights(statsData) {
        const { extremos, resumo, evolucao_mensal } = statsData;

        // Melhor mês
        if (extremos.melhor_mes) {
            document.getElementById('melhor-data').innerText = formatarData(extremos.melhor_mes.data_registro);
            document.getElementById('melhor-saldo').innerText = formatarMoeda(extremos.melhor_mes.saldo);
            document.getElementById('melhor-ganhos').innerText = formatarMoeda(extremos.melhor_mes.ganhos);
            document.getElementById('melhor-despesas').innerText = formatarMoeda(extremos.melhor_mes.total_despesas);
        }

        // Pior mês
        if (extremos.pior_mes) {
            document.getElementById('pior-data').innerText = formatarData(extremos.pior_mes.data_registro);
            document.getElementById('pior-saldo').innerText = formatarMoeda(extremos.pior_mes.saldo);
            document.getElementById('pior-ganhos').innerText = formatarMoeda(extremos.pior_mes.ganhos);
            document.getElementById('pior-despesas').innerText = formatarMoeda(extremos.pior_mes.total_despesas);
        }

        // Análise geral
        const analises = [];

        if (resumo.total_registros > 0) {
            const taxaEconomia = (resumo.media_saldo / resumo.media_ganhos) * 100;
            
            if (taxaEconomia < 0) {
                analises.push(`Déficit médio de ${Math.abs(taxaEconomia).toFixed(1)}%. Situação crítica que requer ação imediata.`);
            } else if (taxaEconomia < 10) {
                analises.push(`Taxa de economia de apenas ${taxaEconomia.toFixed(1)}%. Abaixo do ideal de 20-30%.`);
            } else if (taxaEconomia >= 20) {
                analises.push(`Excelente taxa de economia: ${taxaEconomia.toFixed(1)}%! Você está no caminho certo.`);
            } else {
                analises.push(`Taxa de economia de ${taxaEconomia.toFixed(1)}%. Próximo do ideal.`);
            }

            // Análise de tendência
            if (evolucao_mensal.length >= 2) {
                const ultimosMeses = evolucao_mensal.slice(-3);
                const saldosMeses = ultimosMeses.map(m => m.saldo);
                const tendencia = calcularTendencia(saldosMeses);

                if (tendencia === 'crescente') {
                    analises.push('Tendência positiva: seus saldos estão aumentando nos últimos meses.');
                } else if (tendencia === 'decrescente') {
                    analises.push('Alerta: tendência de queda nos saldos. Revise seus gastos.');
                } else {
                    analises.push('Saldos estáveis nos últimos meses.');
                }
            }

            // Total acumulado
            const totalAcumulado = resumo.total_ganhos_historico - resumo.total_despesas_historico;
            analises.push(`Acumulado total no histórico: ${formatarMoeda(totalAcumulado)}`);

            // Maior variação
            const variacaoSaldo = resumo.melhor_saldo - resumo.pior_saldo;
            analises.push(`Variação entre melhor e pior mês: ${formatarMoeda(variacaoSaldo)}`);
        }

        // Popula lista
        const lista = document.getElementById('analise-geral');
        lista.innerHTML = '';
        analises.forEach(analise => {
            const li = document.createElement('li');
            li.innerText = analise;
            lista.appendChild(li);
        });
    }

    function calcularTendencia(valores) {
        if (valores.length < 2) return 'estavel';
        
        let crescente = 0;
        let decrescente = 0;

        for (let i = 1; i < valores.length; i++) {
            if (valores[i] > valores[i-1]) crescente++;
            else if (valores[i] < valores[i-1]) decrescente++;
        }

        if (crescente > decrescente) return 'crescente';
        if (decrescente > crescente) return 'decrescente';
        return 'estavel';
    }

    function popularTabelaHistorico(dados) {
        const tbody = document.getElementById('tabela-historico');
        tbody.innerHTML = '';

        if (dados.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <div class="empty-state-icon">📊</div>
                        <h3>Nenhum registro encontrado</h3>
                        <p>Comece adicionando seus dados financeiros na página inicial.</p>
                    </td>
                </tr>
            `;
            return;
        }

        dados.forEach(reg => {
            const tr = document.createElement('tr');
            
            const saldoClass = reg.saldo >= 0 ? 'valor-positivo' : 'valor-negativo';

            tr.innerHTML = `
                <td>${formatarData(reg.data_registro)}</td>
                <td>${formatarMoeda(reg.ganhos)}</td>
                <td>${formatarMoeda(reg.casa)}</td>
                <td>${formatarMoeda(reg.compra)}</td>
                <td>${formatarMoeda(reg.gasolina)}</td>
                <td>${formatarMoeda(reg.total_despesas)}</td>
                <td class="${saldoClass}">${formatarMoeda(reg.saldo)}</td>
                <td>
                    <button class="btn-delete" onclick="deletarRegistro(${reg.id})">🗑️ Deletar</button>
                </td>
            `;

            tbody.appendChild(tr);
        });
    }

    function mostrarMensagemSemDados() {
        const containers = [
            'grafico-evolucao',
            'grafico-saldo',
            'grafico-pizza',
            'grafico-categorias'
        ];

        containers.forEach(id => {
            const canvas = document.getElementById(id);
            const ctx = canvas.getContext('2d');
            const parent = canvas.parentElement;
            
            parent.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📈</div>
                    <h3>Sem dados suficientes</h3>
                    <p>Adicione mais registros para visualizar os gráficos.</p>
                </div>
            `;
        });
    }

    async function exportarCSV() {
        try {
            window.location.href = '/api/exportar/csv';
        } catch (error) {
            console.error('Erro ao exportar:', error);
            alert('Erro ao exportar dados.');
        }
    }

    // Função global para deletar (chamada pelos botões)
    window.deletarRegistro = async function(id) {
        if (!confirm('Tem certeza que deseja deletar este registro?')) {
            return;
        }

        try {
            const response = await fetch(`/api/deletar/${id}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.status === 'sucesso') {
                alert('Registro deletado com sucesso!');
                await carregarTodosDados();
            } else {
                alert('Erro ao deletar registro.');
            }
        } catch (error) {
            console.error('Erro ao deletar:', error);
            alert('Erro ao comunicar com o servidor.');
        }
    };
});