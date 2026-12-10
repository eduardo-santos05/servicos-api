// Validações de campos compartilhadas pelos services de contratante e prestador

// Telefone brasileiro: DDD + número. 10 dígitos (fixo) ou 11 dígitos (celular, começa com 9)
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

    if (!/^[1-9]{2}(9\d{8}|[2-8]\d{7})$/.test(digitos)) {
        throw new Error(`${rotulo} deve ter DDD e número: 10 dígitos (fixo) ou 11 dígitos (celular)`);
    }

    return digitos;
}

// Normaliza os telefones do objeto "contato" (telefone obrigatório, whatsapp opcional)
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

    return resultado;
}

// Foto de perfil: imagem enviada pelo dispositivo (data URL JPEG, PNG ou WebP) ou endereço https
const TAMANHO_MAXIMO_FOTO = 700 * 1024; // caracteres da data URL (~500 KB de imagem)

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
