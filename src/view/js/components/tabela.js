// Tabela administrativa com filtros: recarrega ao mudar os filtros, com transição suave
import { $, html, vazio, dadosFormulario } from "../utils/dom.js";
import { toastErro } from "./toast.js";

// carregar(filtros): busca os itens na API | filtrar(item, filtros): filtro local | linha(item): <tr>
export function iniciarTabela({ carregar, filtrar = () => true, linha, vazioTitulo = "Nenhum registro encontrado" }) {
    const form = $("#form-filtros");
    const corpo = $("#linhas");
    const envolve = $(".tabela-envolve");
    const semResultados = $("#sem-resultados");
    let itens = [];

    envolve.classList.add("resultados");

    function desenhar() {
        const filtros = dadosFormulario(form);
        const visiveis = itens.filter(item => filtrar(item, filtros));

        semResultados.innerHTML = "";
        envolve.classList.toggle("oculto", !visiveis.length);

        if (!visiveis.length) {
            return vazio(semResultados, vazioTitulo, "Ajuste os filtros para ver outros registros.", "busca");
        }

        html(corpo, visiveis.map(linha).join(""));
    }

    async function recarregar() {
        envolve.classList.add("atualizando");

        try {
            itens = await carregar(dadosFormulario(form));
        } catch (erro) {
            itens = [];
            toastErro(erro);
        }

        desenhar();
        envolve.classList.remove("atualizando");
    }

    let espera;

    form.addEventListener("submit", evento => evento.preventDefault());
    form.addEventListener("input", evento => {
        clearTimeout(espera);
        // Campos de texto filtram localmente; selects consultam a API novamente
        espera = setTimeout(evento.target.matches("select") ? recarregar : desenhar, 200);
    });

    recarregar();

    return {
        recarregar,
        desenhar,
        buscar: (id) => itens.find(item => item._id === id),
        // Liga cliques em [data-acao] dentro das linhas: aoAgir(acao, item, botao)
        aoAgir(funcao) {
            corpo.addEventListener("click", evento => {
                const botao = evento.target.closest("[data-acao]");
                const item = itens.find(i => i._id === botao?.closest("[data-id]")?.dataset.id);

                if (botao && item) {
                    funcao(botao.dataset.acao, item, botao);
                }
            });
        }
    };
}

export function botaoAcao(acao, nomeIcone, rotuloAcessivel) {
    return `<button class="btn btn-p btn-fantasma" data-acao="${acao}" aria-label="${rotuloAcessivel}" title="${rotuloAcessivel}"><i data-icone="${nomeIcone}" data-tamanho="16"></i></button>`;
}
