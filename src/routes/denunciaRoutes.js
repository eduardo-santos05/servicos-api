import {
    listar,
    listarMinhas,
    buscarPorId,
    buscarPorStatus,
    criar,
    registrarProvidencia
} from "../controllers/denunciaController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function denunciaRoutes(router) {
    router.get("/denuncias/minhas", autenticar, listarMinhas);
    router.get("/denuncias", autenticar, somenteAdmin, listar);
    router.get("/denuncias/:id", autenticar, somenteAdmin, buscarPorId);
    router.post("/denuncias/filtrar-por-status", autenticar, somenteAdmin, buscarPorStatus);
    router.post("/denuncias", autenticar, criar);
    router.put("/denuncias/:id/providencia", autenticar, somenteAdmin, registrarProvidencia);
}
