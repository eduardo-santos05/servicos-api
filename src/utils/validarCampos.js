// Validações de campos compartilhadas pelos services de contratante e prestador

// Telefone brasileiro: DDD + número. Aceita 11 dígitos (com o 9 depois do DDD) ou 10 dígitos (sem o 9, fixo ou celular antigo)
export function normalizarTelefone(valor, rotulo = "O telefone", obrigatorio = false) {
    if (valor === undefined || valor === null || String(valor).trim() === "") {
        if (obrigatorio) {
            throw new Error(`${rotulo} é obrigatório`);
        }
        return valor === undefined ? undefined : "";
    }

    const digitos = String(valor).replace(/\D/g, "");

    if (!/^\d+$/.test(String(valor).replace(/[\s().-]/g, ""))) {
        throw new Error(`${rotulo} deve conter apenas números`);
    }

    if (!/^[1-9]{2}(9\d{8}|[2-9]\d{7})$/.test(digitos)) {
        throw new Error(`${rotulo} deve ter DDD e número: 10 dígitos (sem o 9) ou 11 dígitos (com o 9)`);
    }

    return digitos;
}

// E-mail opcional (ex.: e-mail de faturamento): vazio é aceito e devolvido como "";
// preenchido precisa ter formato válido e é gravado em minúsculas
export function normalizarEmailOpcional(valor, rotulo = "O e-mail") {
    if (valor === undefined) {
        return undefined;
    }

    if (valor === null || String(valor).trim() === "") {
        return "";
    }

    const email = String(valor).trim().toLowerCase();

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error(`${rotulo} é inválido`);
    }

    return email;
}

// Normaliza o objeto "contato": telefone (obrigatório), whatsapp e e-mails (opcionais)
export function normalizarContato(contato, exigirTelefone) {
    if (contato === undefined) {
        return undefined;
    }

    if (typeof contato !== "object" || contato === null) {
        throw new Error("Contato inválido");
    }

    const resultado = { ...contato };
    resultado.telefone = normalizarTelefone(contato.telefone, "O telefone", exigirTelefone);

    if (contato.whatsapp !== undefined) {
        resultado.whatsapp = normalizarTelefone(contato.whatsapp, "O WhatsApp");
    }

    if (contato.emailFaturamento !== undefined) {
        resultado.emailFaturamento = normalizarEmailOpcional(contato.emailFaturamento, "O e-mail de faturamento");
    }

    if (contato.emailComercial !== undefined) {
        resultado.emailComercial = normalizarEmailOpcional(contato.emailComercial, "O e-mail comercial");
    }

    return resultado;
}

const TAMANHO_MAXIMO_FOTO = 700 * 1024; // Limite de 700 KB para a Data URL (aproximadamente 500 KB de imagem original)

export function validarFotoPerfil(valor) {
    if (valor === undefined || valor === null || valor === "") {
        return valor;
    }

    if (typeof valor !== "string") {
        throw new Error("Foto de perfil inválida");
    }

    if (valor.startsWith("data:")) {
        if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(valor)) {
            throw new Error("A foto de perfil deve ser uma imagem JPEG, PNG ou WebP");
        }

        if (valor.length > TAMANHO_MAXIMO_FOTO) {
            throw new Error("A foto de perfil é grande demais");
        }

        return valor;
    }

    if (!/^https:\/\/\S+$/.test(valor)) {
        throw new Error("Foto de perfil inválida");
    }

    return valor;
}

// Comprovante de certificação: PDF ou imagem enviada pelo dispositivo (data URL, ~500 KB)
export function validarComprovante(valor) {
    if (typeof valor !== "string" || !/^data:(application\/pdf|image\/(jpeg|png|webp));base64,[A-Za-z0-9+/]+=*$/.test(valor)) {
        throw new Error("O comprovante deve ser um arquivo PDF, JPEG, PNG ou WebP");
    }

    if (valor.length > 700 * 1024) {
        throw new Error("O comprovante é grande demais (máximo de 500 KB)");
    }

    return valor;
}

// Portfólio: até 10 trabalhos, com imagem enviada pelo dispositivo (data URL).
// Imagens já salvas (ex.: endereços antigos) são mantidas sem nova validação.
export function validarPortfolio(lista, atuais = []) {
    if (!Array.isArray(lista)) {
        throw new Error("O portfólio deve ser uma lista");
    }

    if (lista.length > 10) {
        throw new Error("O portfólio aceita até 10 trabalhos");
    }

    const salvas = new Set(atuais.map(item => item.imagemUrl));

    for (const item of lista) {
        const imagem = item?.imagemUrl;

        if (!imagem || salvas.has(imagem)) {
            continue;
        }

        if (typeof imagem !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(imagem)) {
            throw new Error("A imagem do portfólio deve ser JPEG, PNG ou WebP");
        }

        if (imagem.length > 300_000) {
            throw new Error("A imagem do portfólio é grande demais");
        }
    }

    return lista;
}
