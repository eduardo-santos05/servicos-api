// Tela 13: meu perfil (contratante)  ->  GET /contratantes/meu-perfil, POST /contratantes, PUT /contratantes/:id
import { rota } from "../../config/api.js";
import { $, html, avatar, dadosFormulario, preencherFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { opcoes, somenteDigitos } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import { ligarSeletorDeFoto } from "../../components/editorFoto.js";
import { aplicarMascaras, validarMascaras } from "../../utils/mascaras.js";
import { ligarIdentidade, dadosDeIdentidade, corpoDeIdentidade, dadosDoOutroPerfil } from "../../components/identidadePerfil.js";
import * as contratanteService from "../../services/contratanteService.js";
import * as prestadorService from "../../services/prestadorService.js";
import { temPerfil } from "../../services/sessaoService.js";
import { ligarEnderecos } from "./enderecos.js";

const { usuario } = await iniciarPainel({ area: "contratante", pagina: "perfil", titulo: "Meu perfil", exigePerfil: false });

const form = $("#form-perfil");
let perfil = await contratanteService.buscarMeuPerfil();

form.elements.tipoPessoa.innerHTML = opcoes("tipoPessoa", perfil?.tipoPessoa ?? "PF");

if (perfil) {
    preencherFormulario(form, { ...perfil, ...dadosDeIdentidade(perfil), ...perfil.contato });
} else {
    $("#aviso-novo").classList.remove("oculto");

    // A mesma conta já informou esses dados no perfil de prestador: não pede de novo
    const prestador = temPerfil(usuario, "prestador") ? await prestadorService.buscarMeuPerfil().catch(() => null) : null;
    const doPrestador = dadosDoOutroPerfil(prestador);

    if (doPrestador) {
        preencherFormulario(form, { ...doPrestador, emailFaturamento: prestador.contato?.emailComercial });
        $("#aviso-outro-perfil").classList.remove("oculto");
    } else {
        preencherFormulario(form, { razaoSocialOuNomeCompleto: usuario.nome });
    }
}

const identidade = ligarIdentidade(form);

function desenharFoto() {
    html($("#foto"), avatar(form.elements.nomeExibicao.value || form.elements.razaoSocialOuNomeCompleto.value || usuario.nome, form.elements.fotoPerfilUrl.value, "g"));
}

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
desenharFoto();

const enderecos = ligarEnderecos({
    obterPerfil: () => perfil,
    aoMudar: async () => { perfil = await contratanteService.buscarMeuPerfil(); }
});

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

    const corpo = {
        ...corpoDeIdentidade(d),
        fotoPerfilUrl: d.fotoPerfilUrl,
        contato: { telefone: somenteDigitos(d.telefone), whatsapp: somenteDigitos(d.whatsapp), emailFaturamento: d.emailFaturamento }
    };

    try {
        const novo = !perfil;

        await comBotaoOcupado(form.querySelector("[type=submit]"), () => contratanteService.salvarMeuPerfil(perfil, corpo));
        perfil = await contratanteService.buscarMeuPerfil();
        enderecos.desenhar();
        toast(novo ? "Perfil de contratante criado." : "Informações atualizadas.", "sucesso");

        if (novo) {
            // Quem escolheu "ambos" no cadastro segue para o perfil profissional
            const proximo = localStorage.getItem("perfilPretendido") === "ambos" && !temPerfil(usuario, "prestador")
                ? "pages/prestador/perfil.html"
                : "pages/contratante/dashboard.html";

            setTimeout(() => { location.href = rota(proximo); }, 1000);
        }
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
