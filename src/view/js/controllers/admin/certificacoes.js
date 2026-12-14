// Análise de certificações  ->  GET /prestadores/certificacoes, GET .../documento, PUT /prestadores/:id/certificacoes/:certificacaoId
import { $ } from "../../utils/dom.js";
import { esc } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { urlPerfilPrestador } from "../../components/cardPrestador.js";
import { mostrarDocumento } from "../../components/documento.js";
import { toast, toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";

await iniciarPainel({ area: "admin", pagina: "certificacoes", titulo: "Certificações" });

const SITUACOES = { pendente: ["pendente", "Em verificação"], aprovada: ["verificado", "Aprovada"], rejeitada: ["rejeitado", "Rejeitada"] };

const tabela = iniciarTabela({
    carregar: () => prestadorService.listarCertificacoes(),
    filtrar: (c, f) => (!f.situacao || c.situacao === f.situacao) && `${c.prestadorNome} ${c.nome} ${c.codigoRegistro ?? ""}`.toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhuma certificação nesta situação",
    linha: (c) => `
        <tr data-id="${c._id}">
            <td><a href="${urlPerfilPrestador(c.prestadorId)}" target="_blank" rel="noopener">${esc(c.prestadorNome)}</a></td>
            <td>${esc(c.nome)}</td>
            <td>${esc(c.codigoRegistro || "—")}</td>
            <td>${c.temDocumento ? '<button class="btn btn-p btn-contorno" data-acao="ver">Ver</button>' : '<span class="texto-pequeno">Não enviado</span>'}</td>
            <td><span class="status ${SITUACOES[c.situacao][0]}">${SITUACOES[c.situacao][1]}</span></td>
            <td><div class="acoes">
                ${c.situacao !== "aprovada" ? botaoAcao("aprovar", "check", "Aprovar certificação") : ""}
                ${c.situacao !== "rejeitada" ? botaoAcao("rejeitar", "x", "Rejeitar certificação") : ""}
            </div></td>
        </tr>`
});

async function avaliar(c, situacao, motivo) {
    try {
        await prestadorService.avaliarCertificacao(c.prestadorId, c._id, { situacao, motivo, documentoEnviadoEm: c.documentoEnviadoEm });
        toast(situacao === "aprovada" ? "Certificação aprovada." : "Certificação rejeitada.", "sucesso");
        tabela.recarregar();
        return true;
    } catch (erro) {
        toastErro(erro);
        tabela.recarregar();
        return false;
    }
}

tabela.aoAgir(async (acao, c) => {
    if (acao === "ver") {
        try {
            await mostrarDocumento(await prestadorService.buscarDocumento(c.prestadorId, c._id), `${c.prestadorNome}: ${c.nome}`);
        } catch (erro) {
            toastErro(erro);
        }
    }

    if (acao === "aprovar") {
        const aviso = c.temDocumento ? "" : " Atenção: nenhum comprovante foi enviado.";

        if (await confirmar("Aprovar certificação?", `"${c.nome}" de ${c.prestadorNome}.${aviso}`, { textoConfirmar: "Aprovar" })) {
            await avaliar(c, "aprovada");
        }
    }

    if (acao === "rejeitar") {
        abrirModal({
            titulo: "Rejeitar certificação",
            conteudo: `
                <p class="texto-suave">${esc(c.nome)}</p>
                <div class="campo mt"><label for="m-motivo">Motivo (o prestador verá)</label><textarea id="m-motivo" maxlength="300" required></textarea></div>`,
            acoes: [
                { texto: "Cancelar" },
                {
                    texto: "Rejeitar",
                    classe: "btn-perigo",
                    aoClicar: (modal) => {
                        const motivo = modal.querySelector("#m-motivo").value.trim();
                        if (!motivo) {
                            toast("Informe o motivo da rejeição.", "erro");
                            return false;
                        }
                        return avaliar(c, "rejeitada", motivo);
                    }
                }
            ]
        });
    }
});
