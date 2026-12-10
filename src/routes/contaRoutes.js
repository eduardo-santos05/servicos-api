import {
    recuperarSenha,
    redefinir,
    atualizarSenha,
    buscarInativos,
    atualizarSituacao,
    confirmar,
    reenviarConfirmacao,
    inativarConta,
    solicitarExclusao
} from "../controllers/contaController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function contaRoutes(router) {
    router.post("/recuperar-senha", recuperarSenha);
    router.post("/redefinir-senha", redefinir);
    router.put("/usuarios/:id/senha", autenticar, atualizarSenha);
    router.post("/usuarios/inativos", autenticar, somenteAdmin, buscarInativos);
    router.put("/usuarios/:id/situacao", autenticar, somenteAdmin, atualizarSituacao);
    router.post("/confirmar-email", confirmar);
    router.post("/reenviar-confirmacao", reenviarConfirmacao);
    router.put("/usuarios/:id/inativar", autenticar, inativarConta);
    router.post("/usuarios/:id/exclusao", autenticar, solicitarExclusao);
}
