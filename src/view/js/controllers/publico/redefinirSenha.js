// Tela 34: redefinição de senha  ->  POST /redefinir-senha
import { rota } from "../../config/api.js";
import { $, comBotaoOcupado } from "../../utils/dom.js";
import { icone } from "../../utils/icones.js";
import { iniciarPaginaAuth } from "../../components/formAuth.js";
import { toast } from "../../components/toast.js";
import { redefinirSenha, requisitosSenha } from "../../services/extrasService.js";

iniciarPaginaAuth();

const form = $("#form-redefinir");
const lista = $("#requisitos");

// Validação dos requisitos de segurança enquanto a pessoa digita
function validar() {
    const requisitos = requisitosSenha(form.elements.senha.value);

    lista.innerHTML = requisitos.map(r => `<li class="${r.ok ? "ok" : ""}">${icone(r.ok ? "check" : "x", 14)}${r.texto}</li>`).join("");

    return requisitos.every(r => r.ok);
}

form.elements.senha.addEventListener("input", validar);
validar();

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const erro = $("#erro");
    erro.textContent = "";

    if (!validar()) {
        erro.textContent = "A senha ainda não atende a todos os requisitos.";
        return;
    }

    if (form.elements.senha.value !== form.elements.confirmacao.value) {
        erro.textContent = "As senhas não conferem.";
        return;
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => redefinirSenha(form.elements.senha.value));
        toast("Senha redefinida. Faça login com a nova senha.", "sucesso");
        setTimeout(() => { location.href = rota("pages/publico/login.html"); }, 1400);
    } catch (falha) {
        erro.textContent = falha.message;
    }
});
