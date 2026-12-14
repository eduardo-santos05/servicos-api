import { listar, buscarPorId, buscarAtivos, buscarMeuPerfil, buscarPorPerfil, criar, atualizar, remover } from "../controllers/usuarioController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";
import { limitarTentativas } from "../middlewares/limitarTentativas.js";

// A troca de e-mail confere a senha atual: limita tentativas de adivinhá-la com uma sessão roubada
const limiteEdicao = limitarTentativas({ janelaMs: 15 * 60 * 1000, max: 30 });

export function usuarioRoutes(router) {
    router.get("/usuarios", autenticar, somenteAdmin, listar);
    router.get("/usuarios/meu-perfil", autenticar, buscarMeuPerfil);
    router.get("/usuarios/:id", autenticar, buscarPorId);
    router.post("/usuarios/ativos", autenticar, somenteAdmin, buscarAtivos);
    router.post("/usuarios/buscar-por-perfil", autenticar, somenteAdmin, buscarPorPerfil);
    router.post("/usuarios", autenticar, somenteAdmin, criar);
    router.put("/usuarios/:id", limiteEdicao, autenticar, atualizar);
    router.delete("/usuarios/:id", autenticar, somenteAdmin, remover);
}
