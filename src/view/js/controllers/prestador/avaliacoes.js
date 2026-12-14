// Tela 21: avaliações recebidas
import { $, html, vazio } from "../../utils/dom.js";
import { esc, data } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { animarContadores } from "../../components/contador.js";
import { estrelas } from "../../components/estrelas.js";
import { textoAvaliacao, dataAvaliacao } from "../../components/avaliacao.js";
import { nomeDaParte } from "../../components/listaServicos.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";
import * as contratanteService from "../../services/contratanteService.js";

await iniciarPainel({ area: "prestador", pagina: "avaliacoes", titulo: "Avaliações recebidas" });

const perfil = await prestadorService.buscarMeuPerfil();
const resumo = servicoService.resumoAvaliacoes(await servicoService.listarDoPrestador(perfil?._id));
const nomes = await contratanteService.mapaDeNomes(resumo.lista);

// A média e o total oficiais vêm das métricas calculadas pelo back end
const media = perfil?.metricas?.mediaAvaliacoes ?? resumo.media;
const total = perfil?.metricas?.totalAvaliacoes ?? resumo.total;

$("#media").dataset.contador = media;
$("#total").dataset.contador = total;
html($("#media-estrelas"), estrelas(media).replace(/<span class="nota">.*?<\/span>/, ""));

html($("#distribuicao"), [5, 4, 3, 2, 1].map(nota => {
    const quantidade = resumo.distribuicao[nota];
    const largura = resumo.total ? Math.round(quantidade / resumo.total * 100) : 0;
    return `<div class="barra-linha"><span>${nota} estrela${nota > 1 ? "s" : ""}</span><div class="barra"><i data-largura="${largura}"></i></div><span>${quantidade}</span></div>`;
}).join(""));
animarContadores();

if (resumo.lista.length) {
    html($("#comentarios"), resumo.lista.map(s => `
        <article class="item entrar">
            <div>
                <div class="linha entre">${estrelas(s.feedback.nota)}<span class="texto-pequeno">${dataAvaliacao(s.feedback)}</span></div>
                <p class="texto-suave" style="margin-top:6px">${textoAvaliacao(s.feedback)}</p>
                <div class="item-meta"><span><i data-icone="maleta" data-tamanho="14"></i>${esc(s.titulo)}</span><span>${esc(nomeDaParte(s, "prestador", nomes))}</span></div>
            </div>
        </article>`).join(""));
} else {
    vazio($("#comentarios"), "Nenhum comentário recebido", "As avaliações dos contratantes aparecem aqui.", "estrela");
}
