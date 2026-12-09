import mongoose from "mongoose";

export default function validarServico(req, res, next) {
    const { prestadorId, descricao, titulo, categoria, modalidadeAtendimento, precificacao } = req.body;

    // O prestador pode omitir o prestadorId ao cadastrar um serviço no próprio catálogo
    if (prestadorId != null && !mongoose.isValidObjectId(prestadorId)) {
        return res.status(400).send({ erro: "Informe um prestador válido" });
    }

    if (typeof titulo !== "string" || !titulo.trim()) {
        return res.status(400).send({ erro: "Informe o título do serviço" });
    }

    if (typeof descricao !== "string" || !descricao.trim()) {
        return res.status(400).send({ erro: "Descreva o serviço" });
    }

    if (!categoria || typeof categoria.nome !== "string" || !categoria.nome.trim()) {
        return res.status(400).send({ erro: "Informe a categoria do serviço" });
    }

    if (!modalidadeAtendimento) {
        return res.status(400).send({ erro: "Informe a modalidade de atendimento" });
    }

    if (!precificacao || !precificacao.modelo) {
        return res.status(400).send({ erro: "Informe o modelo de precificação" });
    }

    if (req.body.feedback !== undefined || req.body.avaliacao !== undefined || req.body.comentarios !== undefined) {
        return res.status(400).send({ erro: "Não é permitido enviar avaliações na criação do serviço" });
    }

    next();
}