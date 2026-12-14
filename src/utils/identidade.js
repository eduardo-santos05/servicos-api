import { formatarNome } from "./normalizarTexto.js";
// Regras de identificação dos perfis (contratante e prestador), compartilhadas pelos dois services.
//
// Cada dado fica na sua propriedade:
//   PF: documento = CPF do titular
//   PJ: documento = CNPJ do titular | cpfResponsavel = CPF do responsável legal
//   razaoSocialOuNomeCompleto = nome formal (nome completo na PF, razão social na PJ)
//   nomeExibicao = nome público opcional; se vier vazio, copia o nome formal

export function somenteDigitos(valor) {
    return String(valor ?? "").replace(/\D/g, "");
}

export function validarCPF(cpf) {
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
        return false;
    }

    let soma = 0;

    for (let i = 0; i < 9; i++) {
        soma += Number(cpf[i]) * (10 - i);
    }

    let resto = (soma * 10) % 11;
    const digito1 = resto === 10 ? 0 : resto;

    if (digito1 !== Number(cpf[9])) {
        return false;
    }

    soma = 0;

    for (let i = 0; i < 10; i++) {
        soma += Number(cpf[i]) * (11 - i);
    }

    resto = (soma * 10) % 11;

    return (resto === 10 ? 0 : resto) === Number(cpf[10]);
}

export function validarCNPJ(cnpj) {
    if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) {
        return false;
    }

    function calcularDigito(base, pesos) {
        const soma = base.split("").reduce((total, numero, indice) => total + Number(numero) * pesos[indice], 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

    const base = cnpj.substring(0, 12);
    const digito1 = calcularDigito(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const digito2 = calcularDigito(base + digito1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

    return digito1 === Number(cnpj[12]) && digito2 === Number(cnpj[13]);
}

// Nome de pessoa física: nome e sobrenome, somente letras (com acentos), espaços, apóstrofo, hífen e ponto
export function validarNomeCompleto(valor) {
    const nome = String(valor ?? "").trim().replace(/\s+/g, " ");

    if (!nome) {
        throw new Error("O nome completo é obrigatório");
    }

    if (/\d/.test(nome)) {
        throw new Error("O nome completo não pode conter números");
    }

    if (!/^\p{L}[\p{L}\p{M}'’.\- ]*$/u.test(nome)) {
        throw new Error("O nome completo deve conter apenas letras");
    }

    const partes = nome.split(" ").filter(parte => parte.replace(/[^\p{L}]/gu, "").length > 0);

    if (partes.length < 2) {
        throw new Error("Informe o nome completo, com nome e sobrenome");
    }

    if (nome.length > 120) {
        throw new Error("O nome completo deve ter no máximo 120 caracteres");
    }

    return formatarNome(nome);
}

// Razão social: aceita números e caracteres comuns em nomes empresariais (& . , - / ' ( ) @ + %)
export function validarRazaoSocial(valor) {
    const razao = String(valor ?? "").trim().replace(/\s+/g, " ");

    if (!razao) {
        throw new Error("A razão social é obrigatória");
    }

    if (razao.length < 2) {
        throw new Error("A razão social é curta demais");
    }

    if (razao.length > 150) {
        throw new Error("A razão social deve ter no máximo 150 caracteres");
    }

    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.,'’\-/()@+%ºª:;!*#$]*$/u.test(razao)) {
        throw new Error("A razão social contém caracteres inválidos");
    }

    return razao;
}

function validarNomeExibicao(valor) {
    const nome = String(valor ?? "").trim().replace(/\s+/g, " ");

    if (nome.length > 100) {
        throw new Error("O nome de exibição deve ter no máximo 100 caracteres");
    }

    return nome;
}

// Campos que, ao serem enviados, exigem revalidar a identificação inteira do perfil
export const CAMPOS_DE_IDENTIDADE = [
    "tipoPessoa",
    "documento",
    "razaoSocialOuNomeCompleto",
    "nomeExibicao",
    "cpfResponsavel"
];

export function alteraIdentidade(dados) {
    return CAMPOS_DE_IDENTIDADE.some(campo => dados[campo] !== undefined);
}

// Valida e normaliza a identificação do perfil.
// "dados" é o que chegou na requisição; "atual" é o perfil já salvo (undefined na criação).
// Devolve somente os campos de identidade que devem ser gravados.
export function prepararIdentidade(dados, atual) {
    const base = atual
        ? {
            tipoPessoa: atual.tipoPessoa,
            documento: atual.documento,
            razaoSocialOuNomeCompleto: atual.razaoSocialOuNomeCompleto,
            nomeExibicao: atual.nomeExibicao,
            cpfResponsavel: atual.cpfResponsavel
        }
        : {};

    const mesclado = { ...base };

    CAMPOS_DE_IDENTIDADE.forEach(campo => {
        if (dados[campo] !== undefined) {
            mesclado[campo] = dados[campo];
        }
    });

    const { tipoPessoa } = mesclado;

    if (!["PF", "PJ"].includes(tipoPessoa)) {
        throw new Error("Escolha o tipo de perfil: pessoa física (PF) ou pessoa jurídica (PJ)");
    }

    const documento = somenteDigitos(mesclado.documento);
    const resultado = { tipoPessoa };

    if (tipoPessoa === "PF") {
        if (documento.length !== 11 || !validarCPF(documento)) {
            throw new Error("Pessoa física (PF) deve informar um CPF válido");
        }

        resultado.documento = documento;
        resultado.razaoSocialOuNomeCompleto = validarNomeCompleto(mesclado.razaoSocialOuNomeCompleto);

        resultado.cpfResponsavel = null;
    } else {
        if (documento.length !== 14 || !validarCNPJ(documento)) {
            throw new Error("Pessoa jurídica (PJ) deve informar um CNPJ válido");
        }

        resultado.documento = documento;
        resultado.razaoSocialOuNomeCompleto = validarRazaoSocial(mesclado.razaoSocialOuNomeCompleto);

        const cpfResponsavel = somenteDigitos(mesclado.cpfResponsavel);

        if (!cpfResponsavel) {
            throw new Error("Informe o CPF do responsável legal");
        }

        if (!validarCPF(cpfResponsavel)) {
            throw new Error("O CPF do responsável legal é inválido");
        }

        resultado.cpfResponsavel = cpfResponsavel;
    }

    // Nome de exibição é opcional: vazio copia o nome formal
    resultado.nomeExibicao = validarNomeExibicao(mesclado.nomeExibicao) || resultado.razaoSocialOuNomeCompleto;

    return resultado;
}

// Traduz o erro de índice único do MongoDB em uma mensagem que o usuário entende
export function traduzirErroDeDuplicidade(erro) {
    if (erro?.code === 11000) {
        if (erro.keyPattern?.documento || /documento/.test(erro.message ?? "")) {
            return new Error("Este CPF/CNPJ já está cadastrado em outra conta");
        }

        if (erro.keyPattern?.usuarioId || /usuarioId/.test(erro.message ?? "")) {
            return new Error("Esta conta já possui este perfil");
        }

        return new Error("Já existe um cadastro com estes dados");
    }

    return erro;
}
