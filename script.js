const CHAVE_STORAGE = "saude_nutri_dados_v1";

// Estado inicial do sistema
let estado = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || {
	pessoas: [],
	atualId: null,
	registros: {}, // { pessoaId: { "2026-11-26": { agua: 0, exercicios: [], alimentos: [], estudos: [], peso: null } } }
	metaAgua: 2000,
	lembretes: {
		agua: { ativo: false, min: 120 },
		alimento: { ativo: false, min: 180 },
		exercicio: { ativo: false, min: 240 },
		estudo: { ativo: false, min: 240 }
	}
};

let abaAtual = "diario";
let dataSelecionada = new Date().toISOString().slice(0, 10);
let mesSelecionado = dataSelecionada.slice(0, 7);
let itemEmEdicao = null; // Guarda o ID do item que está sendo editado no momento

function salvarEstado() {
	localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
}

function gerarId() {
	return Math.random().toString(36).substring(2, 9);
}

function pessoaAtual() {
	return estado.pessoas.find(p => p.id === estado.atualId);
}

function obterDia(data) {
	if (!estado.atualId) return null;
	if (!estado.registros[estado.atualId]) estado.registros[estado.atualId] = {};
	if (!estado.registros[estado.atualId][data]) {
		estado.registros[estado.atualId][data] = {
			agua: 0,
			exercicios: [],
			alimentos: [],
			estudos: [],
			peso: null
		};
	}
	return estado.registros[estado.atualId][data];
}

// --- TELA DE ENTRADA E PERFIS ---
function renderizarTelaEntrada() {
	const tela = document.getElementById("tela-entrada");
	const lista = document.getElementById("lista-perfis-entrada");

	if (pessoaAtual()) {
		tela.style.display = "none";
		return;
	}

	tela.style.display = "flex";
	lista.innerHTML = estado.pessoas.map(p => `
		<button class="btn-perfil-lista" onclick="selecionarPerfil('${p.id}')">
			<span class="avatar">${p.nome[0].toUpperCase()}</span>
			${p.nome}
		</button>
	`).join("");
}

function entrarComNovoPerfil() {
	const input = document.getElementById("input-novo-nome-entrada");
	const nome = input.value.trim();
	if (!nome) return;

	const novo = { id: gerarId(), nome: nome };
	estado.pessoas.push(novo);
	estado.atualId = novo.id;
	input.value = "";
	salvarEstado();
	renderizarTudo();
}

function selecionarPerfil(id) {
	estado.atualId = id;
	salvarEstado();
	renderizarTudo();
}

function trocarPerfil() {
	estado.atualId = null;
	renderizarTudo();
}

// --- NAVEGAÇÃO E CABEÇALHO ---
function mudarAba(novaAba) {
	abaAtual = novaAba;
	itemEmEdicao = null;
	document.querySelectorAll(".aba").forEach(btn => {
		btn.classList.toggle("ativa", btn.dataset.aba === novaAba);
	});
	renderizarTudo();
}

function renderizarCabecalho() {
	const p = pessoaAtual();
	const header = document.getElementById("cabecalho");
	if (!p) {
		header.innerHTML = "";
		return;
	}

	const hoje = new Date().toISOString().slice(0, 10);
	const d = obterDia(hoje);
	const hora = new Date().getHours();
	const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

	const okAgua = d.agua >= estado.metaAgua;
	const okAlimento = d.alimentos.length > 0;
	const okExercicio = d.exercicios.length > 0;
	const okEstudo = d.estudos.length > 0;

	header.innerHTML = `
		<div class="banner-ola">
			<div class="banner-topo">
				<div>
					<small>${saudacao}</small><br>
					<strong style="font-size: 20px;">Olá, ${p.nome} 👋</strong>
				</div>
				<button class="btn-secundario" style="color: white; border-color: rgba(255,255,255,0.6);" onclick="trocarPerfil()">Trocar</button>
			</div>
			<div class="chips">
				<span class="chip ${okAgua ? 'ok' : ''}">${okAgua ? '✓ ' : ''}💧 Água</span>
				<span class="chip ${okAlimento ? 'ok' : ''}">${okAlimento ? '✓ ' : ''}🍽️ Alimento</span>
				<span class="chip ${okExercicio ? 'ok' : ''}">${okExercicio ? '✓ ' : ''}🏃 Exercício</span>
				<span class="chip ${okEstudo ? 'ok' : ''}">${okEstudo ? '✓ ' : ''}📚 Estudo</span>
			</div>
		</div>
	`;
}

// --- CONTEÚDO DAS ABAS ---
function renderizarTudo() {
	renderizarTelaEntrada();
	renderizarCabecalho();

	const container = document.getElementById("conteudo-app");
	if (!pessoaAtual()) return;

	if (abaAtual === "cadastro") container.innerHTML = htmlCadastro();
	if (abaAtual === "diario") container.innerHTML = htmlDiario();
	if (abaAtual === "progresso") container.innerHTML = htmlProgresso();
	if (abaAtual === "notificacoes") container.innerHTML = htmlNotificacoes();
	if (abaAtual === "exportar") container.innerHTML = htmlExportar();
}

// 1. ABA CADASTRO
function htmlCadastro() {
	return `
		<div class="card">
			<h2>Adicionar Pessoa</h2>
			<div class="linha-form">
				<input type="text" id="novo-nome-cadastro" class="flex" placeholder="Nome">
				<button class="btn-principal" onclick="adicionarPessoaCadastro()">Adicionar</button>
			</div>
		</div>
		<div class="card">
			<h2>Pessoas Cadastradas</h2>
			${estado.pessoas.map(p => `
				<div class="item-lista">
					<span><strong>${p.nome}</strong> ${p.id === estado.atualId ? '(em uso)' : ''}</span>
					<div class="linha-form">
						<button class="btn-secundario" onclick="selecionarPerfil('${p.id}')">Usar</button>
						<button class="btn-secundario btn-perigo" onclick="removerPessoa('${p.id}')">Remover</button>
					</div>
				</div>
			`).join("")}
		</div>
	`;
}

function adicionarPessoaCadastro() {
	const input = document.getElementById("novo-nome-cadastro");
	if (!input.value.trim()) return;
	estado.pessoas.push({ id: gerarId(), nome: input.value.trim() });
	salvarEstado();
	renderizarTudo();
}

function removerPessoa(id) {
	estado.pessoas = estado.pessoas.filter(p => p.id !== id);
	delete estado.registros[id];
	if (estado.atualId === id) estado.atualId = estado.pessoas[0]?.id || null;
	salvarEstado();
	renderizarTudo();
}

// 2. ABA DIA A DIA (ÁGUA, ALIMENTO, EXERCÍCIOS, ESTUDOS, PESO)
function htmlDiario() {
	const d = obterDia(dataSelecionada);
	const pctAgua = Math.min(100, Math.round((d.agua / estado.metaAgua) * 100));

	return `
		<div class="card linha-form">
			<strong>Data:</strong>
			<input type="date" value="${dataSelecionada}" onchange="dataSelecionada = this.value; renderizarTudo();">
		</div>

		<!-- ÁGUA -->
		<div class="card">
			<h2>💧 Água (${d.agua} / ${estado.metaAgua} ml)</h2>
			<div class="barra-fundo"><div class="barra-preenchida" style="width: ${pctAgua}%"></div></div>
			<div class="linha-form">
				<button class="btn-principal" onclick="alterarAgua(200)">+200 ml</button>
				<button class="btn-principal" onclick="alterarAgua(500)">+500 ml</button>
				<button class="btn-secundario" onclick="alterarAgua(-200)">-200 ml</button>
				<button class="btn-secundario" onclick="alterarAgua(0)">Zerar</button>
				<span>Meta (ml):</span>
				<input type="number" class="curto" value="${estado.metaAgua}" onchange="estado.metaAgua = Number(this.value) || 2000; salvarEstado(); renderizarTudo();">
			</div>
		</div>

		<!-- ALIMENTAÇÃO -->
		${renderizarBlocoLista("🍽️ Alimentação", "alimentos", d.alimentos, "Refeição / Alimento", "kcal (opcional)", "kcal")}

		<!-- EXERCÍCIOS -->
		${renderizarBlocoLista("🏃 Tempo de Exercícios", "exercicios", d.exercicios, "Atividade (ex: Esteira)", "Minutos", "min")}

		<!-- ESTUDOS -->
		${renderizarBlocoLista("📚 Estudos", "estudos", d.estudos, "Matéria / Conteúdo", "Minutos", "min")}

		<!-- PESO -->
		<div class="card">
			<h2>⚖️ Peso do Dia</h2>
			<div class="linha-form">
				<input type="number" step="0.1" id="input-peso" class="curto" placeholder="kg" value="${d.peso ?? ''}">
				<button class="btn-principal" onclick="salvarPeso()">${d.peso ? 'Editar Peso' : 'Adicionar Peso'}</button>
			</div>
		</div>
	`;
}

function renderizarBlocoLista(titulo, tipo, lista, placeNome, placeValor, unidade) {
	const linhas = lista.map(item => {
		if (itemEmEdicao === item.id) {
			return `
				<div class="item-lista">
					<input type="text" id="edit-nome-${item.id}" class="flex" value="${item.nome}">
					<input type="number" id="edit-valor-${item.id}" class="curto" value="${item.valor}">
					<button class="btn-principal" onclick="salvarEdicaoItem('${tipo}', '${item.id}')">Salvar</button>
				</div>
			`;
		}
		return `
			<div class="item-lista">
				<span>${item.nome} ${item.valor ? `<strong>(${item.valor} ${unidade})</strong>` : ''}</span>
				<div class="linha-form">
					<button class="btn-secundario" onclick="itemEmEdicao = '${item.id}'; renderizarTudo();">Editar</button>
					<button class="btn-secundario btn-perigo" onclick="removerItem('${tipo}', '${item.id}')">✕</button>
				</div>
			</div>
		`;
	}).join("");

	return `
		<div class="card">
			<h2>${titulo}</h2>
			${linhas}
			<div class="linha-form" style="margin-top: 10px;">
				<input type="text" id="novo-nome-${tipo}" class="flex" placeholder="${placeNome}">
				<input type="number" id="novo-valor-${tipo}" class="curto" placeholder="${placeValor}">
				<button class="btn-principal" onclick="adicionarItem('${tipo}')">Adicionar</button>
			</div>
		</div>
	`;
}

function alterarAgua(valor) {
	const d = obterDia(dataSelecionada);
	d.agua = valor === 0 ? 0 : Math.max(0, d.agua + valor);
	salvarEstado();
	renderizarTudo();
}

function adicionarItem(tipo) {
	const nome = document.getElementById(`novo-nome-${tipo}`).value.trim();
	const valor = Number(document.getElementById(`novo-valor-${tipo}`).value) || 0;
	if (!nome) return;

	obterDia(dataSelecionada)[tipo].push({ id: gerarId(), nome, valor });
	salvarEstado();
	renderizarTudo();
}

function salvarEdicaoItem(tipo, id) {
	const nome = document.getElementById(`edit-nome-${id}`).value.trim();
	const valor = Number(document.getElementById(`edit-valor-${id}`).value) || 0;
	if (!nome) return;

	const item = obterDia(dataSelecionada)[tipo].find(i => i.id === id);
	if (item) {
		item.nome = nome;
		item.valor = valor;
	}
	itemEmEdicao = null;
	salvarEstado();
	renderizarTudo();
}

function removerItem(tipo, id) {
	const d = obterDia(dataSelecionada);
	d[tipo] = d[tipo].filter(i => i.id !== id);
	salvarEstado();
	renderizarTudo();
}

function salvarPeso() {
	const val = parseFloat(document.getElementById("input-peso").value);
	obterDia(dataSelecionada).peso = isNaN(val) ? null : val;
	salvarEstado();
	renderizarTudo();
	mostrarToast("Peso salvo com sucesso!");
}

// 3. ABA PROGRESSO MENSAL
function calcularEstatisticasMes(mes) {
	const [ano, m] = mes.split("-").map(Number);
	const totalDias = new Date(ano, m, 0).getDate();
	const diasLista = [];

	let totalAgua = 0, totalExercicio = 0, totalEstudo = 0;
	let diasAguaOk = 0, diasAlimentoOk = 0, diasExercicioOk = 0, diasEstudoOk = 0, diasTudoOk = 0;
	const pesos = [];

	for (let i = 1; i <= totalDias; i++) {
		const dataStr = `${mes}-${String(i).padStart(2, "0")}`;
		const d = obterDia(dataStr);
		diasLista.push({ data: dataStr, dados: d });

		totalAgua += d.agua;
		const minEx = d.exercicios.reduce((acc, x) => acc + x.valor, 0);
		const minSt = d.estudos.reduce((acc, x) => acc + x.valor, 0);
		totalExercicio += minEx;
		totalEstudo += minSt;

		const wOk = d.agua >= estado.metaAgua;
		const fOk = d.alimentos.length > 0;
		const eOk = d.exercicios.length > 0;
		const sOk = d.estudos.length > 0;

		if (wOk) diasAguaOk++;
		if (fOk) diasAlimentoOk++;
		if (eOk) diasExercicioOk++;
		if (sOk) diasEstudoOk++;
		if (wOk && fOk && eOk && sOk) diasTudoOk++;

		if (d.peso !== null) pesos.push(d.peso);
	}

	return {
		totalDias, diasLista, totalAgua, totalExercicio, totalEstudo,
		diasAguaOk, diasAlimentoOk, diasExercicioOk, diasEstudoOk, diasTudoOk,
		pesoInicial: pesos[0] ?? "-",
		pesoFinal: pesos[pesos.length - 1] ?? "-"
	};
}

function htmlProgresso() {
	const st = calcularEstatisticasMes(mesSelecionado);

	return `
		<div class="card linha-form">
			<strong>Mês de Análise:</strong>
			<input type="month" value="${mesSelecionado}" onchange="mesSelecionado = this.value; renderizarTudo();">
		</div>

		<div class="card">
			<h2>Resumo do Mês</h2>
			<div class="grid-stats">
				<div class="stat-box"><b>${st.diasTudoOk}</b>dias com tudo feito</div>
				<div class="stat-box"><b>${(st.totalAgua / 1000).toFixed(1)} L</b>água no mês</div>
				<div class="stat-box"><b>${st.totalExercicio} min</b>de exercícios</div>
				<div class="stat-box"><b>${st.totalEstudo} min</b>de estudos</div>
				<div class="stat-box"><b>${st.pesoInicial} → ${st.pesoFinal}</b>peso (kg)</div>
			</div>
		</div>

		<div class="card">
			<h2>Metas Cumpridas no Mês</h2>
			<p>💧 Água: ${st.diasAguaOk}/${st.totalDias} dias</p>
			<p>🍽️ Alimentação: ${st.diasAlimentoOk}/${st.totalDias} dias</p>
			<p>🏃 Exercícios: ${st.diasExercicioOk}/${st.totalDias} dias</p>
			<p>📚 Estudos: ${st.diasEstudoOk}/${st.totalDias} dias</p>
		</div>
	`;
}

// 4. ABA NOTIFICAÇÕES (ÁGUA > ALIMENTO > EXERCÍCIOS > ESTUDOS)
function htmlNotificacoes() {
	const itens = [
		{ chave: "agua", label: "1. 💧 Água" },
		{ chave: "alimento", label: "2. 🍎 Alimento" },
		{ chave: "exercicio", label: "3. 🏃 Exercícios" },
		{ chave: "estudo", label: "4. 📚 Estudos" }
	];

	return `
		<div class="card">
			<h2>Notificações Programadas</h2>
			<p style="font-size: 13px; color: #62736a;">Ordem de prioridade: Água > Alimento > Exercícios > Estudos (mantém avisos ativos enquanto a aba estiver aberta).</p>
			${itens.map(i => `
				<div class="item-lista">
					<label>
						<input type="checkbox" ${estado.lembretes[i.chave].ativo ? 'checked' : ''}
							onchange="estado.lembretes['${i.chave}'].ativo = this.checked; salvarEstado();">
						<strong>${i.label}</strong>
					</label>
					<div class="linha-form">
						<span>a cada</span>
						<input type="number" class="curto" value="${estado.lembretes[i.chave].min}"
							onchange="estado.lembretes['${i.chave}'].min = Number(this.value) || 60; salvarEstado();">
						<span>min</span>
					</div>
				</div>
			`).join("")}
			<div class="linha-form" style="margin-top: 12px;">
				<button class="btn-principal" onclick="pedirPermissaoNotificacao()">Ativar Pop-up do Navegador</button>
				<button class="btn-secundario" onclick="mostrarToast('Teste de notificação funcionando! ✅')">Testar Aviso</button>
			</div>
		</div>
	`;
}

function pedirPermissaoNotificacao() {
	if ("Notification" in window) {
		Notification.requestPermission().then(res => {
			mostrarToast(res === "granted" ? "Pop-ups ativados!" : "Avisos exibidos na tela.");
		});
	}
}

function mostrarToast(msg) {
	const toast = document.getElementById("toast");
	toast.textContent = msg;
	toast.style.display = "block";
	setTimeout(() => toast.style.display = "none", 5000);

	if ("Notification" in window && Notification.permission === "granted") {
		new Notification("Saúde e Nutrição", { body: msg });
	}
}

// 5. ABA EXPORTAR PLANILHA MENSAL (.CSV)
function htmlExportar() {
	const st = calcularEstatisticasMes(mesSelecionado);

	const linhasTabela = st.diasLista.map(item => {
		const d = item.dados;
		const minEx = d.exercicios.reduce((acc, x) => acc + x.valor, 0);
		const minSt = d.estudos.reduce((acc, x) => acc + x.valor, 0);
		const tudoFeito = d.agua >= estado.metaAgua && d.alimentos.length && d.exercicios.length && d.estudos.length;

		return `
			<tr>
				<td>${item.data.split("-").reverse().join("/")}</td>
				<td>${d.agua} ml</td>
				<td>${d.alimentos.length} reg.</td>
				<td>${minEx} min</td>
				<td>${minSt} min</td>
				<td>${d.peso ?? "-"}</td>
				<td>${tudoFeito ? "✅" : "—"}</td>
			</tr>
		`;
	}).join("");

	return `
		<div class="card linha-form">
			<strong>Mês:</strong>
			<input type="month" value="${mesSelecionado}" onchange="mesSelecionado = this.value; renderizarTudo();">
			<button class="btn-principal" onclick="baixarPlanilhaCSV()">Baixar Planilha Mensal (.csv)</button>
		</div>
		<div class="card" style="overflow-x: auto;">
			<h2>Prévia do Mês</h2>
			<table>
				<thead>
					<tr><th>Data</th><th>Água</th><th>Alimentos</th><th>Exercício</th><th>Estudo</th><th>Peso</th><th>Tudo Feito</th></tr>
				</thead>
				<tbody>${linhasTabela}</tbody>
			</table>
		</div>
	`;
}

function baixarPlanilhaCSV() {
	const st = calcularEstatisticasMes(mesSelecionado);
	const p = pessoaAtual();

	let linhas = [
		["Paciente", p.nome],
		["Mês", mesSelecionado],
		[],
		["Data", "Água (ml)", "Alimentação", "Exercícios (min)", "Estudos (min)", "Peso (kg)", "Tudo Feito?"]
	];

	st.diasLista.forEach(item => {
		const d = item.dados;
		const minEx = d.exercicios.reduce((acc, x) => acc + x.valor, 0);
		const minSt = d.estudos.reduce((acc, x) => acc + x.valor, 0);
		const tudoFeito = (d.agua >= estado.metaAgua && d.alimentos.length && d.exercicios.length && d.estudos.length) ? "Sim" : "Não";

		linhas.push([
			item.data.split("-").reverse().join("/"),
			d.agua,
			d.alimentos.map(a => a.nome).join(" | "),
			minEx,
			minSt,
			d.peso ?? "",
			tudoFeito
		]);
	});

	linhas.push(
		[],
		["RESUMO DO MÊS"],
		["Água Total (L)", (st.totalAgua / 1000).toFixed(1)],
		["Exercícios Total (min)", st.totalExercicio],
		["Estudos Total (min)", st.totalEstudo],
		["Peso Inicial (kg)", st.pesoInicial],
		["Peso Final (kg)", st.pesoFinal],
		["Dias com Tudo Feito", `${st.diasTudoOk}/${st.totalDias}`]
	);

	const csvConteudo = "\ufeff" + linhas.map(l => l.join(";")).join("\n");
	const blob = new Blob([csvConteudo], { type: "text/csv;charset=utf-8;" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = `progresso-${p.nome.toLowerCase()}-${mesSelecionado}.csv`;
	link.click();
}

// Inicializa o sistema ao carregar a página
renderizarTudo();
