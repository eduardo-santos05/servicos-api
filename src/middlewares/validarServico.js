export default function validarServico(req, res, next) {
    let idPrestador = req.body.prestadorId
    let idContratante = req.body.contratanteId
    let descricao = req.body.descricao

    if (!idPrestador || idPrestador.trim() === "" || !idContratante || idContratante.trim() === "") {
        return res.status(400).send({ erro: "Informe o prestador e o contratante" })
    }

    if (!descricao || descricao.trim() === "") {
        return res.status(400).send({ erro: "Descreva o serviço" })
    }

    next()
}