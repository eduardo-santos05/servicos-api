// Tela 5: cadastro  ->  POST /cadastro e, em seguida, POST /login
import { rota } from "../../config/api.js";
import { $, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { param } from "../../utils/formatar.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { cadastrar, entrar } from "../../services/sessaoService.js";

iniciarPaginaAuth();

const form = $("#form-cadastro");
const erro = $("#erro");

if (param("perfil") === "prestador") {
    form.elements.perfil.value = "prestador";
}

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
        await comBotaoOcupado(form.querySelector("[type=submit]"), async () => {
            await cadastrar(dados);
            await entrar(dados.email, dados.senha);
        });

        // O perfil escolhido é criado na tela "Meu perfil" (POST /contratantes ou POST /prestadores)
        localStorage.setItem("perfilPretendido", dados.perfil);
        location.href = rota(dados.perfil === "prestador" ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html");
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
