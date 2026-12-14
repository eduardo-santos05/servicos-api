// Tela 23: portfólio  ->  PUT /prestadores/:id  { portfolio: [{ titulo, descricao, imagemUrl }] }
import { $, html, vazio } from "../../utils/dom.js";
import { esc } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";

await iniciarPainel({ area: "prestador", pagina: "portfolio", titulo: "Portfólio" });

const perfil = await prestadorService.buscarMeuPerfil();
const container = $("#itens");
let portfolio = (perfil?.portfolio ?? []).map(({ titulo, descricao, imagemUrl }) => ({ titulo, descricao, imagemUrl }));

function desenhar() {
    container.className = "grade grade-3";

    if (!portfolio.length) {
        container.className = "";
        return vazio(container, "Seu portfólio está vazio", "Adicione trabalhos para mostrar a qualidade do seu serviço.", "imagem");
    }

    html(container, portfolio.map((item, i) => `
        <article class="cartao portfolio-item entrar" data-indice="${i}">
            <div class="portfolio-imagem">${item.imagemUrl ? `<img src="${esc(item.imagemUrl)}" alt="${esc(item.titulo)}">` : '<i data-icone="imagem" data-tamanho="34"></i>'}</div>
            <div class="portfolio-texto">
                <h3>${esc(item.titulo)}</h3>
                <p class="texto-suave">${esc(item.descricao)}</p>
                <div class="linha mt">
                    <button class="btn btn-p btn-contorno" data-editar><i data-icone="editar" data-tamanho="14"></i> Editar</button>
                    <button class="btn btn-p btn-perigo" data-remover><i data-icone="lixeira" data-tamanho="14"></i> Remover</button>
                </div>
            </div>
        </article>`).join(""));
}

async function salvar(novoPortfolio, mensagem) {
    try {
        await prestadorService.salvarMeuPerfil(perfil, { portfolio: novoPortfolio });
        portfolio = novoPortfolio;
        desenhar();
        toast(mensagem, "sucesso");
        return true;
    } catch (erro) {
        toastErro(erro);
        return false;
    }
}

function abrirFormulario(indice) {
    const item = portfolio[indice] ?? { titulo: "", descricao: "", imagemUrl: "" };

    abrirModal({
        titulo: indice === undefined ? "Adicionar trabalho" : "Editar trabalho",
        conteudo: `
            <div class="coluna">
                <div class="campo"><label for="pf-titulo">Título</label><input id="pf-titulo" required value="${esc(item.titulo)}"></div>
                <div class="campo"><label for="pf-descricao">Descrição</label><textarea id="pf-descricao">${esc(item.descricao)}</textarea></div>
                <div class="campo"><label for="pf-imagem">Imagem (endereço)</label><input id="pf-imagem" type="url" value="${esc(item.imagemUrl)}" placeholder="https://www.exemplo.com.br/projeto"><small>Informação complementar opcional.</small></div>
                <p class="form-erro" id="pf-erro"></p>
            </div>`,
        acoes: [
            { texto: "Cancelar" },
            {
                texto: "Salvar",
                classe: "btn-primario",
                aoClicar: async (modal) => {
                    const novo = {
                        titulo: modal.querySelector("#pf-titulo").value.trim(),
                        descricao: modal.querySelector("#pf-descricao").value.trim(),
                        imagemUrl: modal.querySelector("#pf-imagem").value.trim()
                    };

                    if (!novo.titulo) {
                        modal.querySelector("#pf-erro").textContent = "Informe o título do trabalho.";
                        return false;
                    }

                    const lista = [...portfolio];

                    if (indice === undefined) {
                        lista.push(novo);
                    } else {
                        lista[indice] = novo;
                    }

                    return await salvar(lista, "Portfólio atualizado.");
                }
            }
        ]
    });
}

$("#novo-item").addEventListener("click", () => abrirFormulario());

container.addEventListener("click", async evento => {
    const indice = Number(evento.target.closest("[data-indice]")?.dataset.indice);

    if (evento.target.closest("[data-editar]")) {
        abrirFormulario(indice);
    }

    if (evento.target.closest("[data-remover]") && await confirmar("Remover trabalho?", `"${portfolio[indice].titulo}" sairá do seu portfólio.`, { textoConfirmar: "Remover", perigo: true })) {
        await salvar(portfolio.filter((_, i) => i !== indice), "Trabalho removido.");
    }
});

desenhar();
