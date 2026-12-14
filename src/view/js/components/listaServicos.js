// Listagens de serviços (solicitações, contratações, atendimentos e histórico)
import { html, carregando, vazio } from "../utils/dom.js";
import { esc, data, idCurto, rotulo, preco, etiquetaStatus, classeStatus } from "../utils/formatar.js";
import * as servicoService from "../services/servicoService.js";
import { mapaDeNomes } from "../services/prestadorService.js";
import * as contratanteService from "../services/contratanteService.js";
import { abrirModal, confirmar } from "./modal.js";
import { seletorEstrelas } from "./estrelas.js";
import { toast, toastErro } from "./toast.js";

const TEXTO_ACAO = {
    prestador: { "Solicitado>Aceito": "Aceitar", "Solicitado>Cancelado": "Recusar", "Aceito>Em andamento": "Iniciar atendimento", "Em andamento>Concluído": "Concluir", "Aceito>Cancelado": "Cancelar", "Solicitado>Cancelado": "Recusar" },
    contratante: { "Solicitado>Cancelado": "Cancelar solicitação", "Aceito>Cancelado": "Cancelar contratação" }
};

// Quem é a outra parte do serviço. "nomes" é um mapa { _id: nomeExibicao } de prestadores ou de contratantes.
export function nomeDaParte(servico, papel, nomes = {}) {
    if (papel === "contratante") {
        return nomes[servico.prestadorId] ?? `Prestador #${idCurto(servico.prestadorId)}`;
    }

    return nomes[servico.contratanteId] ?? `Contratante #${idCurto(servico.contratanteId)}`;
}

// Nomes da outra parte: o contratante vê prestadores; o prestador vê os dados públicos dos contratantes
export async function nomesDasPartes(servicos, papel) {
    return papel === "contratante" ? await mapaDeNomes() : await contratanteService.mapaDeNomes(servicos);
}

export function botoesDeStatus(servico, papel) {
    return servicoService.transicoesPermitidas(servico, papel).map(destino => {
        const texto = TEXTO_ACAO[papel][`${servico.statusAtendimento}>${destino}`] ?? destino;
        const classe = destino === "Cancelado" ? "btn-perigo" : "btn-primario";
        return `<button class="btn btn-p ${classe}" data-status="${destino}">${texto}</button>`;
    }).join("");
}

export function podeAvaliar(servico, papel) {
    return papel === "contratante" && servico.statusAtendimento === "Concluído" && servico.feedback?.nota == null;
}

// Confirma e envia PUT /servicos/:id/status. Devolve o serviço atualizado ou null.
export async function mudarStatus(servico, destino) {
    const perigo = destino === "Cancelado";
    const confirmado = await confirmar(
        `Mudar para "${destino}"?`,
        `O serviço "${servico.titulo}" passará de "${servico.statusAtendimento}" para "${destino}".`,
        { textoConfirmar: perigo ? "Sim, cancelar" : "Confirmar", perigo }
    );

    if (!confirmado) {
        return null;
    }

    try {
        const atualizado = await servicoService.atualizarStatus(servico._id, destino);
        toast(`Status atualizado para "${destino}"`, "sucesso");
        return atualizado;
    } catch (erro) {
        toastErro(erro);
        return null;
    }
}

// Modal de avaliação: estrelas + comentário -> PUT /servicos/:id/feedback
export function abrirAvaliacao(servico, aoSalvar) {
    // Com avaliação já enviada, o mesmo formulário serve para editá-la
    const anterior = servico.feedback?.nota != null ? servico.feedback : null;
    let nota = 0;

    abrirModal({
        titulo: anterior ? "Editar avaliação" : "Avaliar serviço",
        conteudo: `
            <p class="texto-suave">Como foi o serviço <strong>${esc(servico.titulo)}</strong>?</p>
            <div id="nota-avaliacao" class="mt"></div>
            <div class="campo mt">
                <label for="texto-avaliacao">Comentário</label>
                <textarea id="texto-avaliacao" required placeholder="Descreva sua experiência com o serviço">${esc(anterior?.comentario?.texto ?? "")}</textarea>
            </div>
            <p class="form-erro" id="erro-avaliacao"></p>`,
        acoes: [
            { texto: "Voltar" },
            {
                texto: anterior ? "Salvar alterações" : "Enviar avaliação",
                classe: "btn-primario",
                aoClicar: async (modal) => {
                    const texto = modal.querySelector("#texto-avaliacao").value.trim();
                    const erro = modal.querySelector("#erro-avaliacao");

                    // Quem já apagou o comentário pode alterar só a nota
                    const textoOpcional = anterior && !anterior.comentario?.texto;

                    if (nota < 1 || (!texto && !textoOpcional)) {
                        erro.textContent = "Escolha uma nota de 1 a 5 e escreva um comentário.";
                        return false;
                    }

                    try {
                        const enviar = anterior ? servicoService.editarAvaliacao : servicoService.avaliarServico;
                        const atualizado = await enviar(servico._id, nota, texto);
                        toast(anterior ? "Avaliação atualizada." : "Avaliação enviada. Obrigado!", "sucesso");
                        aoSalvar?.(atualizado);
                    } catch (falha) {
                        erro.textContent = falha.message;
                        return false;
                    }
                }
            }
        ]
    });

    const seletor = document.querySelector("#nota-avaliacao");
    seletorEstrelas(seletor, valor => { nota = valor; });

    if (anterior) {
        seletor.querySelector(`[data-nota="${Math.round(anterior.nota)}"]`)?.click();
    }
}

function itemServico(servico, { papel, nomes, urlDetalhe }, indice) {
    return `
        <article class="item entrar" data-id="${servico._id}" style="animation-delay:${Math.min(indice, 8) * 40}ms">
            <div>
                <div class="linha">
                    <h3>${esc(servico.titulo)}</h3>
                    <span data-etiqueta>${etiquetaStatus(servico.statusAtendimento)}</span>
                </div>
                <div class="item-meta">
                    <span><i data-icone="usuario" data-tamanho="14"></i>${esc(nomeDaParte(servico, papel, nomes))}</span>
                    <span><i data-icone="etiqueta" data-tamanho="14"></i>${esc(servico.categoria?.nome)}</span>
                    <span><i data-icone="calendario" data-tamanho="14"></i>Enviada em ${data(servico.criadoEm)}</span>
                    <span><i data-icone="local" data-tamanho="14"></i>${rotulo("modalidadeAtendimento", servico.modalidadeAtendimento)}</span>
                    <span>${preco(servico.precificacao)}</span>
                </div>
            </div>
            <div class="item-acoes" data-acoes>${acoesDoItem(servico, papel, urlDetalhe)}</div>
        </article>`;
}

function acoesDoItem(servico, papel, urlDetalhe) {
    return `
        ${botoesDeStatus(servico, papel)}
        ${podeAvaliar(servico, papel) ? '<button class="btn btn-p btn-escuro" data-avaliar>Avaliar</button>' : ""}
        <a class="btn btn-p btn-contorno" href="${urlDetalhe}?id=${servico._id}">Detalhes</a>`;
}

export async function montarListaServicos(opcoes) {
    const { container, papel, perfilId, filtrar = () => true, urlDetalhe, vazioTitulo, vazioTexto, aoCarregar } = opcoes;
    let servicos = [];
    let nomes = {};

    carregando(container);

    try {
        // Na área do prestador, os serviços do catálogo (sem contratante) ficam em "Meus serviços"
        servicos = papel === "contratante"
            ? await servicoService.listarDoContratante(perfilId)
            : servicoService.somenteAtendimentos(await servicoService.listarDoPrestador(perfilId));
        nomes = await nomesDasPartes(servicos, papel);
    } catch (erro) {
        toastErro(erro);
    }

    function desenhar() {
        const lista = servicos.filter(filtrar);

        aoCarregar?.(servicos, lista);

        if (!lista.length) {
            return vazio(container, vazioTitulo, vazioTexto);
        }

        html(container, lista.map((s, i) => itemServico(s, { papel, nomes, urlDetalhe }, i)).join(""));
    }

    function atualizarItem(elemento, atualizado) {
        const indice = servicos.findIndex(s => s._id === atualizado._id);
        servicos[indice] = atualizado;

        // Transição visual: a etiqueta pulsa com a nova cor
        const etiqueta = elemento.querySelector("[data-etiqueta] .status");
        etiqueta.className = `status ${classeStatus(atualizado.statusAtendimento)} mudou`;
        etiqueta.textContent = atualizado.statusAtendimento;
        html(elemento.querySelector("[data-acoes]"), acoesDoItem(atualizado, papel, urlDetalhe));

        // Se o item não pertence mais a esta lista, ele sai suavemente
        if (!filtrar(atualizado)) {
            setTimeout(() => {
                elemento.classList.add("item-saindo");
                setTimeout(desenhar, 320);
            }, 900);
        }
    }

    container.addEventListener("click", async evento => {
        const elemento = evento.target.closest("[data-id]");
        const servico = servicos.find(s => s._id === elemento?.dataset.id);

        if (!servico) {
            return;
        }

        const botaoStatus = evento.target.closest("[data-status]");

        if (botaoStatus) {
            const atualizado = await mudarStatus(servico, botaoStatus.dataset.status);

            if (atualizado) {
                atualizarItem(elemento, atualizado);
            }
        }

        if (evento.target.closest("[data-avaliar]")) {
            abrirAvaliacao(servico, atualizado => atualizarItem(elemento, atualizado));
        }
    });

    desenhar();

    return { redesenhar: desenhar, definirFiltro(novo) { opcoes.filtrar = novo; } };
}
