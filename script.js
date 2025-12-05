const equipe = {
    A: [
        { nome: "Diogo", empresa: "VMIS", area: "Protheus" },
        { nome: "Gilberto", empresa: "VMIS", area: "Protheus" },
        { nome: "Sofia", empresa: "VMIM", area: "CRM" }
    ],
    B: [

        { nome: "Davi", empresa: "VMIS", area: "Protheus" },
        { nome: "Leonardo", empresa: "Alfamed", area: "Protheus" },
        { nome: "Arthur", empresa: "VMIS", area: "Dados" }

    ]
};

let estadoEscala = {};

// =========================
// Gera dias úteis entre datas
// =========================
function gerarDiasPeriodo(inicio, fim) {
    const dias = [];
    const dtInicio = new Date(inicio + "T00:00:00");
    const dtFim = new Date(fim + "T00:00:00");

    for (let dt = new Date(dtInicio); dt <= dtFim; dt.setDate(dt.getDate() + 1)) {
        const diaSemana = dt.getDay();
        if (diaSemana !== 0 && diaSemana !== 6) { // ignora sábado e domingo
            dias.push(new Date(dt)); // cria cópia da data
        }
    }
    return dias;
}

// =========================
// Retorna grupo In Loco do dia (alternância diária)
// =========================
function grupoInLoco(idxDiaUtil, pontoPartida) {
    const pattern = pontoPartida === 'A' ? ['A', 'B', 'A', 'B', 'A'] : ['B', 'A', 'B', 'A', 'B'];
    return pattern[idxDiaUtil % 5];
}

// =========================
// Gera escala do período
// =========================
function gerarEscala() {
    const inicio = document.getElementById("dataInicio").value;
    const fim = document.getElementById("dataFim").value;
    if (!inicio || !fim) return alert("Selecione um período!");

    const dias = gerarDiasPeriodo(inicio, fim);
    const calendario = document.getElementById("calendario");
    calendario.innerHTML = "";
    estadoEscala = {};

    const pontoBase = 'A'; // Semana do dia 01/12 → Grupo A começa In Loco
    const dataBase = new Date("2025-12-01T00:00:00"); // referência da semana base

    dias.forEach(d => {
        // Índice do dia útil desde a base
        let idxDiaUtil = 0;
        let dt = new Date(dataBase);
        while (dt < d) {
            const day = dt.getDay();
            if (day !== 0 && day !== 6) idxDiaUtil++;
            dt.setDate(dt.getDate() + 1);
        }

        // Calcula semanas completas desde a base
        const semanas = Math.floor(idxDiaUtil / 5);
        // Se a semana for ímpar, inverte o ponto de partida
        const pontoPartida = semanas % 2 === 0 ? pontoBase : (pontoBase === 'A' ? 'B' : 'A');

        const grupoIn = grupoInLoco(idxDiaUtil % 5, pontoPartida);
        const grupoHome = grupoIn === 'A' ? 'B' : 'A';

        const key = d.toISOString().slice(0,10);
        estadoEscala[key] = {
            inLoco: [...equipe[grupoIn]],
            home: [...equipe[grupoHome]]
        };

        calendario.appendChild(criarDiaCard(d, key));
    });
}
// =========================
// Cria DOM do dia
// =========================
function criarDiaCard(data, key) {
    const diaDiv = document.createElement("div");
    diaDiv.className = "dia";
    diaDiv.id = key;

    // Mapeamento do dia da semana
    const diasSemana = ["Domingo", "Segunda-Feira", "Terça-Feira", "Quarta-Feira", "Quinta-Feira", "Sexta-Feira", "Sábado"];
    const diaSemana = diasSemana[data.getDay()];

    const titulo = document.createElement("div");
    titulo.className = "titulo-dia";
    titulo.textContent = `${diaSemana} ${data.toLocaleDateString('pt-BR')}`; // Ex.: "Segunda-Feira 01/12/2025"
    diaDiv.appendChild(titulo);

    ["inLoco", "home"].forEach(tipo => {
        const secao = document.createElement("div");
        secao.className = "secao";
        secao.id = key + "_" + tipo;
        secao.dataset.tipo = tipo;
        secao.dataset.key = key;
        secao.addEventListener("dragover", e => e.preventDefault());
        secao.addEventListener("drop", receberCard);

        const tituloSecao = document.createElement("p");
        tituloSecao.innerHTML = tipo === "inLoco" ? "<b>In Loco</b>" : "<b>Home Office</b>";
        secao.appendChild(tituloSecao);

        estadoEscala[key][tipo].forEach(p => {
            const card = document.createElement("div");
            const grupoClass = equipe.A.some(e => e.nome === p.nome) ? 'A' : 'B';
            card.className = `card grupo${grupoClass}`;
            card.draggable = true;
            card.dataset.nome = p.nome;
            card.dataset.area = p.area;
            card.dataset.tipo = tipo;
            card.dataset.key = key;
            card.innerHTML = `<b>${p.nome}</b><br>${p.empresa}<br>Área: ${p.area}`;
            card.addEventListener("dragstart", arrastarCard);
            secao.appendChild(card);
        });

        diaDiv.appendChild(secao);
    });

    validarDia(key, diaDiv);
    return diaDiv;
}

// =========================
// Drag & Drop
// =========================
let cardAtual = null;
function arrastarCard(e) {
    cardAtual = e.target;
}

function receberCard(e) {
    const secao = e.currentTarget;
    const keySecao = secao.dataset.key; // dia da seção alvo
    const tipo = secao.dataset.tipo;

    // só permite mover se o card pertence ao mesmo dia
    if (cardAtual.dataset.key !== keySecao) {
        alert("Você só pode mover o card dentro do mesmo dia!");
        return;
    }

    const tipoAntigo = cardAtual.dataset.tipo;
    // Remove do tipo antigo
    estadoEscala[keySecao][tipoAntigo] = estadoEscala[keySecao][tipoAntigo].filter(p => p.nome !== cardAtual.dataset.nome);
    // Adiciona no novo tipo
    estadoEscala[keySecao][tipo].push({
        nome: cardAtual.dataset.nome,
        empresa: cardAtual.innerHTML.split("<br>")[1],
        area: cardAtual.dataset.area
    });

    cardAtual.dataset.tipo = tipo;
    secao.appendChild(cardAtual);

    validarDia(keySecao, document.getElementById(keySecao));
}


// =========================
// Valida regras do dia
// =========================
function validarDia(key, diaDiv) {
    const inLoco = estadoEscala[key].inLoco;
    const countProtheus = inLoco.filter(p => p.area === "Protheus").length;
    const hasCRMorDados = inLoco.some(p => p.area === "CRM" || p.area === "Dados");

    if (countProtheus < Math.ceil(equipe.A.length / 2) || !hasCRMorDados) {
        diaDiv.classList.add("erro");
    } else {
        diaDiv.classList.remove("erro");
    }
}
// =========================
// Auxiliar: Indice dia útil
// =========================
function indiceDiaUtil(data, dataBase) {
    let count = 0;
    let dt = new Date(dataBase);
    while (dt < data) {
        const day = dt.getDay();
        if (day !== 0 && day !== 6) count++; // conta apenas dias úteis
        dt.setDate(dt.getDate() + 1);
    }
    return count;
}
// =========================
// Semanas de base
// =========================
function semanasDesdeBase(data, dataBase) {
    let countDiasUteis = 0;
    let dt = new Date(dataBase);
    while (dt < data) {
        const day = dt.getDay();
        if (day !== 0 && day !== 6) countDiasUteis++;
        dt.setDate(dt.getDate() + 1);
    }
    return Math.floor(countDiasUteis / 5); // cada semana útil tem 5 dias
}
