import express from "express";
import path from "path";
import { registrarLog } from "./middlewares/registrarLog.js";
import { usuarioRoutes } from "./routes/usuarioRoutes.js";
import { servicoRoutes } from "./routes/servicoRoutes.js";
import { prestadorRoutes } from "./routes/prestadorRoutes.js";
import { contratanteRoutes } from "./routes/contratanteRoutes.js"
import { authRoutes } from "./routes/authRoutes.js";
import { gerarNotificacoes } from "./middlewares/gerarNotificacoes.js";
import { contaRoutes } from "./routes/contaRoutes.js";
import { categoriaRoutes } from "./routes/categoriaRoutes.js";
import { denunciaRoutes } from "./routes/denunciaRoutes.js";
import { notificacaoRoutes } from "./routes/notificacaoRoutes.js";
import { meusServicosRoutes } from "./routes/meusServicosRoutes.js";

let router = express();

router.disable("x-powered-by");

// Limite maior para aceitar a foto de perfil enviada pelo dispositivo (imagem em base64)
router.use(express.json({ limit: "1mb" }));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

router.use(registrarLog);

// Cria as notificações depois das respostas de sucesso das rotas de serviço
router.use(gerarNotificacoes);

// Front end (HTML, CSS e JS): arquivos estáticos da pasta src/view
// no-cache: o navegador sempre revalida (ETag) e não fica preso a um CSS/JS antigo depois de uma atualização
router.use(express.static(path.resolve(import.meta.dirname, "view"), {
    setHeaders: res => res.setHeader("Cache-Control", "no-cache")
}));

// Rotas: cada recurso cadastra as suas
usuarioRoutes(router);
servicoRoutes(router);
prestadorRoutes(router);
contratanteRoutes(router);
authRoutes(router);
contaRoutes(router);
categoriaRoutes(router);
denunciaRoutes(router);
notificacaoRoutes(router);
meusServicosRoutes(router);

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
