// Tela 30: gerenciamento de categorias  ->  GET /categorias/todas, POST /categorias, PUT /categorias/:id, PUT /categorias/:id/situacao
import { $ } from "../../utils/dom.js";
import { esc, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel, avisoSemRota } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import * as extrasService from "../../services/extrasService.js";
import { listarCategorias, listarPrestadores } from "../../services/prestadorService.js";

await iniciarPainel({ area: "admin", pagina: "categorias", titulo: "Categorias" });

if (!extrasService.DISPONIVEL) {
    avisoSemRota($(".painel-main"));
}

const tabela = iniciarTabela({
    // Se a lista de categorias não estiver disponível, mostra ao menos as categorias em uso pelos prestadores
    carregar: async () => extrasService.DISPONIVEL
        ? await extrasService.listarCategorias()
        : listarCategorias(await listarPrestadores()).map(nome => ({ _id: nome, nome, descricao: "Em uso por prestadores", ativo: true })),
    filtrar: (c, f) => c.nome.toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhuma categoria encontrada",
    linha: (c) => `
        <tr data-id="${c._id}">
            <td><strong>${esc(c.nome)}</strong></td>
            <td class="texto-suave">${esc(c.descricao)}</td>
            <td>${etiquetaStatus(c.ativo ? "Ativo" : "Inativo")}</td>
            <td><div class="acoes">
                ${botaoAcao("editar", "editar", "Editar categoria")}
                ${botaoAcao("alternar", "cadeado", c.ativo ? "Desativar categoria" : "Ativar categoria")}
            </div></td>
        </tr>`
});

function abrirFormulario(categoria = {}) {
    abrirModal({
        titulo: categoria._id ? "Editar categoria" : "Nova categoria",
        conteudo: `
            <div class="coluna">
                <div class="campo"><label for="c-nome">Nome</label><input id="c-nome" required value="${esc(categoria.nome)}"></div>
                <div class="campo"><label for="c-descricao">Descrição</label><textarea id="c-descricao">${esc(categoria.descricao)}</textarea></div>
                <p class="form-erro" id="c-erro"></p>
            </div>`,
        acoes: [
            { texto: "Cancelar" },
            {
                texto: "Salvar",
                classe: "btn-primario",
                aoClicar: async (modal) => {
                    const nome = modal.querySelector("#c-nome").value.trim();

                    if (!nome) {
                        modal.querySelector("#c-erro").textContent = "Informe o nome da categoria.";
                        return false;
                    }

                    try {
                        await extrasService.salvarCategoria({ ...categoria, nome, descricao: modal.querySelector("#c-descricao").value.trim() });
                        toast("Categoria salva.", "sucesso");
                        tabela.recarregar();
                    } catch (erro) {
                        modal.querySelector("#c-erro").textContent = erro.message;
                        return false;
                    }
                }
            }
        ]
    });
}

$("#nova-categoria").addEventListener("click", () => abrirFormulario());

tabela.aoAgir(async (acao, categoria) => {
    if (acao === "editar") {
        return abrirFormulario(categoria);
    }

    try {
        await extrasService.alternarCategoria(categoria._id);
        toast(categoria.ativo ? "Categoria desativada." : "Categoria ativada.", "sucesso");
        tabela.recarregar();
    } catch (erro) {
        toastErro(erro);
    }
});
