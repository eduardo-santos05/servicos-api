// Comportamentos comuns das telas de login, cadastro e senha
import { icone, hidratarIcones } from "../utils/icones.js";
import { logo, faixaDemo } from "./cabecalho.js";
import { iniciarAssistencia } from "./assistencia.js";

export function iniciarPaginaAuth() {
    document.querySelector("#auth-logo").innerHTML = logo();
    hidratarIcones();
    faixaDemo();
    iniciarAssistencia();

    // Opção para visualizar a senha
    document.querySelectorAll("[data-ver-senha]").forEach(botao => {
        botao.addEventListener("click", () => {
            const campo = document.getElementById(botao.dataset.verSenha);
            const visivel = campo.type === "text";

            campo.type = visivel ? "password" : "text";
            botao.innerHTML = icone(visivel ? "olho" : "olhoFechado", 18);
        });
    });
}
