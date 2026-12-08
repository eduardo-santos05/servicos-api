import express from "express";
import { registrarLog } from "./middlewares/registrarLog.js";
import { usuarioRoutes } from "./routes/usuarioRoutes.js";
import { servicoRoutes } from "./routes/servicoRoutes.js";
import { prestadorRoutes } from "./routes/prestadorRoutes.js";
import { contratanteRoutes } from "./routes/contratanteRoutes.js"
import { authRoutes } from "./routes/authRoutes.js";

let router = express();

router.disable("x-powered-by");

router.use(express.json());

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

router.use(registrarLog);

// Rotas: cada recurso cadastra as suas
usuarioRoutes(router);
servicoRoutes(router);
prestadorRoutes(router);
contratanteRoutes(router);
authRoutes(router);

router.use((req, res) => {
    res.status(404).send({ erro: "Rota não encontrada" });
});

router.use((erro, req, res, next) => {
    if (res.headersSent) {
        return next(erro);
    }

    if (erro.type === "entity.parse.failed") {
        return res.status(400).send({ erro: "JSON inválido no corpo da requisição" });
    }

    if (erro.type === "entity.too.large") {
        return res.status(413).send({ erro: "Corpo da requisição grande demais" });
    }

    console.error(erro);
    res.status(500).send({ erro: "Erro interno do servidor" });
});

export default router;
