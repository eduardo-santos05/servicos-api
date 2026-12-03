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
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

// Recebe o router do app.js e cadastra as rotas de itens
export function contratanteRoutes(router) {
    router.get("/contratantes", autenticar, listar);
    router.get("/contratantes/:id", autenticar, buscarPorId);
    router.post("/contratantes/ativos", autenticar, buscarAtivos);
    router.post("/contratantes/filtrar-por-tipo-pessoa", autenticar, buscarPorTipoPessoa);
    router.post("/contratantes", autenticar, validarDocumento, criar);
    router.put("/contratantes/:id", autenticar, validarDocumento, atualizar);
    router.delete("/contratantes/:id", autenticar, somenteAdmin, remover);
}