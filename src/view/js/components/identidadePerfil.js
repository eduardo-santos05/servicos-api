// Identificação do perfil (contratante e prestador): o formulário primeiro pede o tipo de perfil (PF ou PJ)
// e adapta rótulos, dicas, campos e validações. Cada dado fica na sua propriedade:
//   PF: documento = CPF | razaoSocialOuNomeCompleto = nome completo
//   PJ: documento = CNPJ | cpfResponsavel = CPF do responsável legal | razaoSocialOuNomeCompleto = razão social
//   nomeExibicao = opcional (apelido ou nome fantasia); vazio, a API copia o nome formal.
import { somenteDigitos } from "../utils/formatar.js";
import { formatarCamposMascarados, mostrarErroDoCampo, validarCampoMascarado } from "../utils/mascaras.js";

const TEXTOS = {
    PF: {
        documento: { rotulo: "CPF", placeholder: "Informe os 11 dígitos do CPF", dica: "Documento do titular do perfil." },
        razao: { rotulo: "Nome completo", placeholder: "Nome e sobrenome", dica: "Informe seu nome completo, incluindo nome e sobrenome." },
        exibicao: { rotulo: "Nome de exibição (opcional)", dica: "Apelido ou nome público do seu perfil. Em branco, usaremos o nome completo." },
        emailFaturamento: "Informe se quiser usar para assuntos de pagamento um e-mail diferente do que você usa para entrar."
    },
    PJ: {
        documento: { rotulo: "CNPJ", placeholder: "Informe os 14 dígitos do CNPJ", dica: "Documento da empresa titular do perfil." },
        razao: { rotulo: "Razão social", placeholder: "Conforme consta no CNPJ", dica: "Pode conter números e caracteres como & e /." },
        exibicao: { rotulo: "Nome fantasia (opcional)", dica: "Nome público do perfil. Em branco, usaremos a razão social." },
        emailFaturamento: "Opcional. E-mail do financeiro da empresa para assuntos de pagamento. Pode ser diferente do e-mail de acesso."
    }
};

/* ---------- Validações de texto (mesmas regras da API) ---------- */

export function nomeCompletoInvalido(valor) {
    const nome = String(valor ?? "").trim().replace(/\s+/g, " ");

    if (!nome) return "Campo obrigatório.";
    if (/\d/.test(nome)) return "O nome completo não pode conter números.";
    if (!/^\p{L}[\p{L}\p{M}'’.\- ]*$/u.test(nome)) return "Use apenas letras no nome completo.";
    if (nome.split(" ").filter(parte => /\p{L}/u.test(parte)).length < 2) return "Informe nome e sobrenome.";

    return "";
}

export function razaoSocialInvalida(valor) {
    const razao = String(valor ?? "").trim().replace(/\s+/g, " ");

    if (!razao) return "Campo obrigatório.";
    if (razao.length < 2) return "A razão social é curta demais.";
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.,'’\-/()@+%ºª:;!*#$]*$/u.test(razao)) return "A razão social contém caracteres inválidos.";

    return "";
}

export function emailInvalido(valor) {
    const email = String(valor ?? "").trim();

    return !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Informe um e-mail válido, como nome@empresa.com.br.";
}

/* ---------- Ligação com o formulário ---------- */

export function ligarIdentidade(form) {
    const campo = nome => form.elements[nome];
    const bloco = nome => form.querySelector(`#campo-${nome}`);
    const rotuloDe = nome => form.querySelector(`label[for="${nome}"]`);
    const definirRotulo = (rotulo, texto) => {
        rotulo.replaceChildren();
        const partes = texto.match(/^(.*?)\s*(\(opcional\))$/i);

        if (partes) {
            rotulo.append(document.createTextNode(partes[1]));
            const opcional = document.createElement("span");
            opcional.dataset.marcadorCampo = "";
            opcional.className = "campo-opcional";
            opcional.textContent = ` ${partes[2]}`;
            rotulo.append(opcional);
        } else {
            rotulo.textContent = texto;
        }
    };
    const dicaDe = nome => form.querySelector(`#${nome}-dica`);
    const tipoPessoa = () => (campo("tipoPessoa").value === "PJ" ? "PJ" : "PF");

    let tipoAnterior = tipoPessoa();

    // Em branco, o nome de exibição será o nome formal: o campo mostra isso como sugestão
    function atualizarSugestaoDeExibicao() {
        campo("nomeExibicao").placeholder = campo("razaoSocialOuNomeCompleto").value.trim() || "Se vazio, usaremos o nome formal";
    }

    function aplicar() {
        const tipo = tipoPessoa();
        const t = TEXTOS[tipo];
        const pf = tipo === "PF";

        rotuloDe("documento").textContent = t.documento.rotulo;
        campo("documento").placeholder = t.documento.placeholder;
        dicaDe("documento").textContent = t.documento.dica;

        rotuloDe("razaoSocialOuNomeCompleto").textContent = t.razao.rotulo;
        campo("razaoSocialOuNomeCompleto").placeholder = t.razao.placeholder;
        dicaDe("razaoSocialOuNomeCompleto").textContent = t.razao.dica;

        definirRotulo(rotuloDe("nomeExibicao"), t.exibicao.rotulo);
        dicaDe("nomeExibicao").textContent = t.exibicao.dica;

        // PJ: CPF do responsável legal (obrigatório) ao lado do CNPJ | PF: o CPF ocupa a linha inteira
        bloco("documento").classList.toggle("total", pf);
        bloco("cpfResponsavel").classList.toggle("oculto", pf);
        campo("cpfResponsavel").disabled = pf;
        campo("cpfResponsavel").required = !pf;

        const dicaEmail = dicaDe("emailFaturamento");

        if (dicaEmail) {
            dicaEmail.textContent = t.emailFaturamento;
        }

        atualizarSugestaoDeExibicao();
    }

    // Ao trocar o tipo, o CPF já digitado não se perde: vira o CPF do responsável legal (PF -> PJ) e volta a
    // ser o documento titular (PJ -> PF). O CNPJ digitado não serve a uma pessoa física e é descartado.
    function aoTrocarTipo() {
        const novo = tipoPessoa();

        if (novo === tipoAnterior) {
            return;
        }

        const documento = somenteDigitos(campo("documento").value);

        if (novo === "PJ") {
            if (documento.length === 11 && !somenteDigitos(campo("cpfResponsavel").value)) {
                campo("cpfResponsavel").value = documento;
            }

            campo("documento").value = "";
        } else {
            campo("documento").value = somenteDigitos(campo("cpfResponsavel").value);
            campo("cpfResponsavel").value = "";
        }

        tipoAnterior = novo;
        aplicar();
        formatarCamposMascarados(form);

        ["documento", "cpfResponsavel"].forEach(nome => {
            const c = campo(nome);

            if (!c.disabled && c.value) {
                validarCampoMascarado(c);
            } else {
                mostrarErroDoCampo(c, "");
            }
        });

        // O nome formal digitado para um tipo raramente serve para o outro: revalida só se já estava com erro
        if (campo("razaoSocialOuNomeCompleto").classList.contains("entrada-invalida")) {
            validarNomeFormal();
        }
    }

    function validarNomeFormal() {
        const c = campo("razaoSocialOuNomeCompleto");
        const erro = tipoPessoa() === "PF" ? nomeCompletoInvalido(c.value) : razaoSocialInvalida(c.value);

        return mostrarErroDoCampo(c, erro);
    }

    function validarEmails() {
        for (const nome of ["emailFaturamento", "emailComercial"]) {
            const c = campo(nome);

            if (c && mostrarErroDoCampo(c, emailInvalido(c.value))) {
                return `${rotuloDe(nome).textContent}: ${c.validationMessage}`;
            }
        }

        return "";
    }

    campo("tipoPessoa").addEventListener("change", aoTrocarTipo);
    campo("razaoSocialOuNomeCompleto").addEventListener("input", () => {
        atualizarSugestaoDeExibicao();

        if (campo("razaoSocialOuNomeCompleto").classList.contains("entrada-invalida")) {
            validarNomeFormal();
        }
    });
    campo("razaoSocialOuNomeCompleto").addEventListener("blur", validarNomeFormal);

    ["emailFaturamento", "emailComercial"].forEach(nome => {
        const c = campo(nome);

        c?.addEventListener("blur", () => mostrarErroDoCampo(c, emailInvalido(c.value)));
    });

    aplicar();

    return {
        // Reaplica rótulos e campos depois de preencher o formulário com dados da API
        atualizar() {
            tipoAnterior = tipoPessoa();
            aplicar();
        },

        // Valida o nome formal e os e-mails; devolve a primeira mensagem de erro ("" quando tudo certo)
        validar() {
            const rotulo = rotuloDe("razaoSocialOuNomeCompleto").textContent;
            const erroNome = validarNomeFormal();

            if (erroNome) {
                campo("razaoSocialOuNomeCompleto").focus();
                return `${rotulo}: ${erroNome}`;
            }

            return validarEmails();
        }
    };
}

/* ---------- Dados do perfil para o formulário ---------- */

// Quando o nome de exibição é igual ao formal, o campo fica vazio: ele segue o nome formal automaticamente
export function dadosDeIdentidade(perfil) {
    const exibicaoAutomatica = perfil.nomeExibicao === perfil.razaoSocialOuNomeCompleto;

    return {
        tipoPessoa: perfil.tipoPessoa,
        documento: perfil.documento,
        cpfResponsavel: perfil.cpfResponsavel,
        razaoSocialOuNomeCompleto: perfil.razaoSocialOuNomeCompleto,
        nomeExibicao: exibicaoAutomatica ? "" : perfil.nomeExibicao
    };
}

// Lê do formulário os campos de identidade no formato que a API espera
export function corpoDeIdentidade(d) {
    const pf = d.tipoPessoa !== "PJ";

    return {
        tipoPessoa: d.tipoPessoa,
        documento: somenteDigitos(d.documento),
        cpfResponsavel: pf ? "" : somenteDigitos(d.cpfResponsavel),
        razaoSocialOuNomeCompleto: d.razaoSocialOuNomeCompleto,
        nomeExibicao: d.nomeExibicao ?? ""
    };
}

// Dados que a mesma conta já informou no outro perfil (contratante <-> prestador), para não pedir de novo.
// Devolve só os campos que servem nos dois perfis; cada tela acrescenta os que são só seus.
export function dadosDoOutroPerfil(outro) {
    if (!outro) {
        return null;
    }

    return {
        ...dadosDeIdentidade(outro),
        telefone: outro.contato?.telefone,
        whatsapp: outro.contato?.whatsapp,
        fotoPerfilUrl: outro.fotoPerfilUrl
    };
}
