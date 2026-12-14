// Detalhes de um serviço (Tela 11 para o contratante e Tela 16 para o prestador)
import { $, html } from "../utils/dom.js";
import { esc, dataHora, data, idCurto, rotulo, preco, etiquetaStatus, param } from "../utils/formatar.js";
import * as servicoService from "../services/servicoService.js";
import { rota } from "../config/api.js";
import { buscarContratante } from "../services/contratanteService.js";
import { urlPerfilPrestador } from "./cardPrestador.js";
import { nomeDaParte, nomesDasPartes, botoesDeStatus, podeAvaliar, mudarStatus, abrirAvaliacao } from "./listaServicos.js";
import { textoAvaliacao, dataAvaliacao } from "./avaliacao.js";
import { estrelas } from "./estrelas.js";
import { toastErro } from "./toast.js";

function linhaDoTempo(servico) {
    const historico = servico.historicoAtendimento ?? [];

    if (historico.length) {
        return historico.map((item, indice) => `
            <li class="${indice === historico.length - 1 ? "atual" : ""}">
                <strong>${esc(item.statusNovo)}</strong><br>
                <span class="texto-pequeno">${dataHora(item.criadoEm)} · ${esc(item.alteradoPor?.nome || (item.papel === "sistema" ? "Sistema" : item.papel))}</span>
                ${item.justificativa ? `<p class="texto-pequeno">Justificativa administrativa: ${esc(item.justificativa)}</p>` : ""}
            </li>`).join("");
    }

    const passos = ["Solicitado", "Aceito", "Em andamento", "Concluído"];
    const posicao = servico.statusAtendimento === "Cancelado" ? 1 : passos.indexOf(servico.statusAtendimento);
    const etapas = servico.statusAtendimento === "Cancelado" ? ["Solicitado", "Cancelado"] : passos;

    return etapas.map((passo, i) => `<li class="${i > posicao ? "futuro" : ""}"><strong>${passo}</strong><br><span class="texto-pequeno">${i === 0 ? dataHora(servico.criadoEm) : i === posicao ? dataHora(servico.atualizadoEm) : i < posicao ? "Etapa concluída" : "Aguardando"}</span></li>`).join("");
}

export async function montarDetalhe({ papel }) {
    const id = param("id");
    let servico;
    let nomes = {};
    let contratante = null;

    try {
        servico = await servicoService.buscarServico(id);
        nomes = await nomesDasPartes([servico], papel);

        // GET /contratantes/:id devolve somente os dados públicos do contratante
        if (papel === "prestador" && servico.contratanteId) {
            contratante = await buscarContratante(servico.contratanteId);
        }
    } catch (erro) {
        toastErro(erro);
        $("#d-titulo").textContent = "Serviço não encontrado";
        return;
    }

    function desenhar(animar = false) {
        $("#d-titulo").textContent = servico.titulo;
        html($("#d-status"), etiquetaStatus(servico.statusAtendimento));

        if (animar) {
            $("#d-status .status").classList.add("mudou");
        }

        $("#d-descricao").textContent = servico.descricao;

        html($("#d-info"), `
            <div><dt>Categoria</dt><dd>${esc(servico.categoria?.nome)}</dd></div>
            <div><dt>Tipo de serviço</dt><dd>${rotulo("tipoServico", servico.tipoServico)}</dd></div>
            <div><dt>Modalidade de atendimento</dt><dd>${rotulo("modalidadeAtendimento", servico.modalidadeAtendimento)}</dd></div>
            <div><dt>Precificação</dt><dd>${rotulo("modelo", servico.precificacao?.modelo)} · ${preco(servico.precificacao)}</dd></div>
            <div><dt>Duração estimada</dt><dd>${servico.precificacao?.duracaoEstimadaMinutos ? servico.precificacao.duracaoEstimadaMinutos + " min" : "—"}</dd></div>
            <div><dt>Local de realização</dt><dd>${servico.modalidadeAtendimento === "remoto" ? "Remoto" : esc(servico.localAtendimento || "A combinar")}</dd></div>
            <div><dt>Data ou período desejado</dt><dd>${esc(servico.periodoDesejado || "A combinar")}</dd></div>
            <div><dt>Data da solicitação</dt><dd>${data(servico.criadoEm)}</dd></div>
            <div><dt>Código</dt><dd>#${idCurto(servico._id)}</dd></div>
            <div><dt>Tags</dt><dd>${(servico.tags ?? []).map(t => `<span class="etiqueta neutra">${esc(t)}</span>`).join(" ") || "—"}</dd></div>`);

        const nome = nomeDaParte(servico, papel, nomes);

        html($("#d-parte"), papel === "contratante"
            ? `<strong>${esc(nome)}</strong><p class="texto-pequeno">Prestador responsável</p>
               <a class="btn btn-p btn-contorno mt" href="${urlPerfilPrestador(servico.prestadorId)}">Ver perfil público</a>`
            : `<strong>${esc(nome)}</strong>
               ${contratante ? `<p class="texto-pequeno">${rotulo("tipoPessoa", contratante.tipoPessoa)} · ${contratante.metricas?.contratacoesConcluidas ?? 0} contratações concluídas</p>` : ""}
               <p class="texto-pequeno">São exibidos somente os dados públicos do contratante. O contato é combinado após o aceite.</p>`);

        // Atalho para registrar uma denúncia sobre este serviço (POST /denuncias)
        const urlDenuncia = rota(`pages/conta/denuncias.html?servico=${servico._id}&denunciado=${encodeURIComponent(nome)}`);
        $("#d-parte").insertAdjacentHTML("beforeend", `<p class="mt"><a class="texto-pequeno" href="${urlDenuncia}">Denunciar um problema neste serviço</a></p>`);

        html($("#d-historico"), linhaDoTempo(servico));

        html($("#d-avaliacao"), servico.feedback?.nota != null
            ? `${estrelas(servico.feedback.nota)}<p class="texto-suave mt">${textoAvaliacao(servico.feedback)}</p><p class="texto-pequeno">${dataAvaliacao(servico.feedback)}</p>`
            : '<p class="texto-pequeno">Este serviço ainda não foi avaliado.</p>');

        const acoes = botoesDeStatus(servico, papel) + (podeAvaliar(servico, papel) ? '<button class="btn btn-p btn-escuro" data-avaliar>Avaliar serviço</button>' : "");

        html($("#d-acoes"), acoes || '<p class="texto-pequeno">Não há ações disponíveis para o status atual.</p>');
    }

    $("#d-acoes").addEventListener("click", async evento => {
        const botao = evento.target.closest("[data-status]");

        if (botao) {
            const atualizado = await mudarStatus(servico, botao.dataset.status);

            if (atualizado) {
                servico = atualizado;
                desenhar(true);
            }
        }

        if (evento.target.closest("[data-avaliar]")) {
            abrirAvaliacao(servico, atualizado => {
                servico = atualizado;
                desenhar();
            });
        }
    });

    desenhar();
}
