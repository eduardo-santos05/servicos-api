import {
    listar,
    buscarPorId,
    buscarAtivos,
    buscarPorPerfil,
    criar,
    atualizar,
    remover
} from "../controllers/usuarioController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

// Recebe o router do app.js e cadastra as rotas de itens
export function usuarioRoutes(router) {
    router.get("/usuarios", listar);
    router.get("/usuarios/:id", buscarPorId);
    router.post("/usuarios/ativos", buscarAtivos);
    router.post("/usuarios/buscar-por-perfil", buscarPorPerfil)
    router.post("/usuarios", criar);
    router.put("/usuarios/:id", autenticar, atualizar);
    router.delete("/usuarios/:id", autenticar, somenteAdmin, remover);
}