import { icone, hidratarIcones } from "../utils/icones.js";
import { esc } from "../utils/formatar.js";

// Abre um modal com fade e leve deslocamento. Devolve a função que o fecha.
export function abrirModal({ titulo, conteudo, acoes = [] }) {
    const fundo = document.createElement("div");
    fundo.className = "modal-fundo";
    fundo.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
            <div class="modal-topo">
                <h3>${esc(titulo)}</h3>
                <button class="btn btn-fantasma btn-icone" data-fechar aria-label="Fechar">${icone("x", 18)}</button>
            </div>
            <div class="modal-corpo">${conteudo}</div>
            <div class="modal-acoes"></div>
        </div>`;

    function fechar() {
        fundo.classList.add("fechando");
        document.removeEventListener("keydown", aoTeclar);
        setTimeout(() => fundo.remove(), 190);
    }

    function aoTeclar(evento) {
        if (evento.key === "Escape") {
            fechar();
        }
    }

    const rodape = fundo.querySelector(".modal-acoes");

    acoes.forEach(acao => {
        const botao = document.createElement("button");
        botao.className = `btn ${acao.classe ?? "btn-contorno"}`;
        botao.textContent = acao.texto;
        botao.addEventListener("click", async () => {
            const manterAberto = await acao.aoClicar?.(fundo, botao);

            if (manterAberto !== false) {
                fechar();
            }
        });
        rodape.append(botao);
    });

    if (!acoes.length) {
        rodape.remove();
    }

    fundo.addEventListener("click", evento => {
        if (evento.target === fundo || evento.target.closest("[data-fechar]")) {
            fechar();
        }
    });
    document.addEventListener("keydown", aoTeclar);

    hidratarIcones(fundo);
    document.body.append(fundo);
    fundo.querySelector("input, textarea, select, .modal-acoes .btn:last-child")?.focus();

    return fechar;
}

// Pergunta de confirmação: resolve true ou false
export function confirmar(titulo, mensagem, { textoConfirmar = "Confirmar", perigo = false } = {}) {
    return new Promise(resolver => {
        let respondido = false;

        abrirModal({
            titulo,
            conteudo: `<p class="texto-suave">${esc(mensagem)}</p>`,
            acoes: [
                { texto: "Voltar", aoClicar: () => { respondido = true; resolver(false); } },
                { texto: textoConfirmar, classe: perigo ? "btn-perigo" : "btn-primario", aoClicar: () => { respondido = true; resolver(true); } }
            ]
        });

        // Fechado pelo X, pelo fundo ou por Esc
        const observador = new MutationObserver(() => {
            if (!document.querySelector(".modal-fundo") && !respondido) {
                observador.disconnect();
                resolver(false);
            }
        });
        observador.observe(document.body, { childList: true });
    });
}
