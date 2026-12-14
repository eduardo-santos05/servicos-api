// Tela 8: solicitar contratação  ->  POST /servicos
import { $, html, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { esc, param, opcoes, rotulo, moeda, enderecoEmLinha } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";
import * as contratanteService from "../../services/contratanteService.js";

await iniciarPainel({ area: "contratante", pagina: "encontrar", titulo: "Solicitar contratação" });

const form = $("#form-solicitar");
const campos = form.elements;
// Prestadores rejeitados não recebem solicitações; os verificados aparecem primeiro
const prestadores = prestadorService.verificadosPrimeiro(prestadorService.aceitamSolicitacoes(await prestadorService.listarPrestadores().catch(() => [])));
// Solicitação iniciada a partir de um serviço publicado no perfil do prestador (?servico=...)
const modelo = param("servico") ? await servicoService.buscarServico(param("servico")).catch(() => null) : null;

campos.prestadorId.innerHTML = '<option value="">Selecione um profissional</option>' + prestadores.map(p => `<option value="${p._id}">${esc(p.nomeExibicao)}</option>`).join("");
campos.prestadorId.value = param("prestador") ?? modelo?.prestadorId ?? "";
campos.tipoServico.innerHTML = opcoes("tipoServico", "pontual");
campos.modalidadeAtendimento.innerHTML = opcoes("modalidadeAtendimento", "presencial");
campos.modelo.innerHTML = opcoes("modelo", "sob_orcamento");

function prestadorEscolhido() {
    return prestadores.find(p => p._id === campos.prestadorId.value);
}

function atualizarCategorias() {
    const categorias = prestadorEscolhido()?.categorias ?? [];
    campos.categoria.innerHTML = categorias.map(c => `<option>${esc(c.nome)}</option>`).join("") || '<option value="">Escolha o profissional</option>';
}

function atualizarResumo() {
    const d = dadosFormulario(form);

    $("#campo-local").classList.toggle("oculto", d.modalidadeAtendimento === "remoto");
    $("#campo-endereco").classList.toggle("oculto", d.modalidadeAtendimento === "remoto" || !enderecosSalvos.length);
    $("#campo-preco").classList.toggle("oculto", d.modelo === "sob_orcamento");

    html($("#resumo"), `
        <div><span>Profissional</span><strong>${esc(prestadorEscolhido()?.nomeExibicao ?? "—")}</strong></div>
        <div><span>Serviço</span><strong>${esc(d.titulo || "—")}</strong></div>
        <div><span>Categoria</span><strong>${esc(d.categoria || "—")}</strong></div>
        <div><span>Modalidade</span><strong>${rotulo("modalidadeAtendimento", d.modalidadeAtendimento)}</strong></div>
        <div><span>Período</span><strong>${esc(d.periodo || "A combinar")}</strong></div>
        <div><span>Local</span><strong>${esc(d.modalidadeAtendimento === "remoto" ? "Remoto" : d.local || "A combinar")}</strong></div>
        <div><span>Valor</span><strong>${d.modelo === "sob_orcamento" ? "Sob orçamento" : moeda(Math.round(Number(d.precoBase || 0) * 100))}</strong></div>`);
}

campos.prestadorId.addEventListener("change", atualizarCategorias);
form.addEventListener("input", atualizarResumo);
atualizarCategorias();

// Endereços cadastrados no perfil: o principal já vem escolhido e preenche o local (texto editável).
// O serviço guarda o texto no momento da solicitação, então mudar o endereço depois não altera o histórico.
const enderecosSalvos = (await contratanteService.buscarMeuPerfil().catch(() => null))?.enderecos ?? [];

if (enderecosSalvos.length) {
    const principal = Math.max(0, enderecosSalvos.findIndex(e => e.principal));

    $("#campo-endereco").classList.remove("oculto");
    campos.enderecoId.innerHTML = enderecosSalvos.map((e, i) => `<option value="${i}">${esc(e.apelido || "Endereço")} — ${esc(enderecoEmLinha(e))}</option>`).join("") + '<option value="outro">Outro endereço</option>';
    campos.enderecoId.value = String(principal);
    campos.local.value = enderecoEmLinha(enderecosSalvos[principal]);

    campos.enderecoId.addEventListener("change", () => {
        campos.local.value = campos.enderecoId.value === "outro" ? "" : enderecoEmLinha(enderecosSalvos[Number(campos.enderecoId.value)]);
        atualizarResumo();

        if (campos.enderecoId.value === "outro") {
            campos.local.focus();
        }
    });
} else {
    $("#local-dica").innerHTML = 'Usado quando o atendimento é presencial ou híbrido. Dica: cadastre seus endereços no <a href="perfil.html">perfil</a> para escolher aqui.';
}

if (modelo) {
    campos.titulo.value = modelo.titulo;
    campos.categoria.value = modelo.categoria?.nome ?? "";
    campos.tipoServico.value = modelo.tipoServico ?? "pontual";
    campos.modalidadeAtendimento.value = modelo.modalidadeAtendimento;
    campos.modelo.value = modelo.precificacao?.modelo ?? "sob_orcamento";
    campos.precoBase.value = modelo.precificacao?.precoBase != null ? modelo.precificacao.precoBase / 100 : "";
    campos.tags.value = (modelo.tags ?? []).join(", ");
}

atualizarResumo();

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    if (!d.prestadorId || !d.titulo || !d.descricao || !d.categoria) {
        erro.textContent = "Escolha o profissional e informe o serviço, a categoria e a descrição.";
        return;
    }

    const categoria = prestadorEscolhido().categorias.find(c => c.nome === d.categoria);
    const precificacao = { modelo: d.modelo };

    if (d.modelo !== "sob_orcamento" && d.precoBase !== "") {
        precificacao.precoBase = Math.round(Number(d.precoBase) * 100); // em centavos
    }

    const corpo = {
        prestadorId: d.prestadorId,
        titulo: d.titulo,
        descricao: d.descricao,
        categoria: categoria?.id ? { id: categoria.id, nome: categoria.nome } : { nome: d.categoria },
        tipoServico: d.tipoServico,
        modalidadeAtendimento: d.modalidadeAtendimento,
        precificacao,
        tags: d.tags ? d.tags.split(",").map(t => t.trim()).filter(Boolean) : []
    };

    // Local e período têm campos próprios no serviço
    if (d.modalidadeAtendimento !== "remoto" && d.local) {
        corpo.localAtendimento = d.local;
    }

    if (d.periodo) {
        corpo.periodoDesejado = d.periodo;
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => servicoService.solicitarServico(corpo));
        toast("Solicitação enviada ao prestador.", "sucesso");
        setTimeout(() => { location.href = "solicitacoes.html"; }, 1100);
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
