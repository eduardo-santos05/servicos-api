// Sistema de ajuda: orientação da tela atual, atalhos de teclado e acesso à central de ajuda
import { rota } from "../config/api.js";
import { esc } from "../utils/formatar.js";
import { abrirModal } from "./modal.js";
import { ajudaDaTela, chaveDaTela, ATALHOS, CONTATO } from "../services/ajudaService.js";

let fecharAjudaAberta = null;

export function abrirAjudaDaTela(chave = chaveDaTela()) {
    // Já existe uma janela aberta: não abre outra por cima
    if (fecharAjudaAberta || document.querySelector(".modal-fundo")) {
        document.querySelector(".modal-fundo .modal")?.focus?.();
        return;
    }
    const ajuda = ajudaDaTela(chave);

    const fechar = abrirModal({
        titulo: `Ajuda: ${ajuda.titulo}`,
        conteudo: `
            <div class="ajuda-tela">
                <p class="texto-suave">${esc(ajuda.resumo)}</p>
                ${ajuda.passos.length ? `<h4>Como usar</h4><ol class="ajuda-passos">${ajuda.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol>` : ""}
                ${ajuda.dica ? `<div class="aviso"><span><strong>Dica:</strong> ${esc(ajuda.dica)}</span></div>` : ""}
                <details class="ajuda-atalhos">
                    <summary>Atalhos de teclado</summary>
                    <dl>${ATALHOS.map(([tecla, acao]) => `<div><dt><kbd>${esc(tecla)}</kbd></dt><dd>${esc(acao)}</dd></div>`).join("")}</dl>
                </details>
                <p class="texto-pequeno">Ainda com dúvidas? Escreva para ${esc(CONTATO.email)} ou ligue ${esc(CONTATO.telefone)} (${esc(CONTATO.horario)}).</p>
            </div>`,
        acoes: [
            { texto: "Central de ajuda", aoClicar: () => { location.href = rota("pages/publico/ajuda.html"); } },
            { texto: "Entendi", classe: "btn-primario" }
        ]
    });
    fecharAjudaAberta = fechar;
    // Libera uma nova abertura quando a janela sai da tela (Esc, X, fundo ou botões)
    const observador = new MutationObserver(() => {
        if (!document.querySelector(".modal-fundo")) {
            observador.disconnect();
            fecharAjudaAberta = null;
        }
    });
    observador.observe(document.body, { childList: true });
}

function campoDeTexto(elemento) {
    return elemento.closest("input, textarea, select, [contenteditable=true]");
}

export function iniciarAjuda(dock) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.id = "botao-ajuda";
    botao.className = "assistencia-botao";
    botao.setAttribute("aria-label", "Ajuda desta tela");
    botao.title = "Ajuda (F1 ou Shift + ?)";
    botao.innerHTML = `<i data-icone="ajuda" data-tamanho="22"></i>`;
    botao.addEventListener("click", () => abrirAjudaDaTela());
    dock.append(botao);

    document.addEventListener("keydown", evento => {
        if ((evento.key === "?" && !campoDeTexto(evento.target)) || evento.key === "F1") {
            evento.preventDefault();
            if (evento.repeat) return;
            abrirAjudaDaTela();
        }
    });
}
