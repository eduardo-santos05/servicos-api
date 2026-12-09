import {
    recuperarSenha,
    redefinir,
    atualizarSenha,
    buscarInativos,
    atualizarSituacao
} from "../controllers/contaController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function contaRoutes(router) {
    router.post("/recuperar-senha", recuperarSenha);
    router.post("/redefinir-senha", redefinir);
    router.put("/usuarios/:id/senha", autenticar, atualizarSenha);
    router.post("/usuarios/inativos", autenticar, somenteAdmin, buscarInativos);
    router.put("/usuarios/:id/situacao", autenticar, somenteAdmin, atualizarSituacao);
}
