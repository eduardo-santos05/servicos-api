// Funções de formatação e rótulos dos valores usados pela API

export function esc(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// precoBase vem em centavos
export function moeda(centavos, codigo = "BRL") {
    if (centavos === undefined || centavos === null || centavos === "") {
        return "—";
    }

    return (Number(centavos) / 100).toLocaleString("pt-BR", { style: "currency", currency: codigo || "BRL" });
}

export function data(valor) {
    return valor ? new Date(valor).toLocaleDateString("pt-BR") : "—";
}

export function dataHora(valor) {
    return valor ? new Date(valor).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}

export function iniciais(nome) {
    const partes = String(nome ?? "?").trim().split(/\s+/);
    return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes.at(-1)[0] : "")).toUpperCase() || "?";
}

export function idCurto(id) {
    return String(id ?? "").slice(-6).toUpperCase();
}

export function somenteDigitos(valor) {
    return String(valor ?? "").replace(/\D/g, "");
}

export function param(nome) {
    return new URLSearchParams(location.search).get(nome);
}

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const ROTULOS = {
    modalidadeAtendimento: { presencial: "Presencial", remoto: "Remoto", hibrido: "Híbrido" },
    modelo: { fixo: "Preço fixo", por_hora: "Por hora", por_m2: "Por m²", sob_orcamento: "Sob orçamento" },
    tipoServico: { pontual: "Pontual", recorrente: "Recorrente", projeto: "Projeto" },
    statusPublicacao: { rascunho: "Rascunho", ativo: "Ativo", pausado: "Pausado", arquivado: "Arquivado" },
    statusVerificacao: { pendente: "Pendente", em_analise: "Em análise", verificado: "Verificado", rejeitado: "Rejeitado" },
    tipoPessoa: { PF: "Pessoa física", PJ: "Pessoa jurídica" },
    perfis: { contratante: "Contratante", prestador: "Prestador", admin: "Administrador" }
};

export function rotulo(grupo, valor) {
    return ROTULOS[grupo]?.[valor] ?? valor ?? "—";
}

export function opcoes(grupo, selecionado) {
    return Object.entries(ROTULOS[grupo]).map(([valor, texto]) => `<option value="${valor}"${valor === selecionado ? " selected" : ""}>${texto}</option>`).join("");
}

export function preco(precificacao) {
    if (!precificacao) {
        return "—";
    }

    if (precificacao.modelo === "sob_orcamento" || precificacao.precoBase == null) {
        return rotulo("modelo", precificacao.modelo);
    }

    const sufixo = { por_hora: " / hora", por_m2: " / m²" }[precificacao.modelo] ?? "";
    return moeda(precificacao.precoBase, precificacao.moeda) + sufixo;
}

// Classe CSS para qualquer status (atendimento, publicação, verificação)
export function classeStatus(status) {
    return String(status ?? "neutro").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "_");
}

export function etiquetaStatus(status, grupo) {
    return `<span class="status ${classeStatus(status)}">${esc(grupo ? rotulo(grupo, status) : status)}</span>`;
}

export function cidadeEstado(endereco) {
    return endereco?.cidade ? `${endereco.cidade}${endereco.estado ? " - " + endereco.estado : ""}` : "Localização não informada";
}

// Endereço em uma linha: "Rua X, 123 - Apto 4, Bairro, Cidade/UF, CEP 00000-000"
export function enderecoEmLinha(e) {
    if (!e) {
        return "";
    }

    const rua = [e.logradouro, e.numero].filter(Boolean).join(", ");
    const ruaComplemento = e.complemento ? `${rua} - ${e.complemento}` : rua;
    const cidade = [e.cidade, e.estado].filter(Boolean).join("/");

    return [ruaComplemento, e.bairro, cidade, e.cep ? `CEP ${e.cep}` : ""].filter(Boolean).join(", ");
}
