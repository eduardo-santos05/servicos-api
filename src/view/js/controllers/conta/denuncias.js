// Tela 36: minhas denúncias  ->  POST /denuncias, GET /denuncias/minhas
import { $, html, vazio, carregando, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { esc, dataHora, etiquetaStatus, param } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { nomeDaParte, nomesDasPartes } from "../../components/listaServicos.js";
import { toast, toastErro } from "../../components/toast.js";
import * as extrasService from "../../services/extrasService.js";
import * as servicoService from "../../services/servicoService.js";

const { usuario } = await iniciarPainel({ area: "conta", pagina: "denuncias", titulo: "Minhas denúncias" });

const form = $("#form-denuncia");
const campos = form.elements;
const lista = $("#lista");

// Serviços dos quais o usuário participa, para vincular a denúncia (servicoId) e sugerir o denunciado
async function carregarServicos(papel, perfilId) {
    try {
        const servicos = papel === "contratante"
            ? await servicoService.listarDoContratante(perfilId)
            : servicoService.somenteAtendimentos(await servicoService.listarDoPrestador(perfilId));
        const nomes = await nomesDasPartes(servicos, papel);

        return servicos.map(s => ({ _id: s._id, titulo: s.titulo, outraParte: nomeDaParte(s, papel, nomes), papel }));
    } catch {
        return [];
    }
}

const servicos = [
    ...await carregarServicos("contratante", usuario.contratanteId),
    ...await carregarServicos("prestador", usuario.prestadorId)
];

campos.servicoId.innerHTML += servicos.map(s => `<option value="${s._id}">${esc(s.titulo)} · ${esc(s.outraParte)}</option>`).join("");

// Atalhos vindos de outras telas: denuncias.html?servico=...&denunciado=...
if (servicos.some(s => s._id === param("servico"))) {
    campos.servicoId.value = param("servico");
}

campos.denunciado.value = param("denunciado") ?? "";

let sugestao = "";

campos.servicoId.addEventListener("change", () => {
    const servico = servicos.find(s => s._id === campos.servicoId.value);

    // Sugere a outra parte do serviço, sem apagar o que o usuário já escreveu
    if (servico && (!campos.denunciado.value || campos.denunciado.value === sugestao)) {
        sugestao = servico.outraParte;
        campos.denunciado.value = sugestao;
    }
});

async function desenhar() {
    let denuncias = [];

    try {
        denuncias = await extrasService.listarMinhasDenuncias();
    } catch (erro) {
        toastErro(erro);
    }

    if (!denuncias.length) {
        return vazio(lista, "Nenhuma denúncia registrada", "As denúncias que você enviar aparecem aqui, com a resposta da equipe.", "bandeira");
    }

    html(lista, denuncias.map(d => {
        const servico = servicos.find(s => s._id === String(d.servicoId));

        return `
            <article class="item entrar" data-id="${d._id}">
                <div>
                    <div class="linha"><h3>Contra ${esc(d.denunciado)}</h3>${etiquetaStatus(d.status)}</div>
                    <p class="texto-suave" style="margin-top:6px;white-space:pre-line">${esc(d.descricao)}</p>
                    ${d.providencia ? `<p style="margin-top:8px"><strong>Providência:</strong> ${esc(d.providencia)}</p>` : ""}
                    <div class="item-meta">
                        <span><i data-icone="calendario" data-tamanho="14"></i>Registrada em ${dataHora(d.criadoEm)}</span>
                        ${servico ? `<span><i data-icone="maleta" data-tamanho="14"></i>${esc(servico.titulo)}</span>` : ""}
                        ${d.resolvidoEm ? `<span><i data-icone="check" data-tamanho="14"></i>Resolvida em ${dataHora(d.resolvidoEm)}</span>` : ""}
                    </div>
                </div>
            </article>`;
    }).join(""));
}

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    if (!d.denunciado) {
        erro.textContent = "Informe quem está sendo denunciado.";
        return;
    }

    if (d.descricao.length < 20) {
        erro.textContent = "Descreva o que aconteceu com pelo menos 20 caracteres.";
        return;
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => extrasService.registrarDenuncia(d));
        form.reset();
        sugestao = "";
        toast("Denúncia registrada. A equipe administrativa vai analisar.", "sucesso");
        await desenhar();
    } catch (falha) {
        erro.textContent = falha.message;
    }
});

carregando(lista);
await desenhar();
