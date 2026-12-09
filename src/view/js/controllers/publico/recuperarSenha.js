// Tela 33: recuperação de senha  ->  POST /recuperar-senha
import { $, comBotaoOcupado } from "../../utils/dom.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { solicitarRecuperacaoSenha } from "../../services/extrasService.js";

iniciarPaginaAuth();

const form = $("#form-recuperar");

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const email = form.elements.email.value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $("#erro").textContent = "Informe um e-mail válido.";
        return;
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => solicitarRecuperacaoSenha(email));
        $("#email-informado").textContent = email;
        $("#etapa-email").classList.add("oculto");
        $("#etapa-confirmacao").classList.remove("oculto");
        $("#etapa-confirmacao").classList.add("form-surgir");
    } catch (falha) {
        $("#erro").textContent = falha.message;
    }
});
