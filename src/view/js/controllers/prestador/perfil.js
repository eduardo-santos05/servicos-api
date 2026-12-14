// Tela 22: meu perfil profissional  ->  GET /prestadores/meu-perfil, POST /prestadores, PUT /prestadores/:id
import { rota } from "../../config/api.js";
import { $, html, avatar, dadosFormulario, preencherFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { esc, opcoes, etiquetaStatus, somenteDigitos } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { estrelas } from "../../components/estrelas.js";
import { urlPerfilPrestador } from "../../components/cardPrestador.js";
import { toast } from "../../components/toast.js";
import { prepararDocumento, mostrarDocumento } from "../../components/documento.js";
import { ligarSeletorDeFoto } from "../../components/editorFoto.js";
import { aplicarMascaras, validarMascaras } from "../../utils/mascaras.js";
import { ligarIdentidade, dadosDeIdentidade, corpoDeIdentidade, dadosDoOutroPerfil } from "../../components/identidadePerfil.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as contratanteService from "../../services/contratanteService.js";
import { listarCategoriasAtivas } from "../../services/extrasService.js";
import { ligarBuscaDeCep } from "../../components/buscaCep.js";
import { ligarSeletorDeCategorias } from "../../components/seletorCategorias.js";
import { temPerfil } from "../../services/sessaoService.js";

const { usuario } = await iniciarPainel({ area: "prestador", pagina: "perfil", titulo: "Perfil profissional", exigePerfil: false });

const form = $("#form-perfil");
const listaCertificacoes = $("#certificacoes");
let perfil = await prestadorService.buscarMeuPerfil();
let certificacoes = perfil?.certificacoes ? [...perfil.certificacoes] : [];

form.elements.tipoPessoa.innerHTML = opcoes("tipoPessoa", perfil?.tipoPessoa ?? "PF");

if (perfil) {
    preencherFormulario(form, {
        ...perfil,
        ...dadosDeIdentidade(perfil),
        ...perfil.contato,
        ...perfil.endereco,
        especialidades: (perfil.especialidades ?? []).join(", ")
    });

    $("#situacao").classList.remove("oculto");
    html($("#s-verificacao"), etiquetaStatus(perfil.statusVerificacao, "statusVerificacao"));
    html($("#s-media"), estrelas(perfil.metricas?.mediaAvaliacoes ?? 0, perfil.metricas?.totalAvaliacoes ?? 0));
    $("#s-concluidos").textContent = perfil.metricas?.servicosConcluidos ?? 0;

    // O perfil público existe mesmo antes da verificação (aparece como "não verificado")
    $("#ver-publico").href = urlPerfilPrestador(perfil._id);
    $("#ver-publico").classList.remove("oculto");
} else {
    $("#aviso-novo").classList.remove("oculto");

    // A mesma conta já informou esses dados no perfil de contratante: não pede de novo
    const contratante = temPerfil(usuario, "contratante") ? await contratanteService.buscarMeuPerfil().catch(() => null) : null;
    const doContratante = dadosDoOutroPerfil(contratante);

    if (doContratante) {
        preencherFormulario(form, {
            ...doContratante,
            emailComercial: contratante.contato?.emailFaturamento
        });
        $("#aviso-outro-perfil").classList.remove("oculto");
    } else {
        preencherFormulario(form, { razaoSocialOuNomeCompleto: usuario.nome });
    }
}

// A API grava o CEP só com números; a tela mostra 00000-000
const mostrarCep = () => { form.elements.cep.value = form.elements.cep.value.replace(/^(\d{5})(\d{3})$/, "$1-$2"); };
mostrarCep();

const identidade = ligarIdentidade(form);

const catalogo = await listarCategoriasAtivas().catch(() => {
    toast("Não foi possível carregar as categorias.", "erro");
    return [];
});
const seletorCategorias = ligarSeletorDeCategorias({ raiz: $("#seletor-categorias"), catalogo, selecionadas: perfil?.categorias ?? [] });

function desenharFoto() {
    html($("#foto"), avatar(form.elements.nomeExibicao.value || form.elements.razaoSocialOuNomeCompleto.value || usuario.nome, form.elements.fotoPerfilUrl.value, "g"));
}

function situacaoCertificacao(c) {
    if (c.novoDocumento) return ["neutro", "Comprovante a salvar"];
    if (c.verificado) return ["verificado", "Verificada"];
    if (c.rejeitado) return ["rejeitado", "Rejeitada"];
    return c._id ? ["pendente", "Em verificação"] : ["neutro", "Não salva"];
}

function desenharCertificacoes() {
    html(listaCertificacoes, certificacoes.map((c, i) => {
        const [classe, texto] = situacaoCertificacao(c);

        return `
        <div class="certificacao" data-indice="${i}">
            <div class="linha-editavel">
                <label class="sr" for="cert-nome-${i}">Nome da certificação</label><input id="cert-nome-${i}" class="entrada" data-campo="nome" value="${esc(c.nome)}" maxlength="150" placeholder="Nome da certificação" aria-label="Nome da certificação">
                <label class="sr" for="cert-codigo-${i}">Código ou número de registro (opcional)</label><input id="cert-codigo-${i}" class="entrada" data-campo="codigoRegistro" value="${esc(c.codigoRegistro)}" maxlength="60" placeholder="Código ou número de registro" aria-label="Código de registro">
                <div class="linha">
                    <span class="status ${classe}">${texto}</span>
                    <button class="btn btn-lixeira" type="button" data-remover aria-label="Remover certificação" title="Remover certificação"><i data-icone="lixeira" data-tamanho="22"></i></button>
                </div>
            </div>
            <div class="linha">
                <label class="texto-pequeno">Comprovante (PDF ou imagem) <input type="file" data-documento accept="application/pdf,image/jpeg,image/png,image/webp"></label>
                ${c.temDocumento || c.novoDocumento ? '<button class="btn btn-p btn-contorno" type="button" data-ver>Ver comprovante</button>' : '<span class="texto-pequeno">Nenhum arquivo enviado.</span>'}
            </div>
            ${c.rejeitado && c.motivoRejeicao ? `<p class="texto-pequeno">Motivo da rejeição: ${esc(c.motivoRejeicao)}</p>` : ""}
        </div>`;
    }).join("") || '<p class="texto-pequeno">Nenhuma certificação cadastrada.</p>');
}

listaCertificacoes.addEventListener("change", async evento => {
    const arquivo = evento.target.matches("[data-documento]") && evento.target.files[0];
    if (!arquivo) return;

    const c = certificacoes[evento.target.closest("[data-indice]").dataset.indice];

    try {
        c.novoDocumento = await prepararDocumento(arquivo);
        desenharCertificacoes();
        toast("Arquivo anexado. Clique em \"Salvar perfil\" para enviar.", "sucesso");
    } catch (falha) {
        evento.target.value = "";
        toast(falha.message, "erro");
    }
});

listaCertificacoes.addEventListener("click", async evento => {
    if (!evento.target.closest("[data-ver]")) return;

    const c = certificacoes[evento.target.closest("[data-indice]").dataset.indice];

    try {
        await mostrarDocumento(c.novoDocumento ?? await prestadorService.buscarDocumento(perfil._id, c._id), c.nome);
    } catch (falha) {
        toast(falha.message, "erro");
    }
});

// Mesma comparação da API (sem acentos, maiúsculas e espaços extras), para achar a certificação recém-salva
const chaveCertificacao = (c) => [c.nome, c.codigoRegistro].map(t => String(t ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/\s+/g, " ").trim().toLowerCase())
    .join("|");

// Envia os comprovantes anexados depois que o perfil foi salvo; devolve os que falharam
async function enviarComprovantes(anexadas) {
    const falhas = [];

    for (const c of anexadas) {
        const salva = perfil.certificacoes.find(x => chaveCertificacao(x) === chaveCertificacao(c));

        try {
            await prestadorService.enviarDocumento(perfil._id, salva._id, c.novoDocumento);
        } catch (falha) {
            falhas.push({ chave: chaveCertificacao(c), documento: c.novoDocumento, mensagem: falha.message });
        }
    }

    return falhas;
}

listaCertificacoes.addEventListener("input", evento => {
    const linha = evento.target.closest("[data-indice]");
    if (!evento.target.dataset.campo) return;
    certificacoes[linha.dataset.indice][evento.target.dataset.campo] = evento.target.value;
});

listaCertificacoes.addEventListener("click", evento => {
    if (evento.target.closest("[data-remover]")) {
        certificacoes.splice(evento.target.closest("[data-indice]").dataset.indice, 1);
        desenharCertificacoes();
    }
});

$("#nova-certificacao").addEventListener("click", () => {
    certificacoes.push({ nome: "", codigoRegistro: "", verificado: false });
    desenharCertificacoes();
    listaCertificacoes.querySelector(`[data-indice="${certificacoes.length - 1}"] input`).focus();
});

ligarSeletorDeFoto({
    campo: form.elements.fotoPerfilUrl,
    botaoEscolher: $("#escolher-foto"),
    botaoRemover: $("#remover-foto"),
    aoMudar: desenharFoto,
    aoErro: mensagem => toast(mensagem, "erro")
});
form.elements.nomeExibicao.addEventListener("input", desenharFoto);
form.elements.razaoSocialOuNomeCompleto.addEventListener("input", desenharFoto);
aplicarMascaras(form);
ligarBuscaDeCep({ form, aviso: $("#cep-aviso") });
desenharFoto();
desenharCertificacoes();

const separar = (texto) => texto.split(",").map(t => t.trim()).filter(Boolean);

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    const erroMascara = validarMascaras(form) || identidade.validar();

    if (erroMascara) {
        erro.textContent = erroMascara;
        return;
    }

    // Linhas totalmente vazias são ignoradas; código sem nome é avisado, para não sumir sem explicação
    const informadas = certificacoes.filter(c => c.nome?.trim() || c.codigoRegistro?.trim());

    if (informadas.some(c => !c.nome?.trim())) {
        erro.textContent = "Informe o nome de todas as certificações.";
        return;
    }

    const corpo = {
        ...corpoDeIdentidade(d),
        biografia: d.biografia,
        fotoPerfilUrl: d.fotoPerfilUrl,
        contato: { telefone: somenteDigitos(d.telefone), whatsapp: somenteDigitos(d.whatsapp), emailComercial: d.emailComercial },
        endereco: { cep: d.cep, logradouro: d.logradouro, numero: d.numero, bairro: d.bairro, cidade: d.cidade, estado: d.estado.toUpperCase() },
        categorias: seletorCategorias.valores(),
        especialidades: separar(d.especialidades),
        certificacoes: informadas.map(({ _id, nome, codigoRegistro }) => ({ _id, nome, codigoRegistro }))
    };

    try {
        const novo = !perfil;

        await comBotaoOcupado(form.querySelector("[type=submit]"), () => prestadorService.salvarMeuPerfil(perfil, corpo));
        perfil = await prestadorService.buscarMeuPerfil();

        const anexadas = informadas.filter(c => c.novoDocumento);
        const falhas = await enviarComprovantes(anexadas);
        if (anexadas.length) perfil = await prestadorService.buscarMeuPerfil();

        // Mostra os dados como foram gravados (já normalizados pela API)
        seletorCategorias.definir(perfil.categorias);
        preencherFormulario(form, { ...perfil.endereco });
        mostrarCep();
        certificacoes = (perfil.certificacoes ?? []).map(c => ({ ...c, novoDocumento: falhas.find(x => x.chave === chaveCertificacao(c))?.documento }));
        desenharCertificacoes();
        form.elements.especialidades.value = (perfil.especialidades ?? []).join(", ");
        toast(novo ? "Perfil profissional criado. Aguarde a verificação." : "Perfil atualizado.", "sucesso");

        if (falhas.length) {
            erro.textContent = `O perfil foi salvo, mas houve falha no envio do comprovante: ${falhas[0].mensagem}`;
        } else if (novo) {
            setTimeout(() => { location.href = rota("pages/prestador/dashboard.html"); }, 1000);
        }
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
