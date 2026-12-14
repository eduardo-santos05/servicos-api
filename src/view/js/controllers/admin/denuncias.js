// Tela 31: denúncias e ocorrências  ->  GET /denuncias, PUT /denuncias/:id/providencia
import { $ } from "../../utils/dom.js";
import { esc, data, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel, avisoSemRota } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal } from "../../components/modal.js";
import { toast } from "../../components/toast.js";
import * as extrasService from "../../services/extrasService.js";
import * as servicoService from "../../services/servicoService.js";

await iniciarPainel({ area: "admin", pagina: "denuncias", titulo: "Denúncias" });

if (!extrasService.DISPONIVEL) {
    avisoSemRota($(".painel-main"));
}

const tabela = iniciarTabela({
    carregar: filtros => filtros.status ? extrasService.buscarDenunciasPorStatus(filtros.status) : extrasService.listarDenuncias(),
    vazioTitulo: "Nenhuma denúncia registrada",
    linha: (d) => `
        <tr data-id="${d._id}">
            <td style="max-width:360px">${esc(d.descricao)}${d.providencia ? `<br><span class="texto-pequeno">Providência: ${esc(d.providencia)}</span>` : ""}</td>
            <td><strong>${esc(d.denunciante)}</strong><br><span class="texto-pequeno">contra ${esc(d.denunciado)}</span></td>
            <td>${data(d.criadoEm)}</td>
            <td>${etiquetaStatus(d.status)}</td>
            <td><div class="acoes">${botaoAcao("detalhes", "olho", "Ver detalhes")}${botaoAcao("providencia", "prancheta", "Registrar providência")}</div></td>
        </tr>`
});

tabela.aoAgir(async (acao, denuncia) => {
    if (acao === "detalhes") {
        try {
            const completa = await extrasService.buscarDenuncia(denuncia._id);
            // Denúncia sobre um serviço: mostra o comentário da avaliação para moderação
            const avaliacao = completa.servicoId
                ? await servicoService.buscarAvaliacao(completa.servicoId).catch(() => null)
                : null;
            const comentario = avaliacao?.feedback?.comentario?.texto;

            abrirModal({
                titulo: "Detalhes da denúncia",
                conteudo: `
                    <div class="coluna">
                        <p><strong>Denunciante:</strong> ${esc(completa.denunciante)}</p>
                        <p><strong>Denunciado:</strong> ${esc(completa.denunciado)}</p>
                        <p><strong>Descrição:</strong><br>${esc(completa.descricao).replace(/\n/g, "<br>")}</p>
                        <p><strong>Serviço relacionado:</strong> ${esc(completa.servicoId || "Não informado")}</p>
                        <p><strong>Data:</strong> ${data(completa.criadoEm)}</p>
                        <p><strong>Status:</strong> ${esc(completa.status)}</p>
                        <p><strong>Providência:</strong><br>${esc(completa.providencia || "Ainda não registrada").replace(/\n/g, "<br>")}</p>
                        ${comentario ? `<p><strong>Comentário da avaliação:</strong><br>${esc(comentario)}</p>` : ""}
                    </div>`,
                acoes: comentario ? [
                    { texto: "Fechar" },
                    { texto: "Ocultar comentário", classe: "btn-perigo", aoClicar: () => { pedirMotivo(completa.servicoId); } }
                ] : []
            });
        } catch (erro) {
            toast(erro.message, "erro");
        }
        return;
    }

    abrirModal({
        titulo: "Registrar providência",
        conteudo: `
            <p class="texto-suave">${esc(denuncia.descricao)}</p>
            <div class="campo mt"><label for="d-providencia">Providência tomada</label><textarea id="d-providencia" required>${esc(denuncia.providencia)}</textarea></div>
            <p class="form-erro" id="d-erro"></p>`,
        acoes: [
            { texto: "Cancelar" },
            {
                texto: "Registrar e resolver",
                classe: "btn-primario",
                aoClicar: async (modal) => {
                    const providencia = modal.querySelector("#d-providencia").value.trim();

                    if (!providencia) {
                        modal.querySelector("#d-erro").textContent = "Descreva a providência tomada.";
                        return false;
                    }

                    try {
                        await extrasService.registrarProvidencia(denuncia._id, providencia);
                        toast("Providência registrada.", "sucesso");
                        await tabela.recarregar();
                        $(`[data-id="${denuncia._id}"] .status`)?.classList.add("mudou");
                    } catch (erro) {
                        modal.querySelector("#d-erro").textContent = erro.message;
                        return false;
                    }
                }
            }
        ]
    });
});

function pedirMotivo(servicoId) {
    abrirModal({
        titulo: "Ocultar comentário?",
        conteudo: `
            <p class="texto-suave">O texto deixará de ser exibido e a nota continuará valendo. O autor receberá o motivo.</p>
            <div class="campo mt"><label for="d-motivo">Motivo</label><textarea id="d-motivo" required></textarea></div>
            <p class="form-erro" id="d-erro-motivo"></p>`,
        acoes: [
            { texto: "Voltar" },
            {
                texto: "Sim, ocultar",
                classe: "btn-perigo",
                aoClicar: async (modal) => {
                    try {
                        await servicoService.ocultarComentario(servicoId, modal.querySelector("#d-motivo").value.trim());
                        toast("Comentário ocultado.", "sucesso");
                    } catch (erro) {
                        modal.querySelector("#d-erro-motivo").textContent = erro.message;
                        return false;
                    }
                }
            }
        ]
    });
}
