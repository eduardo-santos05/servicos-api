import jwt from "jsonwebtoken";
import Usuario from "../models/Usuario.js";

export async function autenticar(req, res, next) {
    const header = req.headers.authorization;

    if (!header) {
        return res.status(401).send({ erro: "Token não informado" });
    }

    const [tipo, token, ...extra] = header.split(" ");

    if (tipo !== "Bearer" || !token || extra.length) {
        return res.status(401).send({ erro: "Formato inválido. Use: Bearer <token>" });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).send({ erro: "JWT_SECRET não está configurado" });
    }

    try {
        const dados = jwt.verify(token, process.env.JWT_SECRET);
        const usuario = await Usuario.findById(dados.id).select("nome email perfis ativo senhaAlteradaEm");

        if (!usuario || !usuario.ativo) {
            return res.status(401).send({ erro: "Usuário inexistente ou inativo" });
        }

        // Token emitido antes da última troca de senha: a sessão foi encerrada
        if (usuario.senhaAlteradaEm && dados.iat < Math.floor(usuario.senhaAlteradaEm.getTime() / 1000)) {
            return res.status(401).send({ erro: "Sua senha foi alterada. Entre novamente." });
        }

        req.usuario = {
            id: usuario._id.toString(),
            nome: usuario.nome,
            email: usuario.email,
            perfis: usuario.perfis ?? []
        };

        next();
    } catch (erro) {
        if (erro.name === "JsonWebTokenError" || erro.name === "TokenExpiredError") {
            return res.status(401).send({ erro: "Token inválido ou expirado" });
        }

        return res.status(500).send({ erro: "Não foi possível validar a sessão" });
    }
}
