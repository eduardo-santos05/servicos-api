import { listarComoContratante, listarComoPrestador, buscarPorId } from "../controllers/meusServicosController.js";
import { autenticar } from "../middlewares/autenticar.js";

export function meusServicosRoutes(router) {
    router.get("/meus-servicos/contratante", autenticar, listarComoContratante);
    router.get("/meus-servicos/prestador", autenticar, listarComoPrestador);
    router.get("/meus-servicos/:id", autenticar, buscarPorId);
}
