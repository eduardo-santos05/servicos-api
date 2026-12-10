// Tela 5: cadastro  ->  POST /cadastro e, em seguida, POST /login
import { rota } from "../../config/api.js";
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { param } from "../../utils/formatar.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { cadastrar, entrar, entrarComGoogle, areaInicial } from "../../services/sessaoService.js";
import { reenviarConfirmacao } from "../../services/extrasService.js";
import { toast } from "../../components/toast.js";
import { montarBotaoGoogle } from "../../components/botaoGoogle.js";

iniciarPaginaAuth();

const form = $("#form-cadastro");
const erro = $("#erro");

if (param("perfil") === "prestador") {
    form.elements.perfil.value = "prestador";
}

// Cadastro com Google: usa o perfil escolhido abaixo; não precisa de senha nem de confirmar o e-mail
montarBotaoGoogle({
    texto: "signup_with",
    aoEntrar: async credencial => {
        erro.textContent = "";

        if (!form.elements.termos.checked) {
            erro.textContent = "Para continuar com Google, aceite antes os termos de uso e a política de privacidade.";
            form.elements.termos.focus();
            return;
        }

        try {
            const perfil = form.elements.perfil.value;
            const { usuario, novo } = await entrarComGoogle(credencial);

            if (novo) {
                localStorage.setItem("perfilPretendido", perfil);
                location.href = rota(perfil === "prestador" ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html");
            } else {
                // O e-mail já tinha conta: a conta Google foi vinculada e a pessoa entra normalmente
                location.href = rota(areaInicial(usuario));
            }
        } catch (falha) {
            erro.textContent = falha.message;
        }
    }
});

form.addEventListener("submit", async evento => {
    evento.preventDefault();
    erro.textContent = "";

    const dados = dadosFormulario(form);

    if (!dados.nome || !dados.email) {
        erro.textContent = "Preencha nome e e-mail.";
        return;
    }

    if (dados.senha.length < 8) {
        erro.textContent = "A senha precisa ter pelo menos 8 caracteres.";
        return;
    }

    if (dados.senha !== dados.confirmacao) {
        erro.textContent = "As senhas não conferem.";
        return;
    }

    if (!form.elements.termos.checked) {
        erro.textContent = "É preciso aceitar os termos de uso e a política de privacidade.";
        return;
    }

    try {
        const criado = await comBotaoOcupado(form.querySelector("[type=submit]"), () => cadastrar(dados));

        // O perfil escolhido é criado na tela "Meu perfil" (POST /contratantes ou POST /prestadores)
        localStorage.setItem("perfilPretendido", dados.perfil);

        // Com a API real a conta só entra depois de confirmar o e-mail
        if (criado?.confirmacaoPendente) {
            mostrarConfirmacaoPendente(dados.email);
            return;
        }

        await entrar(dados.email, dados.senha);
        location.href = rota(dados.perfil === "prestador" ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html");
    } catch (falha) {
        erro.textContent = falha.message;
    }
});

function mostrarConfirmacaoPendente(email) {
    const caixa = form.closest(".auth-caixa");

    caixa.innerHTML = `
        <h1>Confirme o seu e-mail</h1>
        <p>Enviamos um link de confirmação para <strong></strong>. Abra o e-mail e clique no link para ativar a sua conta. O link vale por 24 horas.</p>
        <div class="aviso"><span>Não encontrou? Confira a caixa de spam ou envie o link de novo.</span></div>
        <button class="btn btn-contorno btn-bloco" type="button" id="reenviar">Reenviar e-mail de confirmação</button>
        <p class="auth-rodape"><a href="login.html">Ir para o login</a></p>`;
    caixa.querySelector("strong").textContent = email;

    caixa.querySelector("#reenviar").addEventListener("click", async evento => {
        try {
            await comBotaoOcupado(evento.currentTarget, () => reenviarConfirmacao(email));
            toast("Enviamos um novo link de confirmação.", "sucesso");
        } catch (falha) {
            toast(falha.message, "erro");
        }
    });
}
