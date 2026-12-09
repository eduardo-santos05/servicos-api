// Tela 32: configurações da conta  ->  PUT /usuarios/:id (nome e e-mail), PUT /usuarios/:id/senha
import { rota } from "../../config/api.js";
import { $, $$, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { icone } from "../../utils/icones.js";
import { rotulo, dataHora } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import { atualizarMinhaConta } from "../../services/usuarioService.js";
import { encerrarSessao, obterToken } from "../../services/sessaoService.js";
import { alterarSenha, requisitosSenha } from "../../services/extrasService.js";

const { usuario } = await iniciarPainel({ area: "conta", pagina: "configuracoes", titulo: "Configurações" });

/* Dados da conta */
const formConta = $("#form-conta");
formConta.elements.nome.value = usuario.nome;
formConta.elements.email.value = usuario.email ?? "";

formConta.addEventListener("submit", async evento => {
    evento.preventDefault();
    $("#erro-conta").textContent = "";

    try {
        await comBotaoOcupado(formConta.querySelector("[type=submit]"), () => atualizarMinhaConta(usuario._id, dadosFormulario(formConta)));
        toast("Dados atualizados.", "sucesso");
    } catch (erro) {
        $("#erro-conta").textContent = erro.message;
    }
});

/* Alteração de senha */
const formSenha = $("#form-senha");

function validarSenha() {
    const requisitos = requisitosSenha(formSenha.elements.novaSenha.value);
    $("#requisitos").innerHTML = requisitos.map(r => `<li class="${r.ok ? "ok" : ""}">${icone(r.ok ? "check" : "x", 14)}${r.texto}</li>`).join("");
    return requisitos.every(r => r.ok);
}

formSenha.elements.novaSenha.addEventListener("input", validarSenha);
validarSenha();

formSenha.addEventListener("submit", async evento => {
    evento.preventDefault();

    const d = dadosFormulario(formSenha);
    const erro = $("#erro-senha");
    erro.textContent = "";

    if (!d.senhaAtual) {
        erro.textContent = "Informe a senha atual.";
    } else if (!validarSenha()) {
        erro.textContent = "A nova senha não atende aos requisitos.";
    } else if (d.novaSenha !== d.confirmacao) {
        erro.textContent = "As senhas não conferem.";
    } else {
        try {
            await alterarSenha(d.senhaAtual, d.novaSenha);
            formSenha.reset();
            validarSenha();
            toast("Senha alterada.", "sucesso");
        } catch (falha) {
            erro.textContent = falha.message;
        }
    }
});

/* Preferências (salvas no navegador) */
$$("[data-preferencia]").forEach(campo => {
    const chave = campo.dataset.preferencia;

    campo.checked = localStorage.getItem(chave) === "1";
    campo.addEventListener("change", () => {
        localStorage.setItem(chave, campo.checked ? "1" : "0");

        if (chave === "sidebarRecolhida") {
            document.body.classList.toggle("sidebar-recolhida", campo.checked);
        }

        toast("Preferência salva.", "sucesso");
    });
});

/* Segurança e sessão */
$("#perfis").textContent = (usuario.perfis ?? []).map(p => rotulo("perfis", p)).join(", ") || "Perfil ainda não criado";
$("#situacao").textContent = usuario.ativo === false ? "Inativa" : "Ativa";

// O token JWT traz a data de expiração no campo "exp"
try {
    const dados = JSON.parse(atob(obterToken().split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    $("#expira").textContent = dados.exp ? dataHora(dados.exp * 1000) : "—";
} catch {
    $("#expira").textContent = "—";
}

$("#encerrar").addEventListener("click", () => {
    encerrarSessao();
    location.href = rota("pages/publico/login.html");
});
