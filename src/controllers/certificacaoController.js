import {
    listarCertificacoes,
    buscarComprovante,
    enviarComprovante,
    avaliarCertificacao
} from "../services/certificacaoService.js";

export async function listar(req, res) {
    try {
        res.send(await listarCertificacoes());
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function baixarDocumento(req, res) {
    try {
        const documento = await buscarComprovante(req.params.id, req.params.certificacaoId, req.usuario);

        if (!documento) {
            return res.status(404).send({ erro: "Comprovante não encontrado" });
        }

        res.send({ documento });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function enviarDocumento(req, res) {
    try {
        const prestador = await enviarComprovante(req.params.id, req.params.certificacaoId, req.usuario.id, req.body.documento);

        if (!prestador) {
            return res.status(404).send({ erro: "Certificação não encontrada" });
        }

        res.send({ mensagem: "Comprovante enviado" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function avaliar(req, res) {
    try {
        const prestador = await avaliarCertificacao(req.params.id, req.params.certificacaoId, req.body);

        if (!prestador) {
            return res.status(404).send({ erro: "Certificação não encontrada ou alterada pelo prestador. Recarregue a lista." });
        }

        res.send({ mensagem: "Certificação atualizada" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
