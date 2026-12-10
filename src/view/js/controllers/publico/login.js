// Tela 4: login  ->  POST /login
import { CONFIG, rota } from "../../config/api.js";
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { param } from "../../utils/formatar.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { entrar, entrarComGoogle, areaInicial } from "../../services/sessaoService.js";
import { reenviarConfirmacao } from "../../services/extrasService.js";
import { toast } from "../../components/toast.js";
import { montarBotaoGoogle } from "../../components/botaoGoogle.js";

iniciarPaginaAuth();

// Mensagem deixada ao inativar ou pedir a exclusão da conta
const avisoSaida = sessionStorage.getItem("avisoSaida");

if (avisoSaida) {
    sessionStorage.removeItem("avisoSaida");
    toast(avisoSaida, "sucesso");
}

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

// Entrar com Google: conta nova vai completar o perfil; conta existente vai para o painel
montarBotaoGoogle({
    texto: "signin_with",
    aoEntrar: async credencial => {
        erro.textContent = "";

        try {
            const { usuario, novo } = await entrarComGoogle(credencial);
            const voltar = param("voltar");

            if (novo) {
                location.href = rota("pages/contratante/perfil.html");
            } else {
                location.href = rota(voltar && !voltar.includes("//") ? voltar : areaInicial(usuario));
            }
        } catch (falha) {
            erro.textContent = falha.message;
        }
    }
});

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

        // E-mail ainda não confirmado: oferece o reenvio do link
        if (falha.codigo === "email_nao_confirmado") {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "btn btn-contorno btn-p";
            botao.style.marginTop = "8px";
            botao.textContent = "Reenviar e-mail de confirmação";
            botao.addEventListener("click", async () => {
                try {
                    await comBotaoOcupado(botao, () => reenviarConfirmacao(email));
                    toast("Enviamos um novo link de confirmação.", "sucesso");
                } catch (falhaReenvio) {
                    toast(falhaReenvio.message, "erro");
                }
            });
            erro.append(document.createElement("br"), botao);
        }
    }
});
