export default function validarFeedback(req, res, next) {
    const { nota, comentario } = req.body ?? {};
    const texto = comentario?.texto;

    if (typeof nota !== "number" || !Number.isFinite(nota) || nota < 1 || nota > 5) {
        return res.status(400).json({ error: "A nota precisa ser um número entre 1 e 5" });
    }

    if (typeof texto !== "string" || !texto.trim()) {
        return res.status(400).json({ error: "Escreva um comentário válido" });
    }

    next();
}

export function validarEdicaoFeedback(req, res, next) {
    const { nota, comentario } = req.body ?? {};

    if (typeof nota !== "number" || !Number.isFinite(nota) || nota < 1 || nota > 5) {
        return res.status(400).json({ error: "A nota precisa ser um número entre 1 e 5" });
    }

    if (typeof comentario?.texto !== "string") {
        return res.status(400).json({ error: "Informe o comentário" });
    }

    next();
}
