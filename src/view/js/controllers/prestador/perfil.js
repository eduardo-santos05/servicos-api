// Tela 22: meu perfil profissional  ->  GET /prestadores/meu-perfil, POST /prestadores, PUT /prestadores/:id
import { rota } from "../../config/api.js";
import { $, html, avatar, dadosFormulario, preencherFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { esc, opcoes, etiquetaStatus, somenteDigitos } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { estrelas } from "../../components/estrelas.js";
import { urlPerfilPrestador } from "../../components/cardPrestador.js";
import { toast } from "../../components/toast.js";
import { ligarSeletorDeFoto } from "../../components/editorFoto.js";
import { aplicarMascaras, validarMascaras } from "../../utils/mascaras.js";
import * as prestadorService from "../../services/prestadorService.js";

const { usuario } = await iniciarPainel({ area: "prestador", pagina: "perfil", titulo: "Perfil profissional", exigePerfil: false });

const form = $("#form-perfil");
const listaCertificacoes = $("#certificacoes");
let perfil = await prestadorService.buscarMeuPerfil();
let certificacoes = perfil?.certificacoes ? [...perfil.certificacoes] : [];

form.elements.tipoPessoa.innerHTML = opcoes("tipoPessoa", perfil?.tipoPessoa ?? "PF");

if (perfil) {
    preencherFormulario(form, {
        ...perfil,
        ...perfil.contato,
        ...perfil.endereco,
        categorias: (perfil.categorias ?? []).map(c => c.nome).join(", "),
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
    preencherFormulario(form, { nomeExibicao: usuario.nome, razaoSocialOuNomeCompleto: usuario.nome });
}

function desenharFoto() {
    html($("#foto"), avatar(form.elements.nomeExibicao.value || usuario.nome, form.elements.fotoPerfilUrl.value, "g"));
}

function desenharCertificacoes() {
    html(listaCertificacoes, certificacoes.map((c, i) => `
        <div class="linha-editavel" data-indice="${i}">
            <input class="entrada" data-campo="nome" value="${esc(c.nome)}" placeholder="Nome da certificação" aria-label="Nome da certificação">
            <input class="entrada" data-campo="codigoRegistro" value="${esc(c.codigoRegistro)}" placeholder="Código de registro" aria-label="Código de registro">
            <div class="linha">
                <span class="status ${c.verificado ? "verificado" : "pendente"}">${c.verificado ? "Verificada" : "Em verificação"}</span>
                <button class="btn btn-fantasma btn-icone" type="button" data-remover aria-label="Remover certificação"><i data-icone="lixeira" data-tamanho="16"></i></button>
            </div>
        </div>`).join("") || '<p class="texto-pequeno">Nenhuma certificação cadastrada.</p>');
}

listaCertificacoes.addEventListener("input", evento => {
    const linha = evento.target.closest("[data-indice]");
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
});

ligarSeletorDeFoto({
    campo: form.elements.fotoPerfilUrl,
    botaoEscolher: $("#escolher-foto"),
    botaoRemover: $("#remover-foto"),
    aoMudar: desenharFoto,
    aoErro: mensagem => toast(mensagem, "erro")
});
form.elements.nomeExibicao.addEventListener("input", desenharFoto);
aplicarMascaras(form);
desenharFoto();
desenharCertificacoes();

const separar = (texto) => texto.split(",").map(t => t.trim()).filter(Boolean);

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    const erroMascara = validarMascaras(form);

    if (erroMascara) {
        erro.textContent = erroMascara;
        return;
    }

    const corpo = {
        tipoPessoa: d.tipoPessoa,
        documento: somenteDigitos(d.documento),
        nomeExibicao: d.nomeExibicao,
        razaoSocialOuNomeCompleto: d.razaoSocialOuNomeCompleto,
        biografia: d.biografia,
        fotoPerfilUrl: d.fotoPerfilUrl,
        contato: { telefone: somenteDigitos(d.telefone), whatsapp: somenteDigitos(d.whatsapp), emailComercial: d.emailComercial },
        endereco: { cep: d.cep, logradouro: d.logradouro, numero: d.numero, bairro: d.bairro, cidade: d.cidade, estado: d.estado.toUpperCase() },
        // Mantém o id das categorias já vinculadas
        categorias: separar(d.categorias).map(nome => (perfil?.categorias ?? []).find(c => c.nome === nome) ?? { nome }),
        especialidades: separar(d.especialidades),
        certificacoes: certificacoes.filter(c => c.nome.trim())
    };

    try {
        const novo = !perfil;

        await comBotaoOcupado(form.querySelector("[type=submit]"), () => prestadorService.salvarMeuPerfil(perfil, corpo));
        perfil = await prestadorService.buscarMeuPerfil();
        toast(novo ? "Perfil profissional criado. Aguarde a verificação." : "Perfil atualizado.", "sucesso");

        if (novo) {
            setTimeout(() => { location.href = rota("pages/prestador/dashboard.html"); }, 1000);
        }
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
