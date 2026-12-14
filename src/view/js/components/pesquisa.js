// Pesquisa de profissionais (Telas 2 e 7): campo de busca, filtros e cards
import { $, html, carregando, vazio } from "../utils/dom.js";
import { esc, param } from "../utils/formatar.js";
import * as prestadorService from "../services/prestadorService.js";
import { cardPrestador } from "./cardPrestador.js";
import { toastErro } from "./toast.js";

export async function iniciarPesquisa() {
    const form = $("#form-filtros");
    const resultados = $("#resultados");
    const contagem = $("#contagem");
    let todos = [];

    carregando(resultados, "Buscando profissionais...");

    try {
        todos = await prestadorService.listarPrestadores();
    } catch (erro) {
        toastErro(erro);
    }

    form.elements.cidade.innerHTML += prestadorService.listarCidades(todos).map(c => `<option>${esc(c)}</option>`).join("");
    form.elements.categoria.innerHTML += prestadorService.listarCategorias(todos).map(c => `<option>${esc(c)}</option>`).join("");

    form.elements.texto.value = param("q") ?? "";
    // Categoria vinda da URL que ainda não tem profissionais: mantém a opção para o filtro valer (resultado vazio, não "todos")
    const categoriaInicial = param("categoria") ?? "";

    if (categoriaInicial && ![...form.elements.categoria.options].some(o => o.value === categoriaInicial)) {
        form.elements.categoria.add(new Option(categoriaInicial, categoriaInicial));
    }

    form.elements.categoria.value = categoriaInicial;
    let versao = 0; // descarta respostas de buscas antigas que terminem depois da mais recente

    async function aplicar() {
        const minha = ++versao;
        const filtros = {
            texto: form.elements.texto.value,
            cidade: form.elements.cidade.value,
            categoria: form.elements.categoria.value,
            notaMinima: Number(form.elements.notaMinima.value)
        };

        // Transição suave: esmaece, troca o conteúdo e volta
        resultados.classList.add("atualizando");

        // Com categoria escolhida, usa a rota POST /prestadores/filtrar-por-nome-da-categoria
        const base = filtros.categoria ? await prestadorService.listarPorCategoriaNome(filtros.categoria).catch(() => todos) : todos;
        if (minha !== versao) {
            return;
        }

        const lista = prestadorService.verificadosPrimeiro(prestadorService.filtrarPrestadores(base, filtros));

        setTimeout(() => {
            if (minha !== versao) {
                return;
            }

            contagem.textContent = `${lista.length} profissiona${lista.length === 1 ? "l encontrado" : "is encontrados"}`;

            if (lista.length) {
                html(resultados, lista.map(cardPrestador).join(""));
            } else {
                resultados.classList.remove("grade", "grade-auto");
                vazio(resultados, "Nenhum profissional encontrado", "Tente ajustar os filtros ou buscar por outro termo.", "busca");
            }

            resultados.classList.toggle("grade", lista.length > 0);
            resultados.classList.toggle("grade-auto", lista.length > 0);
            resultados.classList.remove("atualizando");
        }, 200);
    }

    let espera;

    form.addEventListener("input", () => {
        clearTimeout(espera);
        espera = setTimeout(aplicar, 220);
    });
    form.addEventListener("submit", evento => {
        evento.preventDefault();
        aplicar();
    });
    form.addEventListener("reset", () => setTimeout(aplicar));

    await aplicar();
}
