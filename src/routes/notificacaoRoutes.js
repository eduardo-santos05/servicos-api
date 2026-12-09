import { listar, marcarComoLida, marcarTodasComoLidas, remover } from "../controllers/notificacaoController.js";
import { autenticar } from "../middlewares/autenticar.js";

export function notificacaoRoutes(router) {
    router.get("/notificacoes", autenticar, listar);
    router.put("/notificacoes/lidas", autenticar, marcarTodasComoLidas);
    router.put("/notificacoes/:id/lida", autenticar, marcarComoLida);
    router.delete("/notificacoes/:id", autenticar, remover);
}
