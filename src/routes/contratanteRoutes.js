import {
    listar,
    buscarPorId,
    buscarMeuPerfil,
    buscarAtivos,
    buscarPorTipoPessoa,
    criar,
    atualizar,
    remover
} from "../controllers/contratanteController.js";

import validarDocumento from "../middlewares/validarDocumento.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function contratanteRoutes(router) {
    router.get("/contratantes/meu-perfil", autenticar, buscarMeuPerfil);
    router.get("/contratantes", autenticar, somenteAdmin, listar);
    router.get("/contratantes/:id", autenticar, somenteAdmin, buscarPorId);
    router.post("/contratantes/ativos", autenticar, somenteAdmin, buscarAtivos);
    router.post("/contratantes/filtrar-por-tipo-pessoa", autenticar, somenteAdmin, buscarPorTipoPessoa);
    router.post("/contratantes", autenticar, validarDocumento, criar);
    router.put("/contratantes/:id", autenticar, validarDocumento, atualizar);
    router.delete("/contratantes/:id", autenticar, somenteAdmin, remover);
}