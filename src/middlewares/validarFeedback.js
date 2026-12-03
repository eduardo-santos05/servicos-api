
export default function validarFeedback(req, res, next) {
    let nota = req.body.nota
    let comentario = req.body.comentario?.texto

    if (nota === undefined || nota === null) {
        return res.status(400).json({ error: "Nota não fornecida" })
    }

    if (1 > nota || nota > 5) {
        return res.status(400).json({ error: "A nota precisa ser um número entre 1 e 5" })
    }

    if (!comentario || comentario.trim() === "") {
        return res.status(400).json({ error: "Escreva um comentário" })
    }

    next()
}