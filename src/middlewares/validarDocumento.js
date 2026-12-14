import { validarCPF, validarCNPJ } from "../utils/identidade.js";

// Remove a formatação (pontos, traço, barra e espaços) e confere se sobraram só números
function limparDocumento(valor) {
    return String(valor).trim().replace(/[.\-/\s]/g, "");
}

// Valida os documentos do corpo da requisição e deixa em req.body somente os dígitos:
// - documento: CPF (11) ou CNPJ (14), obrigatório na criação;
// - cpfResponsavel: CPF do responsável legal (PJ), opcional aqui; o service exige quando o perfil é PJ.
// O encaixe entre tipo de pessoa e documento (PF = CPF, PJ = CNPJ) é conferido no service.
export default function validarDocumento(req, res, next) {
    const corpo = req.body;
    let documento = corpo.documento;

    if (documento === undefined && req.method === "PUT") {
        // Atualização parcial sem o documento: valida apenas os campos secundários
    } else {
        if (documento === undefined || documento === null || String(documento).trim() === "") {
            return res.status(400).json({ error: "Documento não fornecido" });
        }

        documento = limparDocumento(documento);

        if (!/^\d+$/.test(documento)) {
            return res.status(400).json({ error: "Documento deve conter apenas números" });
        }

        if (documento.length === 11) {
            if (!validarCPF(documento)) {
                return res.status(400).json({ error: "CPF inválido" });
            }
        } else if (documento.length === 14) {
            if (!validarCNPJ(documento)) {
                return res.status(400).json({ error: "CNPJ inválido" });
            }
        } else {
            return res.status(400).json({ error: "Documento deve ser um CPF ou CNPJ válido" });
        }

        corpo.documento = documento;
    }

    // CPF do responsável legal: vazio significa "não informado"
    for (const [campo, rotulo, tamanho, valido] of [
        ["cpfResponsavel", "CPF do responsável legal", 11, validarCPF]
    ]) {
        if (corpo[campo] === undefined) {
            continue;
        }

        if (corpo[campo] === null || String(corpo[campo]).trim() === "") {
            corpo[campo] = "";
            continue;
        }

        const limpo = limparDocumento(corpo[campo]);

        if (!/^\d+$/.test(limpo)) {
            return res.status(400).json({ error: `${rotulo} deve conter apenas números` });
        }

        if (limpo.length !== tamanho || !valido(limpo)) {
            return res.status(400).json({ error: `${rotulo} inválido` });
        }

        corpo[campo] = limpo;
    }

    next();
}
