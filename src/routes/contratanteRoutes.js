import {
    listar,
    buscarPorId,
    buscarAtivos,
    buscarPorTipoPessoa,
    criar,
    atualizar,
    remover
} from "../controllers/contratanteController.js";
import validarDocumento from "../middlewares/validarDocumento.js";

// Recebe o router do app.js e cadastra as rotas de itens
export function contratanteRoutes(router) {
    router.get("/contratantes", listar);
    router.get("/contratantes/:id", buscarPorId);
    router.post("/contratantes/ativos", buscarAtivos);
    router.post("/contratantes/filtrar-por-tipo-pessoa", buscarPorTipoPessoa);
    router.post("/contratantes", validarDocumento, criar);
    router.put("/contratantes/:id", validarDocumento, atualizar);
    router.delete("/contratantes/:id", remover);
}