// Tela 37: central de ajuda (conteúdo do front end, sem rota na API)
import { $ } from "../../utils/dom.js";
import { esc } from "../../utils/formatar.js";
import { montarCabecalho, faixaDemo } from "../../components/cabecalho.js";
import { abrirPainelAcessibilidade } from "../../components/acessibilidade.js";
import { buscarPerguntas, TEMAS, ATALHOS, CONTATO } from "../../services/ajudaService.js";

montarCabecalho();
faixaDemo();

$("#abrir-acessibilidade").addEventListener("click", abrirPainelAcessibilidade);
$("#atalhos").innerHTML = ATALHOS.map(([tecla, acao]) => `<div><dt><kbd>${esc(tecla)}</kbd></dt><dd>${esc(acao)}</dd></div>`).join("");
$("#contato").innerHTML = `<li>${esc(CONTATO.email)}</li><li>${esc(CONTATO.telefone)}</li><li>${esc(CONTATO.horario)}</li>`;

let temaAtual = "";
const campoBusca = $("#busca-ajuda");

function mostrarTemas() {
    $("#temas").innerHTML = ["", ...TEMAS].map(tema =>
        `<button type="button" class="btn ${tema === temaAtual ? "btn-primario" : "btn-contorno"}" data-tema="${esc(tema)}" aria-pressed="${tema === temaAtual}">${tema ? esc(tema) : "Todos"}</button>`
    ).join("");
}

function mostrarPerguntas() {
    const encontradas = buscarPerguntas(campoBusca.value, temaAtual);

    $("#resultado-ajuda").textContent = `${encontradas.length} ${encontradas.length === 1 ? "pergunta encontrada" : "perguntas encontradas"}`;
    $("#perguntas").innerHTML = encontradas.length
        ? encontradas.map(p => `
            <details class="cartao ajuda-pergunta">
                <summary><span class="etiqueta-tema">${esc(p.tema)}</span> ${esc(p.pergunta)}</summary>
                <p class="texto-suave">${esc(p.resposta)}</p>
            </details>`).join("")
        : `<div class="cartao texto-suave">Nenhuma pergunta encontrada. Tente outra palavra ou fale conosco.</div>`;
}

$("#temas").addEventListener("click", evento => {
    const botao = evento.target.closest("[data-tema]");

    if (botao) {
        temaAtual = botao.dataset.tema;
        mostrarTemas();
        mostrarPerguntas();
    }
});

$("#form-ajuda").addEventListener("submit", evento => evento.preventDefault());
campoBusca.addEventListener("input", mostrarPerguntas);

// Permite abrir já filtrado: ajuda.html?busca=senha
campoBusca.value = new URLSearchParams(location.search).get("busca") ?? "";

mostrarTemas();
mostrarPerguntas();
