import { listar, buscarPorId, buscarAtivos, buscarMeuPerfil, buscarPorPerfil, criar, atualizar, remover } from "../controllers/usuarioController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function usuarioRoutes(router) {
    router.get("/usuarios", autenticar, somenteAdmin, listar);
    router.get("/usuarios/meu-perfil", autenticar, buscarMeuPerfil);
    router.get("/usuarios/:id", autenticar, buscarPorId);
    router.post("/usuarios/ativos", autenticar, somenteAdmin, buscarAtivos);
    router.post("/usuarios/buscar-por-perfil", autenticar, somenteAdmin, buscarPorPerfil);
    router.post("/usuarios", autenticar, somenteAdmin, criar);
    router.put("/usuarios/:id", autenticar, atualizar);
    router.delete("/usuarios/:id", autenticar, somenteAdmin, remover);
}
