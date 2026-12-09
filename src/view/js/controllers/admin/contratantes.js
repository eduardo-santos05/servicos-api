// Tela 28: gerenciamento de contratantes  ->  GET /contratantes, POST /contratantes/filtrar-por-tipo-pessoa, DELETE /contratantes/:id
import { avatar } from "../../utils/dom.js";
import { esc, rotulo } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { estrelas } from "../../components/estrelas.js";
import { toast, toastErro } from "../../components/toast.js";
import * as contratanteService from "../../services/contratanteService.js";

await iniciarPainel({ area: "admin", pagina: "contratantes", titulo: "Contratantes" });

const tabela = iniciarTabela({
    carregar: (f) => contratanteService.listarContratantes(f.tipoPessoa),
    filtrar: (c, f) => c.nomeExibicao.toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhum contratante encontrado",
    linha: (c) => `
        <tr data-id="${c._id}">
            <td><div class="linha" style="flex-wrap:nowrap">${avatar(c.nomeExibicao, c.fotoPerfilUrl, "p")}<strong>${esc(c.nomeExibicao)}</strong></div></td>
            <td>${rotulo("tipoPessoa", c.tipoPessoa)}</td>
            <td>${estrelas(c.metricas?.avaliacaoMediaRecebida ?? 0, c.metricas?.totalAvaliacoes ?? 0)}</td>
            <td>${c.metricas?.contratacoesConcluidas ?? 0}</td>
            <td><div class="acoes">
                ${botaoAcao("ver", "olho", "Consultar informações")}
                ${botaoAcao("remover", "lixeira", "Remover contratante")}
            </div></td>
        </tr>`
});

tabela.aoAgir(async (acao, contratante) => {
    if (acao === "ver") {
        abrirModal({
            titulo: "Informações do contratante",
            conteudo: `<dl class="definicoes">
                <div><dt>Nome de exibição</dt><dd>${esc(contratante.nomeExibicao)}</dd></div>
                <div><dt>Tipo de pessoa</dt><dd>${rotulo("tipoPessoa", contratante.tipoPessoa)}</dd></div>
                <div><dt>Identificador</dt><dd>${esc(contratante._id)}</dd></div>
                <div><dt>Contratações concluídas</dt><dd>${contratante.metricas?.contratacoesConcluidas ?? 0}</dd></div>
                <div><dt>Avaliação média recebida</dt><dd>${contratante.metricas?.avaliacaoMediaRecebida ?? 0}</dd></div>
                <div><dt>Total de avaliações</dt><dd>${contratante.metricas?.totalAvaliacoes ?? 0}</dd></div>
            </dl>`,
            acoes: [{ texto: "Fechar" }]
        });
    }

    if (acao === "remover" && await confirmar("Remover contratante?", `${contratante.nomeExibicao} será removido.`, { textoConfirmar: "Remover", perigo: true })) {
        try {
            await contratanteService.removerContratante(contratante._id);
            toast("Contratante removido.", "sucesso");
            tabela.recarregar();
        } catch (erro) {
            toastErro(erro);
        }
    }
});
