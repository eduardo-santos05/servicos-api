// Tela 13: meu perfil (contratante)  ->  GET /contratantes/meu-perfil, POST /contratantes, PUT /contratantes/:id
import { rota } from "../../config/api.js";
import { $, html, avatar, dadosFormulario, preencherFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { opcoes } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import * as contratanteService from "../../services/contratanteService.js";
import { temPerfil } from "../../services/sessaoService.js";

const { usuario } = await iniciarPainel({ area: "contratante", pagina: "perfil", titulo: "Meu perfil", exigePerfil: false });

const form = $("#form-perfil");
let perfil = await contratanteService.buscarMeuPerfil();

form.elements.tipoPessoa.innerHTML = opcoes("tipoPessoa", perfil?.tipoPessoa ?? "PF");

if (perfil) {
    preencherFormulario(form, { ...perfil, ...perfil.contato });
} else {
    $("#aviso-novo").classList.remove("oculto");
    preencherFormulario(form, { nomeExibicao: usuario.nome, razaoSocialOuNomeCompleto: usuario.nome });
}

function desenharFoto() {
    html($("#foto"), avatar(form.elements.nomeExibicao.value || usuario.nome, form.elements.fotoPerfilUrl.value, "g"));
}

form.elements.fotoPerfilUrl.addEventListener("change", desenharFoto);
desenharFoto();

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(form);
    const erro = $("#erro");
    erro.textContent = "";

    const corpo = {
        tipoPessoa: d.tipoPessoa,
        documento: d.documento,
        nomeExibicao: d.nomeExibicao,
        razaoSocialOuNomeCompleto: d.razaoSocialOuNomeCompleto,
        fotoPerfilUrl: d.fotoPerfilUrl,
        contato: { telefone: d.telefone, whatsapp: d.whatsapp, emailFaturamento: d.emailFaturamento }
    };

    try {
        const novo = !perfil;

        await comBotaoOcupado(form.querySelector("[type=submit]"), () => contratanteService.salvarMeuPerfil(perfil, corpo));
        perfil = await contratanteService.buscarMeuPerfil();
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
