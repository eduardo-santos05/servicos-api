// Tela 5: cadastro  ->  POST /cadastro e, em seguida, POST /login
import { rota } from "../../config/api.js";
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { param } from "../../utils/formatar.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { cadastrar, entrar, entrarComGoogle, areaInicial } from "../../services/sessaoService.js";
import { requisitosSenha, reenviarConfirmacao } from "../../services/extrasService.js";
import { toast } from "../../components/toast.js";
import { icone } from "../../utils/icones.js";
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

function validarSenha() {
    const requisitos = requisitosSenha(form.elements.senha.value);
    const lista = $("#requisitos-senha");
    lista.innerHTML = requisitos.map(r => `<li class="${r.ok ? "ok" : ""}">${icone(r.ok ? "check" : "x", 14)}${r.texto}</li>`).join("");
    return requisitos.every(r => r.ok);
}

form.elements.senha.addEventListener("input", validarSenha);
validarSenha();

form.addEventListener("submit", async evento => {
    evento.preventDefault();
    erro.textContent = "";

    const dados = dadosFormulario(form);

    if (!dados.nome || !dados.email) {
        erro.textContent = "Preencha nome e e-mail.";
        return;
    }

    if (!validarSenha()) {
        erro.textContent = "A senha ainda não atende a todos os requisitos.";
        return;
    }

    if (dados.senha !== dados.confirmacao) {
        erro.textContent = "As senhas não conferem.";
        return;
    }

    try {
        const criado = await comBotaoOcupado(form.querySelector("[type=submit]"), () => cadastrar(dados));

        // O perfil escolhido é criado na tela "Meu perfil" (POST /contratantes ou POST /prestadores)
        localStorage.setItem("perfilPretendido", dados.perfil);

        // Com a API real a conta só entra depois de confirmar o e-mail
        if (criado?.confirmacaoPendente) {
            mostrarConfirmacaoPendente(dados.email, criado.emailEnviado !== false);
            return;
        }

        await entrar(dados.email, dados.senha);
        location.href = rota(dados.perfil === "prestador" ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html");
    } catch (falha) {
        erro.textContent = falha.message;
    }
});

function mostrarConfirmacaoPendente(email, emailEnviado = true) {
    const caixa = form.closest(".auth-caixa");

    caixa.innerHTML = `
        <h1>Confirme o seu e-mail</h1>
        ${emailEnviado
            ? `<p>Enviamos um link de confirmação para <strong></strong>. Abra o e-mail e clique no link para ativar a sua conta. O link vale por 24 horas.</p>
        <div class="aviso"><span>Não encontrou? Confira a caixa de spam ou envie o link de novo.</span></div>`
            : `<p>Sua conta para <strong></strong> foi criada, mas não conseguimos enviar o e-mail de confirmação agora.</p>
        <div class="aviso alerta"><span>Clique em "Reenviar e-mail de confirmação" para tentar de novo.</span></div>`}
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
