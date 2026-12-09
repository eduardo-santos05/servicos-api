import {
    listar,
    listarTodas,
    buscarPorId,
    criar,
    atualizar,
    atualizarSituacao,
    remover
} from "../controllers/categoriaController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function categoriaRoutes(router) {
    router.get("/categorias", listar);
    router.get("/categorias/todas", autenticar, somenteAdmin, listarTodas);
    router.get("/categorias/:id", buscarPorId);
    router.post("/categorias", autenticar, somenteAdmin, criar);
    router.put("/categorias/:id", autenticar, somenteAdmin, atualizar);
    router.put("/categorias/:id/situacao", autenticar, somenteAdmin, atualizarSituacao);
    router.delete("/categorias/:id", autenticar, somenteAdmin, remover);
}
