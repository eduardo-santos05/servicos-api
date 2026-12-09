// Tela 31: denúncias e ocorrências  ->  GET /denuncias, PUT /denuncias/:id/providencia
import { $ } from "../../utils/dom.js";
import { esc, data, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel, avisoSemRota } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal } from "../../components/modal.js";
import { toast } from "../../components/toast.js";
import * as extrasService from "../../services/extrasService.js";

await iniciarPainel({ area: "admin", pagina: "denuncias", titulo: "Denúncias" });

if (!extrasService.DISPONIVEL) {
    avisoSemRota($(".painel-main"));
}

const tabela = iniciarTabela({
    carregar: () => extrasService.listarDenuncias(),
    filtrar: (d, f) => !f.status || d.status === f.status,
    vazioTitulo: "Nenhuma denúncia registrada",
    linha: (d) => `
        <tr data-id="${d._id}">
            <td style="max-width:360px">${esc(d.descricao)}${d.providencia ? `<br><span class="texto-pequeno">Providência: ${esc(d.providencia)}</span>` : ""}</td>
            <td><strong>${esc(d.denunciante)}</strong><br><span class="texto-pequeno">contra ${esc(d.denunciado)}</span></td>
            <td>${data(d.criadoEm)}</td>
            <td>${etiquetaStatus(d.status)}</td>
            <td><div class="acoes">${botaoAcao("providencia", "prancheta", "Registrar providência")}</div></td>
        </tr>`
});

tabela.aoAgir((acao, denuncia) => {
    abrirModal({
        titulo: "Registrar providência",
        conteudo: `
            <p class="texto-suave">${esc(denuncia.descricao)}</p>
            <div class="campo mt"><label for="d-providencia">Providência tomada</label><textarea id="d-providencia">${esc(denuncia.providencia)}</textarea></div>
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
