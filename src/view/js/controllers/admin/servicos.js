// Tela 29: gerenciamento de serviços  ->  POST /servicos/filtrar-por-status-publicacao e DELETE /servicos/:id
import { $ } from "../../utils/dom.js";
import { esc, data, rotulo, opcoes, preco, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import * as servicoService from "../../services/servicoService.js";
import { listarCategorias, listarPrestadores } from "../../services/prestadorService.js";

await iniciarPainel({ area: "admin", pagina: "servicos", titulo: "Serviços" });

$("#statusPublicacao").innerHTML = opcoes("statusPublicacao", "ativo");
$("#categoria").innerHTML += listarCategorias(await listarPrestadores().catch(() => [])).map(c => `<option>${esc(c)}</option>`).join("");

const tabela = iniciarTabela({
    carregar: (f) => servicoService.listarPorStatusPublicacao(f.statusPublicacao),
    filtrar: (s, f) => (!f.categoria || s.categoria?.nome === f.categoria) && s.titulo.toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhum serviço encontrado",
    linha: (s) => `
        <tr data-id="${s._id}">
            <td><strong>${esc(s.titulo)}</strong><br><span class="texto-pequeno">${preco(s.precificacao)}</span></td>
            <td>${esc(s.categoria?.nome)}</td>
            <td>${servicoService.ehDoCatalogo(s) ? '<span class="etiqueta neutra">Catálogo</span>' : etiquetaStatus(s.statusAtendimento)}</td>
            <td>${etiquetaStatus(s.statusPublicacao, "statusPublicacao")}</td>
            <td>${data(s.criadoEm)}</td>
            <td><div class="acoes">
                ${botaoAcao("ver", "olho", "Consultar detalhes")}
                ${s.contratanteId && s.statusAtendimento === "Concluído" ? "" : botaoAcao("remover", "lixeira", "Remover serviço")}
            </div></td>
        </tr>`
});

tabela.aoAgir(async (acao, servico) => {
    if (acao === "ver") {
        abrirModal({
            titulo: servico.titulo,
            conteudo: `
                <p class="texto-suave" style="white-space:pre-line">${esc(servico.descricao)}</p>
                <dl class="definicoes mt">
                    <div><dt>Categoria</dt><dd>${esc(servico.categoria?.nome)}</dd></div>
                    <div><dt>Modalidade</dt><dd>${rotulo("modalidadeAtendimento", servico.modalidadeAtendimento)}</dd></div>
                    <div><dt>Precificação</dt><dd>${rotulo("modelo", servico.precificacao?.modelo)} · ${preco(servico.precificacao)}</dd></div>
                    <div><dt>Tipo</dt><dd>${rotulo("tipoServico", servico.tipoServico)}</dd></div>
                    <div><dt>Prestador</dt><dd>${esc(servico.prestadorId)}</dd></div>
                    <div><dt>Contratante</dt><dd>${servico.contratanteId ? esc(servico.contratanteId) : "— (serviço do catálogo do prestador)"}</dd></div>
                </dl>`,
            acoes: [{ texto: "Fechar" }]
        });
    }

    if (acao === "remover" && await confirmar("Remover serviço?", "Serviços com histórico são apenas inativados pela API; os demais são removidos em definitivo.", { textoConfirmar: "Remover", perigo: true })) {
        try {
            const resposta = await servicoService.removerServico(servico._id);
            toast(resposta.mensagem, "sucesso");
            tabela.recarregar();
        } catch (erro) {
            toastErro(erro);
        }
    }
});
