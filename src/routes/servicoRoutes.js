import {
    listar,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorModalidadeAtendimento,
    buscarPorStatusAtendimento,
    buscarPorStatusPublicacao,
    criar,
    adicionarFeedback,
    atualizar,
    remover
} from "../controllers/servicoController.js";
import validarServico from "../middlewares/validarServico.js";
import validarFeedback from "../middlewares/validarFeedback.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

// Recebe o router do app.js e cadastra as rotas de itens
export function servicoRoutes(router) {
    router.get("/servicos", listar);
    router.get("/servicos/:id", buscarPorId);
    router.post("/servicos/filtrar-por-id-da-categoria", buscarPorCategoriaId);
    router.post("/servicos/filtrar-por-nome-da-categoria", buscarPorCategoriaNome);
    router.post("/servicos/filtrar-por-tags", buscarPorTags);
    router.post("/servicos/filtrar-por-modalidade-de-atendimento", buscarPorModalidadeAtendimento);
    router.post("/servicos/filtrar-por-status-atendimento", buscarPorStatusAtendimento);
    router.post("/servicos/filtrar-por-status-publicacao", buscarPorStatusPublicacao);
    router.post("/servicos", autenticar, validarServico, criar);
    router.put("/servicos/:id/feedback", autenticar, validarFeedback, adicionarFeedback);
    router.put("/servicos/:id", autenticar, atualizar);
    router.delete("/servicos/:id", autenticar, somenteAdmin, remover);
}