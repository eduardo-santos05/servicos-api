// Tela 32: configurações da conta  ->  PUT /usuarios/:id (nome e e-mail), PUT /usuarios/:id/senha,
// PUT /usuarios/:id/inativar e POST /usuarios/:id/exclusao
import { rota } from "../../config/api.js";
import { $, $$, dadosFormulario, comBotaoOcupado } from "../../utils/dom.js";
import { icone } from "../../utils/icones.js";
import { rotulo, dataHora } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast } from "../../components/toast.js";
import { atualizarMinhaConta } from "../../services/usuarioService.js";
import { encerrarSessao, obterToken } from "../../services/sessaoService.js";
import { alterarSenha, requisitosSenha, inativarMinhaConta, solicitarExclusaoDaConta, buscarPreferenciasConta, salvarPreferenciasConta } from "../../services/extrasService.js";
import { abrirModal } from "../../components/modal.js";
import { abrirPainelAcessibilidade } from "../../components/acessibilidade.js";

const { usuario } = await iniciarPainel({ area: "conta", pagina: "configuracoes", titulo: "Configurações" });

/* Acessibilidade */
$("#abrir-acessibilidade").addEventListener("click", abrirPainelAcessibilidade);

/* Dados da conta */
const formConta = $("#form-conta");
formConta.elements.nome.value = usuario.nome;
formConta.elements.email.value = usuario.email ?? "";

const emailAtual = usuario.email ?? "";
const campoSenhaConta = $("#campo-senha-conta");

// A senha só é pedida quando o e-mail foi alterado
formConta.elements.email.addEventListener("input", () => {
    const mudou = formConta.elements.email.value.trim().toLowerCase() !== emailAtual.toLowerCase();

    campoSenhaConta.classList.toggle("oculto", !mudou);

    if (!mudou) {
        formConta.elements.senhaAtual.value = "";
    }
});

formConta.addEventListener("submit", async evento => {
    evento.preventDefault();
    $("#erro-conta").textContent = "";

    const dados = dadosFormulario(formConta);
    dados.senhaAtual = formConta.elements.senhaAtual.value; // sem remover espaços: a senha vale exatamente como foi digitada
    const trocaDeEmail = dados.email.trim().toLowerCase() !== emailAtual.toLowerCase();

    if (trocaDeEmail && !dados.senhaAtual) {
        $("#erro-conta").textContent = "Informe a sua senha atual para trocar o e-mail.";
        formConta.elements.senhaAtual.focus();
        return;
    }

    try {
        const resultado = await comBotaoOcupado(formConta.querySelector("[type=submit]"), () => atualizarMinhaConta(usuario._id, dados));

        if (resultado?.emailPendente) {
            // O e-mail da conta continua o mesmo até a confirmação
            formConta.elements.email.value = emailAtual;
            formConta.elements.senhaAtual.value = "";
            campoSenhaConta.classList.add("oculto");
            toast(resultado.mensagem, "sucesso");
        } else {
            toast("Dados atualizados.", "sucesso");
        }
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

/* Preferências da conta */
const camposPreferencias = $$("[data-preferencia]");
let preferenciasAtuais;

try {
    preferenciasAtuais = await buscarPreferenciasConta();
} catch {
    preferenciasAtuais = {
        avisosEmail: false,
        avisosSolicitacoes: true,
        sidebarRecolhida: localStorage.getItem("sidebarRecolhida") === "1"
    };
}

camposPreferencias.forEach(campo => {
    const chave = campo.dataset.preferencia;
    campo.checked = Boolean(preferenciasAtuais[chave]);
});

document.body.classList.toggle("sidebar-recolhida", Boolean(preferenciasAtuais.sidebarRecolhida));
localStorage.setItem("sidebarRecolhida", preferenciasAtuais.sidebarRecolhida ? "1" : "0");

camposPreferencias.forEach(campo => {
    campo.addEventListener("change", async () => {
        const chave = campo.dataset.preferencia;
        const valorAnterior = Boolean(preferenciasAtuais[chave]);
        const atualizadas = { ...preferenciasAtuais, [chave]: campo.checked };
        campo.disabled = true;

        try {
            preferenciasAtuais = await salvarPreferenciasConta(atualizadas);
            localStorage.setItem("sidebarRecolhida", preferenciasAtuais.sidebarRecolhida ? "1" : "0");

            if (chave === "sidebarRecolhida") {
                document.body.classList.toggle("sidebar-recolhida", campo.checked);
            }

            toast("Preferência salva.", "sucesso");
        } catch (erro) {
            campo.checked = valorAnterior;
            toast(erro.message || "Não foi possível salvar a preferência.", "erro");
        } finally {
            campo.disabled = false;
        }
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

/* Inativação e exclusão definitiva da conta (confirmadas com a senha) */
function pedirSenhaEConfirmar({ titulo, mensagem, textoConfirmar, classe = "btn-perigo", acao }) {
    abrirModal({
        titulo,
        conteudo: `
            <p class="texto-suave" style="margin-bottom:14px">${mensagem}</p>
            <div class="campo">
                <label for="senha-confirmacao">Digite a sua senha para confirmar</label>
                <input type="password" id="senha-confirmacao" required autocomplete="current-password">
            </div>
            <p class="form-erro" id="erro-confirmacao" role="alert"></p>`,
        acoes: [
            { texto: "Voltar" },
            {
                texto: textoConfirmar,
                classe,
                aoClicar: async (fundo, botao) => {
                    const senha = fundo.querySelector("#senha-confirmacao").value;
                    const erro = fundo.querySelector("#erro-confirmacao");

                    if (!senha) {
                        erro.textContent = "Informe a sua senha.";
                        return false;
                    }

                    try {
                        const resposta = await comBotaoOcupado(botao, () => acao(senha));
                        sessionStorage.setItem("avisoSaida", resposta?.mensagem ?? "Pronto.");
                        encerrarSessao();
                        location.href = rota("pages/publico/login.html");
                    } catch (falha) {
                        erro.textContent = falha.message;
                        return false;
                    }
                }
            }
        ]
    });
}

$("#inativar-conta").addEventListener("click", () => pedirSenhaEConfirmar({
    titulo: "Inativar conta",
    mensagem: "O seu perfil deixa de aparecer na plataforma e você sai da conta agora. Para reativar, basta fazer login de novo.",
    textoConfirmar: "Inativar conta",
    classe: "btn-inativar",
    acao: inativarMinhaConta
}));

$("#excluir-conta").addEventListener("click", () => pedirSenhaEConfirmar({
    titulo: "Excluir conta definitivamente",
    mensagem: "A conta fica inativa agora e será apagada de forma permanente em 30 dias, com todos os seus dados. Fazer login antes disso cancela a exclusão.",
    textoConfirmar: "Solicitar exclusão",
    acao: solicitarExclusaoDaConta
}));
