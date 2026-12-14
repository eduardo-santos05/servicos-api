// Campos numéricos com quantidade exata de dígitos: telefone, CPF e CNPJ (documento).
// Enquanto o campo está em foco, a pessoa digita somente números (qualquer outro caractere é bloqueado
// e o limite de dígitos é respeitado). Ao sair do campo, o valor é validado e exibido formatado.
import { somenteDigitos } from "./formatar.js";

/* ---------- Validação ---------- */

export function cpfValido(cpf) {
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

    const digito = (n) => {
        let soma = 0;
        for (let i = 0; i < n; i++) soma += Number(cpf[i]) * (n + 1 - i);
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };

    return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

export function cnpjValido(cnpj) {
    if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;

    const digito = (base, pesos) => {
        const resto = base.split("").reduce((t, n, i) => t + Number(n) * pesos[i], 0) % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = digito(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = digito(cnpj.slice(0, 12) + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

    return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

// Telefone: DDD + 8 dígitos (sem o 9, 10 no total) ou DDD + 9 + 8 dígitos (com o 9, 11 no total)
export function telefoneValido(digitos) {
    return /^[1-9]{2}(9\d{8}|[2-9]\d{7})$/.test(digitos);
}

/* ---------- Formatação ---------- */

export function formatarTelefone(digitos) {
    if (digitos.length === 11) return digitos.replace(/^(\d{2})(\d)(\d{4})(\d{4})$/, "($1) $2 $3-$4");
    if (digitos.length === 10) return digitos.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
    return digitos;
}

export function formatarDocumento(digitos) {
    if (digitos.length === 11) return digitos.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
    if (digitos.length === 14) return digitos.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
    return digitos;
}

const TIPOS = {
    cpf: {
        maximo: 11,
        formatar: formatarDocumento,
        validar(d) {
            if (d.length < 11) return "CPF incompleto: informe os 11 dígitos.";
            return cpfValido(d) ? "" : "CPF inválido.";
        }
    },
    telefone: {
        maximo: 11,
        formatar: formatarTelefone,
        validar(d) {
            if (d.length < 10) return "Telefone incompleto: informe DDD e número (10 ou 11 dígitos).";
            return telefoneValido(d) ? "" : "Telefone inválido. Informe o DDD e o número, com ou sem o 9 (10 ou 11 dígitos).";
        }
    },
    documento: {
        maximo: 14,
        formatar: formatarDocumento,
        validar(d, campo) {
            const tipoPessoa = campo.form?.elements.tipoPessoa?.value;

            if (d.length !== 11 && d.length !== 14) return "Informe um CPF (11 dígitos) ou um CNPJ (14 dígitos).";
            if (d.length === 11 && !cpfValido(d)) return "CPF inválido.";
            if (d.length === 14 && !cnpjValido(d)) return "CNPJ inválido.";
            if (tipoPessoa === "PF" && d.length !== 11) return "Para pessoa física, informe o CPF (11 dígitos).";
            if (tipoPessoa === "PJ" && d.length !== 14) return "Para pessoa jurídica, informe o CNPJ (14 dígitos).";
            return "";
        }
    }
};

/* ---------- Comportamento do campo ---------- */

// O campo "documento" aceita 11 dígitos na pessoa física (CPF) e 14 na jurídica (CNPJ)
function limiteDe(campo) {
    const tipo = TIPOS[campo.dataset.mascara];

    if (campo.dataset.mascara === "documento") {
        const tipoPessoa = campo.form?.elements.tipoPessoa?.value;
        if (tipoPessoa === "PF") return 11;
        if (tipoPessoa === "PJ") return 14;
    }

    return tipo.maximo;
}

function mensagemDoCampo(campo) {
    let aviso = campo.parentElement.querySelector(".campo-aviso-erro");

    if (!aviso) {
        aviso = document.createElement("small");
        aviso.className = "campo-aviso-erro";
        aviso.setAttribute("role", "alert");
        campo.insertAdjacentElement("afterend", aviso);
    }

    return aviso;
}

// Mostra (ou limpa, com "") a mensagem de erro logo abaixo do campo. Usada também por campos sem máscara.
export function mostrarErroDoCampo(campo, erro) {
    campo.setCustomValidity(erro);
    campo.classList.toggle("entrada-invalida", Boolean(erro));
    campo.setAttribute("aria-invalid", erro ? "true" : "false");
    mensagemDoCampo(campo).textContent = erro;

    return erro;
}

// Valida o campo e mostra a mensagem abaixo dele. Devolve a mensagem de erro ("" quando válido).
export function validarCampoMascarado(campo) {
    const tipo = TIPOS[campo.dataset.mascara];
    const digitos = somenteDigitos(campo.value);
    const obrigatorio = campo.required;

    let erro = "";

    if (digitos.length || obrigatorio) {
        erro = digitos.length ? tipo.validar(digitos, campo) : "Campo obrigatório.";
    }

    return mostrarErroDoCampo(campo, erro);
}

function exibirFormatado(campo) {
    const tipo = TIPOS[campo.dataset.mascara];
    const digitos = somenteDigitos(campo.value).slice(0, limiteDe(campo));
    campo.value = tipo.formatar(digitos);
}

export function aplicarMascara(campo, nomeTipo) {
    const tipo = TIPOS[nomeTipo];

    campo.dataset.mascara = nomeTipo;
    campo.inputMode = "numeric";
    campo.setAttribute("pattern", "[0-9]*");
    campo.autocomplete = nomeTipo === "telefone" ? "tel-national" : "off";

    // Bloqueia caracteres não numéricos e dígitos além do limite
    campo.addEventListener("beforeinput", evento => {
        if (!evento.inputType.startsWith("insert") || evento.data == null) return;

        const selecionado = campo.selectionEnd - campo.selectionStart;
        const restantes = limiteDe(campo) - (somenteDigitos(campo.value).length - selecionado);

        if (/\D/.test(evento.data) && evento.inputType !== "insertFromPaste") {
            evento.preventDefault();
        } else if (evento.inputType !== "insertFromPaste" && restantes <= 0) {
            evento.preventDefault();
        }
    });

    // Garantia para colar, arrastar ou teclados virtuais: mantém só números, até o limite
    campo.addEventListener("input", () => {
        const limpo = somenteDigitos(campo.value).slice(0, limiteDe(campo));

        if (campo.value !== limpo) {
            campo.value = limpo;
        }

        if (campo.classList.contains("entrada-invalida")) {
            validarCampoMascarado(campo);
        }
    });

    campo.addEventListener("focus", () => {
        campo.value = somenteDigitos(campo.value);
    });

    campo.addEventListener("blur", () => {
        exibirFormatado(campo);
        validarCampoMascarado(campo);
    });

    // Valor que veio preenchido (ex.: perfil já salvo) aparece formatado
    exibirFormatado(campo);
}

// Aplica as máscaras aos campos com data-mascara="telefone", "documento" ou "cpf" do formulário
export function aplicarMascaras(form) {
    form.querySelectorAll("[data-mascara]").forEach(campo => aplicarMascara(campo, campo.dataset.mascara));

    // CPF/CNPJ depende do tipo de pessoa
    form.elements.tipoPessoa?.addEventListener("change", () => {
        const documento = form.querySelector("[data-mascara=documento]");

        if (documento && documento.value) {
            exibirFormatado(documento);
            validarCampoMascarado(documento);
        }
    });
}

// Reaplica a formatação depois de preencher o formulário com dados vindos da API
export function formatarCamposMascarados(form) {
    form.querySelectorAll("[data-mascara]").forEach(exibirFormatado);
}

// Valida todos os campos com máscara; devolve a primeira mensagem de erro ou ""
export function validarMascaras(form) {
    let primeiro = "";

    form.querySelectorAll("[data-mascara]").forEach(campo => {
        if (campo.disabled) {
            return;
        }

        const erro = validarCampoMascarado(campo);

        if (erro && !primeiro) {
            primeiro = `${campo.labels?.[0]?.textContent ?? "Campo"}: ${erro}`;
            campo.focus();
        }
    });

    return primeiro;
}