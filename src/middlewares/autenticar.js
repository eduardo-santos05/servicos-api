import jwt from "jsonwebtoken";
export function autenticar(req, res, next) {
    let header = req.headers.authorization;
    if (!header) {
        return res.status(401).send({ erro: "Token não informado" });
    }
    let partes = header.split(" ");
    if (partes[0] !== "Bearer" || !partes[1]) {
        return res.status(401).send({ erro: "Formato inválido. Use: Bearer <token>" });
    }
    let dados;
    try {
        dados = jwt.verify(partes[1], process.env.JWT_SECRET);
    } catch (erro) {
        return res.status(401).send({ erro: "Token inválido ou expirado" });
    }
    req.usuario = { id: dados.id, nome: dados.nome, email: dados.email, perfis: dados.perfis };
    next();
}