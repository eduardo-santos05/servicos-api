// Seleção múltipla de categorias: campo de pesquisa com lista suspensa e itens removíveis com "x".
// Só permite escolher o que está no catálogo (não cria categorias).
import { $, html } from "../utils/dom.js";
import { esc } from "../utils/formatar.js";

const semAcento = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// raiz: elemento .seletor do HTML | catalogo: [{ _id, nome }] | selecionadas: [{ id, nome }]
export function ligarSeletorDeCategorias({ raiz, catalogo, selecionadas = [] }) {
    const busca = $("input", raiz);
    const lista = $("[role=listbox]", raiz);
    const escolhidas = $(".seletor-escolhidas", raiz);
    let itens = selecionadas.map(c => ({ id: c.id, nome: c.nome }));
    let opcoesVisiveis = [];
    let ativa = 0;

    const escolhida = (categoria) => itens.some(i => String(i.id) === String(categoria._id) || semAcento(i.nome) === semAcento(categoria.nome));

    function desenharEscolhidas() {
        html(escolhidas, itens.map((c, i) => `
            <span class="etiqueta verde">${esc(c.nome)}
                <button type="button" data-remover="${i}" aria-label="Remover categoria ${esc(c.nome)}">×</button>
            </span>`).join(""));
    }

    function fechar() {
        lista.classList.add("oculto");
        busca.setAttribute("aria-expanded", "false");
        busca.removeAttribute("aria-activedescendant");
    }

    function abrir() {
        const termo = semAcento(busca.value);
        opcoesVisiveis = catalogo.filter(c => !escolhida(c) && semAcento(c.nome).includes(termo));
        ativa = Math.max(0, Math.min(ativa, opcoesVisiveis.length - 1));

        lista.innerHTML = opcoesVisiveis.map((c, i) => `<li role="option" id="${lista.id}-${i}" data-indice="${i}" aria-selected="${i === ativa}">${esc(c.nome)}</li>`
        ).join("") || '<li class="seletor-vazio">Nenhuma categoria encontrada</li>';

        lista.classList.remove("oculto");
        busca.setAttribute("aria-expanded", "true");

        if (opcoesVisiveis.length) {
            busca.setAttribute("aria-activedescendant", `${lista.id}-${ativa}`);
            lista.children[ativa].scrollIntoView({ block: "nearest" });
        } else {
            busca.removeAttribute("aria-activedescendant");
        }
    }

    function escolher(categoria) {
        if (!categoria) {
            return;
        }

        itens.push({ id: categoria._id, nome: categoria.nome });
        busca.value = "";
        desenharEscolhidas();
        fechar(); // para incluir outra, a pessoa clica no campo de novo
    }

    // A lista abre com clique, digitação ou setas; receber o foco não basta
    busca.addEventListener("click", () => { ativa = 0; abrir(); });
    busca.addEventListener("input", () => { ativa = 0; abrir(); });
    busca.addEventListener("blur", fechar);

    busca.addEventListener("keydown", evento => {
        const aberta = !lista.classList.contains("oculto");

        if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
            evento.preventDefault();
            ativa += aberta ? (evento.key === "ArrowDown" ? 1 : -1) : 0;
            abrir();
        } else if (evento.key === "Enter") {
            // Enter escolhe a opção e nunca envia o formulário
            evento.preventDefault();

            if (aberta) {
                escolher(opcoesVisiveis[ativa]);
            }
        } else if (evento.key === "Escape" && aberta) {
            evento.preventDefault();
            evento.stopPropagation();
            fechar();
        } else if (evento.key === "Backspace" && !busca.value && itens.length) {
            itens.pop();
            desenharEscolhidas();
            fechar();
        }
    });

    // mousedown cancelado: o campo não perde o foco (e a lista não fecha) ao escolher ou rolar
    lista.addEventListener("mousedown", evento => evento.preventDefault());
    lista.addEventListener("click", evento => {
        const opcao = evento.target.closest("[data-indice]");

        if (opcao) {
            escolher(opcoesVisiveis[opcao.dataset.indice]);
        }
    });

    escolhidas.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-remover]");

        if (botao) {
            itens.splice(Number(botao.dataset.remover), 1);
            desenharEscolhidas();
            busca.focus();
        }
    });

    desenharEscolhidas();

    return {
        valores: () => itens.map(i => i.id ? { id: i.id, nome: i.nome } : { nome: i.nome }),
        definir(novas = []) {
            itens = novas.map(c => ({ id: c.id, nome: c.nome }));
            desenharEscolhidas();
        }
    };
}
