import express from "express";
import path from "path";
import { registrarLog } from "./middlewares/registrarLog.js";
import { usuarioRoutes } from "./routes/usuarioRoutes.js";
import { servicoRoutes } from "./routes/servicoRoutes.js";
import { prestadorRoutes } from "./routes/prestadorRoutes.js";
import { contratanteRoutes } from "./routes/contratanteRoutes.js";
import { authRoutes } from "./routes/authRoutes.js";
import { gerarNotificacoes } from "./middlewares/gerarNotificacoes.js";
import { contaRoutes } from "./routes/contaRoutes.js";
import { categoriaRoutes } from "./routes/categoriaRoutes.js";
import { denunciaRoutes } from "./routes/denunciaRoutes.js";
import { notificacaoRoutes } from "./routes/notificacaoRoutes.js";
import { meusServicosRoutes } from "./routes/meusServicosRoutes.js";

// Cria a aplicação Express
let router = express();

// Remove o cabeçalho que identifica o Express
router.disable("x-powered-by");

// Configura os proxies confiáveis
if (process.env.TRUST_PROXY) {
    router.set("trust proxy", Number.isNaN(Number(process.env.TRUST_PROXY)) ? process.env.TRUST_PROXY : Number(process.env.TRUST_PROXY));
}

// Define os cabeçalhos de segurança
router.use((req, res, next) => {
    res.set({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer"
    });
    next();
});

// O perfil do prestador leva as imagens do portfólio (até 10), por isso aceita um corpo maior
router.put("/prestadores/:id", express.json({ limit: "4mb" }));

// Lê JSON de até 1 MB
router.use(express.json({ limit: "1mb" }));

// Garante que req.body exista
router.use((req, res, next) => {
    req.body ??= {};
    next();
});

// Registra o log das requisições
router.use(registrarLog);

// Gera notificações após o sucesso nas rotas de serviço
router.use(gerarNotificacoes);

// Serve o front end, com revalidação de cache
router.use(express.static(path.resolve(import.meta.dirname, "view"), {
    setHeaders: res => res.setHeader("Cache-Control", "no-cache")
}));

// Registra as rotas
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

// Responde 404 para rotas inexistentes
router.use((req, res) => {
    res.status(404).send({ erro: "Rota não encontrada" });
});

// Trata os erros da aplicação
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
