// Tela 17: meus serviços  ->  GET /meus-servicos/prestador, PUT /servicos/:id/publicacao e DELETE /servicos/:id
import { $, html, vazio } from "../../utils/dom.js";
import { esc, rotulo, preco, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { confirmar } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";

await iniciarPainel({ area: "prestador", pagina: "servicos", titulo: "Meus serviços" });

const perfil = await prestadorService.buscarMeuPerfil();
let servicos = await servicoService.listarDoPrestador(perfil?._id);

// Ações de publicação aceitas pela API: ativo, pausado e arquivado
function acoesPublicacao(s) {
    if (s.statusPublicacao === "arquivado") {
        return "";
    }

    return `
        ${s.statusPublicacao !== "ativo" ? '<button class="btn btn-p btn-primario" data-publicacao="ativo">Publicar</button>' : ""}
        ${s.statusPublicacao === "ativo" ? '<button class="btn btn-p btn-contorno" data-publicacao="pausado">Pausar</button>' : ""}
        <button class="btn btn-p btn-contorno" data-publicacao="arquivado">Arquivar</button>`;
}

function desenhar() {
    $("#sem-servicos").innerHTML = "";

    if (!servicos.length) {
        $(".tabela-envolve").classList.add("oculto");
        return vazio($("#sem-servicos"), "Nenhum serviço vinculado ao seu perfil", "Cadastre um serviço para divulgar o que você oferece. As solicitações de contratantes também aparecem aqui.", "maleta");
    }

    html($("#linhas"), servicos.map(s => `
        <tr data-id="${s._id}">
            <td><strong>${esc(s.titulo)}</strong><br><span class="texto-pequeno celula-descricao">${esc(s.descricao.split("\n")[0])}</span></td>
            <td>${servicoService.ehDoCatalogo(s) ? '<span class="etiqueta neutra">Catálogo</span>' : etiquetaStatus(s.statusAtendimento)}</td>
            <td>${esc(s.categoria?.nome)}</td>
            <td>${rotulo("modalidadeAtendimento", s.modalidadeAtendimento)}</td>
            <td>${rotulo("modelo", s.precificacao?.modelo)}${s.precificacao?.modelo === "sob_orcamento" ? "" : `<br><span class="texto-pequeno">${preco(s.precificacao)}</span>`}</td>
            <td data-celula-status>${etiquetaStatus(s.statusPublicacao, "statusPublicacao")}</td>
            <td>
                <div class="acoes">
                    ${acoesPublicacao(s)}
                    ${servicoService.ehDoCatalogo(s)
                        ? `<a class="btn btn-p btn-fantasma" href="servico-form.html?id=${s._id}" aria-label="Editar" title="Editar"><i data-icone="editar" data-tamanho="16"></i></a>`
                        : `<a class="btn btn-p btn-fantasma" href="solicitacao.html?id=${s._id}" aria-label="Ver atendimento" title="Ver atendimento"><i data-icone="olho" data-tamanho="16"></i></a>`}
                    ${s.contratanteId && s.statusAtendimento === "Concluído" ? "" : '<button class="btn btn-p btn-fantasma" data-remover aria-label="Remover" title="Remover"><i data-icone="lixeira" data-tamanho="16"></i></button>'}
                </div>
            </td>
        </tr>`).join(""));
}

$("#linhas").addEventListener("click", async evento => {
    const linha = evento.target.closest("[data-id]");
    const servico = servicos.find(s => s._id === linha?.dataset.id);
    const publicacao = evento.target.closest("[data-publicacao]")?.dataset.publicacao;

    if (publicacao) {
        try {
            const atualizado = await servicoService.atualizarPublicacao(servico._id, publicacao);
            servicos = servicos.map(s => s._id === atualizado._id ? atualizado : s);
            desenhar();
            $(`[data-id="${atualizado._id}"] .status`).classList.add("mudou");
            toast(`Serviço ${rotulo("statusPublicacao", publicacao).toLowerCase()}.`, "sucesso");
        } catch (erro) {
            toastErro(erro);
        }
    }

    if (evento.target.closest("[data-remover]") && await confirmar("Remover serviço?", `"${servico.titulo}" será removido. Serviços com histórico de atendimento são apenas inativados.`, { textoConfirmar: "Remover", perigo: true })) {
        try {
            const resposta = await servicoService.removerServico(servico._id);
            servicos = servicos.filter(s => s._id !== servico._id);
            desenhar();
            toast(resposta?.mensagem ?? "Serviço removido.", "sucesso");
        } catch (erro) {
            toastErro(erro);
        }
    }
});

desenhar();
