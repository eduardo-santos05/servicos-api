// Administração de atendimentos  ->  GET /atendimentos, PUT /atendimentos/:id/status
import { iniciarPainel } from "../../components/painel.js";
import { get, put } from "../../repositories/httpClient.js";
import { esc, dataHora, idCurto, rotulo, preco, etiquetaStatus, classeStatus } from "../../utils/formatar.js";
import { $, html, vazio, carregando, avatar } from "../../utils/dom.js";
import { icone } from "../../utils/icones.js";
import { abrirModal } from "../../components/modal.js";
import { toast } from "../../components/toast.js";

await iniciarPainel({ area: "admin", pagina: "atendimentos", titulo: "Atendimentos" });

const STATUS = ["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"];
// A API recusa qualquer alteração em atendimentos finalizados
const FINALIZADOS = ["Concluído", "Cancelado"];
// Limites da justificativa (iguais aos da API e do Model)
const MIN_JUSTIFICATIVA = 10;
const MAX_JUSTIFICATIVA = 500;

const lista = $("#lista");
const abas = $("#filtro-status");
const campoTexto = $("#texto");
const contagem = $("#contagem");

let atendimentos = [];
let statusAtual = "";

const normalizar = texto => String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const nomePrestador = a => a.prestadorId?.nomeExibicao || "Não identificado";
const nomeContratante = a => a.contratanteId?.nomeExibicao || "Não identificado";
const papelDe = papel => papel === "sistema" ? "Sistema" : rotulo("perfis", papel);

function correspondeAoTexto(a, busca) {
    if (!busca) {
        return true;
    }

    const alvo = [a.titulo, a.categoria?.nome, nomePrestador(a), nomeContratante(a), a._id, idCurto(a._id)].map(normalizar).join(" ");
    return busca.split(/\s+/).every(parte => alvo.includes(parte));
}

function desenharAbas(visiveis) {
    const contar = status => visiveis.filter(a => !status || a.statusAtendimento === status).length;

    abas.innerHTML = ["", ...STATUS].map(status => `
        <button type="button" class="aba${status === statusAtual ? " ativa" : ""}" role="tab" aria-selected="${status === statusAtual}" data-filtro="${esc(status)}">
            ${status || "Todos"}<span class="aba-contador">${contar(status)}</span>
        </button>`).join("");
}

function historico(a) {
    const itens = a.historicoAtendimento ?? [];

    if (!itens.length) {
        return `<p class="atendimento-sem-historico">${icone("relogio", 15)}Nenhuma alteração registrada.</p>`;
    }

    return `
        <details class="historico-atendimento">
            <summary>Histórico de alterações <span class="etiqueta neutra">${itens.length}</span></summary>
            <ol class="linha-tempo">
                ${itens.map(h => `
                    <li>
                        <div class="historico-troca">
                            ${h.statusAnterior ? etiquetaStatus(h.statusAnterior) : '<span class="etiqueta neutra">Início</span>'}
                            ${icone("seta", 14)}
                            ${etiquetaStatus(h.statusNovo)}
                        </div>
                        <span class="texto-pequeno">${esc(h.alteradoPor?.nome || papelDe(h.papel))} · ${esc(papelDe(h.papel))} · ${esc(dataHora(h.criadoEm))}</span>
                        ${h.justificativa ? `<blockquote class="historico-justificativa">${esc(h.justificativa)}</blockquote>` : ""}
                    </li>`).join("")}
            </ol>
        </details>`;
}

function parte(rotuloParte, nome) {
    return `
        <div class="atendimento-parte">
            ${avatar(nome, null, "p")}
            <div><small>${rotuloParte}</small><strong>${esc(nome)}</strong></div>
        </div>`;
}

function cartao(a) {
    const finalizado = FINALIZADOS.includes(a.statusAtendimento);

    return `
        <article class="atendimento entrar" data-id="${esc(a._id)}" data-status="${classeStatus(a.statusAtendimento)}">
            <div class="atendimento-topo">
                <div class="atendimento-titulo">
                    <h3>${esc(a.titulo)}</h3>
                    ${etiquetaStatus(a.statusAtendimento)}
                </div>
                ${finalizado
                    ? `<span class="atendimento-trava" title="Atendimentos finalizados não podem ser alterados">${icone("cadeado", 15)}Finalizado</span>`
                    : `<button type="button" class="btn btn-p btn-contorno" data-intervir>${icone("escudo", 16)}Intervir</button>`}
            </div>

            <div class="item-meta">
                <span>${icone("etiqueta", 14)}${esc(a.categoria?.nome || "Categoria não informada")}</span>
                <span>${icone("local", 14)}${esc(rotulo("modalidadeAtendimento", a.modalidadeAtendimento))}</span>
                <span>${esc(preco(a.precificacao))}</span>
                <span title="Última atualização">${icone("relogio", 14)}${esc(dataHora(a.atualizadoEm ?? a.criadoEm))}</span>
                <span class="atendimento-codigo" title="${esc(a._id)}">#${esc(idCurto(a._id))}</span>
            </div>

            <div class="atendimento-partes">
                ${parte("Prestador", nomePrestador(a))}
                ${parte("Contratante", nomeContratante(a))}
            </div>

            ${historico(a)}
        </article>`;
}

function desenhar() {
    const busca = normalizar(campoTexto.value).trim();
    const doTexto = atendimentos.filter(a => correspondeAoTexto(a, busca));
    const visiveis = doTexto.filter(a => !statusAtual || a.statusAtendimento === statusAtual);

    desenharAbas(doTexto);
    contagem.classList.toggle("oculto", !atendimentos.length);
    contagem.textContent = visiveis.length === atendimentos.length
        ? `${visiveis.length} ${visiveis.length === 1 ? "atendimento" : "atendimentos"}`
        : `${visiveis.length} de ${atendimentos.length} atendimentos`;

    if (!atendimentos.length) {
        return vazio(lista, "Nenhum atendimento registrado", "As contratações feitas na plataforma aparecem aqui.", "prancheta");
    }

    if (!visiveis.length) {
        return vazio(lista, "Nenhum atendimento encontrado", "Ajuste a pesquisa ou escolha outro status.", "busca");
    }

    html(lista, visiveis.map(cartao).join(""));
}

async function carregar({ primeira = false } = {}) {
    if (primeira) {
        carregando(lista, "Carregando atendimentos...");
    }

    try {
        atendimentos = await get("/atendimentos");
        desenhar();
    } catch (erro) {
        contagem.classList.add("oculto");
        html(lista, `
            <div class="aviso alerta">${icone("bandeira", 18)}<span>${esc(erro.message)}</span>
                <button type="button" class="btn btn-p btn-contorno" data-recarregar>Tentar novamente</button>
            </div>`);
    }
}

function abrirIntervencao(a) {
    abrirModal({
        titulo: "Intervir no atendimento",
        conteudo: `
            <div class="coluna">
                <div class="aviso">${icone("escudo", 18)}<span>A intervenção é registrada no histórico, com o seu nome e a justificativa. Use apenas em casos excepcionais.</span></div>
                <div>
                    <strong>${esc(a.titulo)}</strong>
                    <div class="linha status-atual"><span class="texto-pequeno">Status atual</span>${etiquetaStatus(a.statusAtendimento)}</div>
                </div>
                <div class="campo">
                    <label for="int-status">Novo status</label>
                    <select id="int-status" required>
                        ${STATUS.filter(s => s !== a.statusAtendimento).map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}
                    </select>
                </div>
                <div class="campo">
                    <label for="int-justificativa">Justificativa</label>
                    <textarea id="int-justificativa" required maxlength="${MAX_JUSTIFICATIVA}" aria-describedby="int-ajuda" placeholder="Explique o motivo da intervenção."></textarea>
                    <small id="int-ajuda" class="linha entre"><span>Mínimo de ${MIN_JUSTIFICATIVA} caracteres.</span><span><span id="int-contador">0</span>/${MAX_JUSTIFICATIVA}</span></small>
                </div>
                <p class="form-erro" id="int-erro" role="alert"></p>
            </div>`,
        acoes: [
            { texto: "Cancelar" },
            {
                texto: "Registrar intervenção",
                classe: "btn-primario",
                aoClicar: async (modal, botao) => {
                    const campo = modal.querySelector("#int-justificativa");
                    const erro = modal.querySelector("#int-erro");
                    const justificativa = campo.value.trim();

                    if (justificativa.length < MIN_JUSTIFICATIVA) {
                        erro.textContent = `Descreva o motivo com pelo menos ${MIN_JUSTIFICATIVA} caracteres.`;
                        campo.classList.add("entrada-invalida");
                        campo.focus();
                        return false;
                    }

                    erro.textContent = "";
                    botao.disabled = true;

                    try {
                        await put(`/atendimentos/${a._id}/status`, { statusAtendimento: modal.querySelector("#int-status").value, justificativa });
                    } catch (falha) {
                        erro.textContent = falha.message;
                        botao.disabled = false;
                        return false;
                    }

                    toast("Intervenção registrada no histórico do atendimento.", "sucesso");
                    await carregar();
                    $(`[data-id="${CSS.escape(a._id)}"] .status`, lista)?.classList.add("mudou");
                }
            }
        ]
    });

    // Contador de caracteres e limpeza do aviso de erro ao digitar
    const modal = document.querySelector(".modal-fundo");
    const campo = modal.querySelector("#int-justificativa");

    campo.addEventListener("input", () => {
        modal.querySelector("#int-contador").textContent = campo.value.length;
        campo.classList.remove("entrada-invalida");
        modal.querySelector("#int-erro").textContent = "";
    });
}

lista.addEventListener("click", evento => {
    if (evento.target.closest("[data-recarregar]")) {
        return carregar({ primeira: true });
    }

    const id = evento.target.closest("[data-intervir]") && evento.target.closest("[data-id]")?.dataset.id;
    const atendimento = atendimentos.find(a => a._id === id);

    if (atendimento) {
        abrirIntervencao(atendimento);
    }
});

abas.addEventListener("click", evento => {
    const botao = evento.target.closest("[data-filtro]");

    if (botao) {
        statusAtual = botao.dataset.filtro;
        desenhar();
        $(`[data-filtro="${CSS.escape(statusAtual)}"]`, abas)?.focus();
    }
});

let espera;

$("#form-filtros").addEventListener("submit", evento => evento.preventDefault());
campoTexto.addEventListener("input", () => {
    clearTimeout(espera);
    espera = setTimeout(desenhar, 150);
});

await carregar({ primeira: true });
