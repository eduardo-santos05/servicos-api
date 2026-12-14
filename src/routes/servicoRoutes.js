import {
    listar,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorModalidadeAtendimento,
    buscarPorStatusPublicacao,
    criar,
    adicionarFeedback,
    editarFeedback,
    buscarFeedback,
    ocultarComentario,
    atualizar,
    remover,
    atualizarStatus,
    atualizarPublicacao,
    listarAtendimentosAdmin,
    intervirAtendimentoAdmin
} from "../controllers/servicoController.js";
import validarServico from "../middlewares/validarServico.js";
import validarFeedback, { validarEdicaoFeedback } from "../middlewares/validarFeedback.js";
import { autenticar } from "../middlewares/autenticar.js";
import { autorizarContratanteDoServico, autorizarPrestadorDoServico, autorizarEdicaoDoServico, autorizarRemocaoDoServico } from "../middlewares/autorizarServico.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

// Recebe o router do app.js e cadastra as rotas de itens
export function servicoRoutes(router) {
    router.get("/atendimentos", autenticar, somenteAdmin, listarAtendimentosAdmin);
    router.put("/atendimentos/:id/status", autenticar, somenteAdmin, intervirAtendimentoAdmin);
    router.get("/servicos", listar);
    router.get("/servicos/:id", buscarPorId);
    router.post("/servicos/filtrar-por-id-da-categoria", buscarPorCategoriaId);
    router.post("/servicos/filtrar-por-nome-da-categoria", buscarPorCategoriaNome);
    router.post("/servicos/filtrar-por-tags", buscarPorTags);
    router.post("/servicos/filtrar-por-modalidade-de-atendimento", buscarPorModalidadeAtendimento);
    router.post("/servicos/filtrar-por-status-publicacao", autenticar, somenteAdmin, buscarPorStatusPublicacao);
    router.post("/servicos", autenticar, validarServico, criar);
    router.put("/servicos/:id/feedback", autenticar, autorizarContratanteDoServico, validarFeedback, adicionarFeedback);
    router.put("/servicos/:id/feedback/edicao", autenticar, autorizarContratanteDoServico, validarEdicaoFeedback, editarFeedback);
    router.get("/servicos/:id/feedback", autenticar, somenteAdmin, buscarFeedback);
    router.put("/servicos/:id/feedback/moderacao", autenticar, somenteAdmin, ocultarComentario);
    router.put("/servicos/:id", autenticar, autorizarEdicaoDoServico, atualizar);
    router.put("/servicos/:id/status", autenticar, atualizarStatus);
    router.put("/servicos/:id/publicacao", autenticar, autorizarPrestadorDoServico, atualizarPublicacao);
    router.delete("/servicos/:id", autenticar, autorizarRemocaoDoServico, remover);
}
