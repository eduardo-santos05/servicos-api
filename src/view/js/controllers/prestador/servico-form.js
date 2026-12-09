// Tela 18: cadastro e edição de serviços do catálogo do prestador  ->  POST /servicos e PUT /servicos/:id
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { esc, param, opcoes } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";

await iniciarPainel({ area: "prestador", pagina: "servicos", titulo: "Cadastro de serviço" });

const form = $("#form-servico");
const campos = form.elements;
const id = param("id");
const perfil = await prestadorService.buscarMeuPerfil();
const servico = id ? await servicoService.buscarServico(id).catch(() => null) : null;
const categorias = perfil?.categorias ?? [];

campos.categoria.innerHTML = categorias.map(c => `<option${c.nome === servico?.categoria?.nome ? " selected" : ""}>${esc(c.nome)}</option>`).join("") || '<option value="">Cadastre categorias no perfil</option>';
campos.modalidadeAtendimento.innerHTML = opcoes("modalidadeAtendimento", servico?.modalidadeAtendimento ?? "presencial");
campos.tipoServico.innerHTML = opcoes("tipoServico", servico?.tipoServico ?? "pontual");
campos.modelo.innerHTML = opcoes("modelo", servico?.precificacao?.modelo ?? "fixo");

// Solicitações feitas por contratantes só podem ser alteradas por eles
const somenteLeitura = Boolean(servico) && !servicoService.ehDoCatalogo(servico);

if (somenteLeitura) {
    $("#aviso-edicao").classList.remove("oculto");
    form.querySelector("[type=submit]").disabled = true;
}

if (!categorias.length) {
    $("#aviso-categorias").classList.remove("oculto");
}

if (servico) {
    $("#titulo-pagina").textContent = "Editar serviço";
    campos.titulo.value = servico.titulo;
    campos.descricao.value = servico.descricao;
    campos.tags.value = (servico.tags ?? []).join(", ");
    campos.precoBase.value = servico.precificacao?.precoBase != null ? servico.precificacao.precoBase / 100 : "";
    campos.duracaoEstimadaMinutos.value = servico.precificacao?.duracaoEstimadaMinutos ?? "";
}

function alternarPreco() {
    $("#campo-preco").classList.toggle("oculto", campos.modelo.value === "sob_orcamento");
}

campos.modelo.addEventListener("change", alternarPreco);
alternarPreco();

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    if (somenteLeitura) {
        return;
    }

    if (!d.titulo || !d.descricao || !d.categoria) {
        erro.textContent = "Informe título, descrição e categoria.";
        return;
    }

    const categoria = categorias.find(c => c.nome === d.categoria);
    const precificacao = { modelo: d.modelo };

    if (d.modelo !== "sob_orcamento" && d.precoBase !== "") {
        precificacao.precoBase = Math.round(Number(d.precoBase) * 100); // em centavos
    }

    if (d.duracaoEstimadaMinutos !== "") {
        precificacao.duracaoEstimadaMinutos = Number(d.duracaoEstimadaMinutos);
    }

    const corpo = {
        titulo: d.titulo,
        descricao: d.descricao,
        categoria: categoria?.id ? { id: categoria.id, nome: categoria.nome } : { nome: d.categoria },
        tipoServico: d.tipoServico,
        modalidadeAtendimento: d.modalidadeAtendimento,
        precificacao,
        tags: d.tags ? d.tags.split(",").map(t => t.trim()).filter(Boolean) : []
    };

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => servico
            ? servicoService.atualizarServico(servico._id, corpo)
            : servicoService.cadastrarServico({ ...corpo, prestadorId: perfil?._id }));

        toast(servico ? "Serviço atualizado." : "Serviço salvo como rascunho. Publique-o em Meus serviços.", "sucesso");
        setTimeout(() => { location.href = "servicos.html"; }, 1000);
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
