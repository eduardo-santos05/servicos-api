// Tela 12: avaliações do contratante  ->  PUT /servicos/:id/feedback
import { $, html, vazio } from "../../utils/dom.js";
import { esc, data } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { estrelas } from "../../components/estrelas.js";
import { podeEditarAvaliacao, dataAvaliacao, textoAvaliacao } from "../../components/avaliacao.js";
import { confirmar } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import { abrirAvaliacao, podeAvaliar, nomeDaParte } from "../../components/listaServicos.js";
import * as contratanteService from "../../services/contratanteService.js";
import * as servicoService from "../../services/servicoService.js";
import { mapaDeNomes } from "../../services/prestadorService.js";

await iniciarPainel({ area: "contratante", pagina: "avaliacoes", titulo: "Avaliações" });

const perfil = await contratanteService.buscarMeuPerfil();
const nomes = await mapaDeNomes();
let servicos = await servicoService.listarDoContratante(perfil?._id);

function desenhar() {
    const pendentes = servicos.filter(s => podeAvaliar(s, "contratante"));
    const realizadas = servicoService.avaliados(servicos);

    if (pendentes.length) {
        html($("#pendentes"), pendentes.map(s => `
            <article class="item entrar" data-id="${s._id}">
                <div>
                    <h3>${esc(s.titulo)}</h3>
                    <div class="item-meta"><span>${esc(nomeDaParte(s, "contratante", nomes))}</span><span>Concluído em ${data(s.atualizadoEm)}</span></div>
                </div>
                <div class="item-acoes"><button class="btn btn-p btn-primario" data-avaliar><i data-icone="estrela" data-tamanho="14"></i> Avaliar</button></div>
            </article>`).join(""));
    } else {
        // "Tudo em dia" só faz sentido se já houve avaliação; sem nenhuma, ainda não há o que avaliar
        if (realizadas.length) {
            vazio($("#pendentes"), "Tudo em dia", "Você já avaliou todos os serviços concluídos.", "check");
        } else {
            vazio($("#pendentes"), "Nenhum serviço para avaliar", "Os serviços concluídos aparecerão aqui para você avaliar.", "maleta");
        }
    }

    if (realizadas.length) {
        html($("#realizadas"), realizadas.map(s => `
            <article class="item entrar" data-id="${s._id}">
                <div>
                    <div class="linha"><h3>${esc(s.titulo)}</h3>${estrelas(s.feedback.nota)}</div>
                    <p class="texto-suave" style="margin-top:6px">${textoAvaliacao(s.feedback)}</p>
                    <div class="item-meta"><span>${esc(nomeDaParte(s, "contratante", nomes))}</span><span>Avaliado em ${dataAvaliacao(s.feedback)}</span></div>
                </div>
                ${podeEditarAvaliacao(s.feedback) ? `<div class="item-acoes">
                    <button class="btn btn-p btn-contorno" data-editar>Editar</button>
                    ${s.feedback.comentario?.texto ? '<button class="btn btn-p btn-perigo" data-apagar><i data-icone="lixeira" data-tamanho="14"></i> Apagar comentário</button>' : ""}
                </div>` : ""}
            </article>`).join(""));
    } else {
        vazio($("#realizadas"), "Nenhuma avaliação realizada", "Suas avaliações aparecem aqui.", "estrela");
    }
}

$("#pendentes").addEventListener("click", evento => {
    if (!evento.target.closest("[data-avaliar]")) {
        return;
    }

    const id = evento.target.closest("[data-id]").dataset.id;

    abrirAvaliacao(servicos.find(s => s._id === id), atualizado => {
        servicos = servicos.map(s => s._id === id ? atualizado : s);
        desenhar();
    });
});

function substituir(atualizado) {
    servicos = servicos.map(s => s._id === atualizado._id ? atualizado : s);
    desenhar();
}

$("#realizadas").addEventListener("click", async evento => {
    const botao = evento.target.closest("[data-editar], [data-apagar]");

    if (!botao) {
        return;
    }

    const servico = servicos.find(s => s._id === botao.closest("[data-id]").dataset.id);

    if (botao.hasAttribute("data-editar")) {
        return abrirAvaliacao(servico, substituir);
    }

    if (!await confirmar("Apagar comentário?", "O texto será apagado e a nota continuará valendo.", { textoConfirmar: "Sim, remover", perigo: true })) {
        return;
    }

    try {
        substituir(await servicoService.editarAvaliacao(servico._id, servico.feedback.nota, ""));
        toast("Comentário apagado.", "sucesso");
    } catch (erro) {
        toastErro(erro);
    }
});

desenhar();