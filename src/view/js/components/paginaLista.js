// Página de listagem de serviços com filtro por status em abas
import { $ } from "../utils/dom.js";
import { iniciarPainel } from "./painel.js";
import { montarListaServicos } from "./listaServicos.js";
import * as contratanteService from "../services/contratanteService.js";
import * as prestadorService from "../services/prestadorService.js";

export async function iniciarPaginaLista({ area, pagina, titulo, status, urlDetalhe, vazioTitulo, vazioTexto }) {
    await iniciarPainel({ area, pagina, titulo });

    const perfil = area === "contratante" ? await contratanteService.buscarMeuPerfil() : await prestadorService.buscarMeuPerfil();
    const abas = $("#filtro-status");
    const container = $("#lista");
    let atual = "Todos";

    const lista = await montarListaServicos({
        container,
        papel: area,
        perfilId: perfil?._id,
        filtrar: s => status.includes(s.statusAtendimento) && (atual === "Todos" || s.statusAtendimento === atual),
        urlDetalhe,
        vazioTitulo,
        vazioTexto
    });

    if (status.length < 2) {
        abas.remove();
        return;
    }

    abas.innerHTML = ["Todos", ...status].map(s => `<button class="aba${s === atual ? " ativa" : ""}" data-filtro="${s}" role="tab">${s}</button>`).join("");

    abas.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-filtro]");

        if (!botao) {
            return;
        }

        atual = botao.dataset.filtro;
        abas.querySelectorAll(".aba").forEach(b => b.classList.toggle("ativa", b === botao));
        lista.redesenhar();
    });
}
