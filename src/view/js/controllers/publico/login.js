// Tela 4: login  ->  POST /login
import { CONFIG, rota } from "../../config/api.js";
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { param } from "../../utils/formatar.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { entrar, areaInicial } from "../../services/sessaoService.js";

iniciarPaginaAuth();

const form = $("#form-login");
const erro = $("#erro");

if (CONFIG.MODO_DEMO) {
    $("#contas-demo").innerHTML = `
        <div class="aviso">
            <span>Contas de exemplo (qualquer senha):
                <a href="#" data-conta="contratante@demo.com">contratante</a> ·
                <a href="#" data-conta="prestador@demo.com">prestador</a> ·
                <a href="#" data-conta="admin@demo.com">administrador</a>
            </span>
        </div>`;

    $("#contas-demo").addEventListener("click", evento => {
        const conta = evento.target.closest("[data-conta]");

        if (conta) {
            evento.preventDefault();
            form.elements.email.value = conta.dataset.conta;
            form.elements.senha.value = "demonstracao";
        }
    });
}

form.addEventListener("submit", async evento => {
    evento.preventDefault();
    erro.textContent = "";

    const { email, senha } = dadosFormulario(form);

    if (!email || !senha) {
        erro.textContent = "Informe o e-mail e a senha.";
        return;
    }

    try {
        const usuario = await comBotaoOcupado(form.querySelector("[type=submit]"), () => entrar(email, senha));
        const voltar = param("voltar");

        location.href = rota(voltar && !voltar.includes("//") ? voltar : areaInicial(usuario));
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
