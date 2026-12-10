// Confirmação de e-mail  ->  POST /confirmar-email (token do link) e POST /reenviar-confirmacao
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { toast } from "../../components/toast.js";
import { confirmarEmail, reenviarConfirmacao } from "../../services/extrasService.js";

iniciarPaginaAuth();

const titulo = $("#caixa h1");
const mensagem = $("#mensagem");
const form = $("#form-reenviar");

try {
    await confirmarEmail();
    titulo.textContent = "E-mail confirmado";
    mensagem.textContent = "Tudo certo! A sua conta está ativa. Faça login para continuar.";
    $("#entrar").classList.remove("oculto");
} catch (falha) {
    titulo.textContent = "Não foi possível confirmar";
    mensagem.textContent = `${falha.message} Informe o seu e-mail para receber um novo link.`;
    form.classList.remove("oculto");
}

form.addEventListener("submit", async evento => {
    evento.preventDefault();
    $("#erro").textContent = "";

    const { email } = dadosFormulario(form);

    if (!email) {
        $("#erro").textContent = "Informe o e-mail.";
        return;
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => reenviarConfirmacao(email));
        toast("Se houver uma conta aguardando confirmação, enviamos um novo link.", "sucesso");
    } catch (falha) {
        $("#erro").textContent = falha.message;
    }
});
