// Sistema de acessibilidade: link "pular para o conteúdo", painel de preferências, atalhos e avisos para leitores de tela
import { abrirModal } from "./modal.js";
import { OPCOES, NIVEIS_TEXTO, obterPreferencias, salvarPreferencias, restaurarPadrao, alterarTamanhoTexto, aplicarPreferencias, quantidadeAtivas } from "../services/acessibilidadeService.js";

// Aplica as preferências assim que o módulo é carregado, antes do restante da tela
aplicarPreferencias();

// Anuncia uma mensagem para leitores de tela sem mudar o foco
export function anunciar(mensagem) {
    let regiao = document.querySelector("#a11y-anuncio");

    if (!regiao) {
        regiao = document.createElement("div");
        regiao.id = "a11y-anuncio";
        regiao.className = "sr";
        regiao.setAttribute("aria-live", "polite");
        regiao.setAttribute("role", "status");
        document.body.append(regiao);
    }

    regiao.textContent = "";
    setTimeout(() => { regiao.textContent = mensagem; }, 50);
}

function linkPularConteudo() {
    const principal = document.querySelector("main");

    if (!principal || document.querySelector(".pular-conteudo")) {
        return;
    }

    principal.id ||= "conteudo";
    principal.setAttribute("tabindex", "-1");

    const link = document.createElement("a");
    link.className = "pular-conteudo";
    link.href = `#${principal.id}`;
    link.textContent = "Pular para o conteúdo";
    link.addEventListener("click", evento => {
        evento.preventDefault();
        principal.focus();
        principal.scrollIntoView();
    });
    document.body.prepend(link);
}

function conteudoPainel(preferencias) {
    return `
        <div class="a11y-painel">
            <div class="a11y-texto" role="group" aria-labelledby="a11y-rotulo-texto">
                <span class="rotulo-campo" id="a11y-rotulo-texto">Tamanho do texto</span>
                <div class="linha">
                    <button type="button" class="btn btn-contorno" data-a11y-texto="-1" aria-label="Diminuir texto">A−</button>
                    <output id="a11y-nivel" aria-live="polite">${NIVEIS_TEXTO[preferencias.tamanhoTexto]}</output>
                    <button type="button" class="btn btn-contorno" data-a11y-texto="1" aria-label="Aumentar texto">A+</button>
                </div>
            </div>
            ${OPCOES.map(opcao => `
                <label class="a11y-opcao">
                    <span><strong>${opcao.titulo}</strong><small>${opcao.descricao}</small></span>
                    <span class="interruptor"><input type="checkbox" role="switch" data-a11y="${opcao.chave}" ${preferencias[opcao.chave] ? "checked" : ""}><i></i></span>
                </label>`).join("")}
            <p class="texto-pequeno">As escolhas ficam salvas neste navegador. Atalho: Alt + Shift + A.</p>
        </div>`;
}

export function abrirPainelAcessibilidade() {
    abrirModal({
        titulo: "Acessibilidade",
        conteudo: conteudoPainel(obterPreferencias()),
        acoes: [
            {
                texto: "Restaurar padrão",
                aoClicar: fundo => {
                    restaurarPadrao();
                    fundo.querySelectorAll("[data-a11y]").forEach(campo => { campo.checked = false; });
                    fundo.querySelector("#a11y-nivel").textContent = NIVEIS_TEXTO[0];
                    atualizarContador();
                    anunciar("Preferências de acessibilidade restauradas.");
                    return false;
                }
            },
            { texto: "Concluir", classe: "btn-primario" }
        ]
    });

    const painel = document.querySelector(".a11y-painel");

    painel.addEventListener("change", evento => {
        const campo = evento.target.closest("[data-a11y]");

        if (campo) {
            salvarPreferencias({ [campo.dataset.a11y]: campo.checked });
            atualizarContador();
        }
    });

    painel.querySelectorAll("[data-a11y-texto]").forEach(botao => botao.addEventListener("click", () => {
        const { tamanhoTexto } = alterarTamanhoTexto(Number(botao.dataset.a11yTexto));
        painel.querySelector("#a11y-nivel").textContent = NIVEIS_TEXTO[tamanhoTexto];
        atualizarContador();
    }));
}

function atualizarContador() {
    const contador = document.querySelector("#botao-acessibilidade .a11y-contador");
    const total = quantidadeAtivas();

    if (contador) {
        contador.textContent = total || "";
        contador.hidden = !total;
    }
}

function aoTeclar(evento) {
    if (!evento.altKey || !evento.shiftKey) {
        return;
    }

    if (evento.code === "KeyA") {
        evento.preventDefault();
        abrirPainelAcessibilidade();
    } else if (evento.code === "Equal" || evento.code === "NumpadAdd") {
        evento.preventDefault();
        anunciar(`Texto ${NIVEIS_TEXTO[alterarTamanhoTexto(1).tamanhoTexto]}`);
        atualizarContador();
    } else if (evento.code === "Minus" || evento.code === "NumpadSubtract") {
        evento.preventDefault();
        anunciar(`Texto ${NIVEIS_TEXTO[alterarTamanhoTexto(-1).tamanhoTexto]}`);
        atualizarContador();
    }
}

export function iniciarAcessibilidade(dock) {
    linkPularConteudo();

    const botao = document.createElement("button");
    botao.type = "button";
    botao.id = "botao-acessibilidade";
    botao.className = "assistencia-botao";
    botao.setAttribute("aria-label", "Abrir opções de acessibilidade");
    botao.title = "Acessibilidade (Alt + Shift + A)";
    botao.innerHTML = `<i data-icone="acessibilidade" data-tamanho="22"></i><span class="a11y-contador" hidden></span>`;
    botao.addEventListener("click", abrirPainelAcessibilidade);
    dock.append(botao);

    document.addEventListener("keydown", aoTeclar);
    atualizarContador();
}
