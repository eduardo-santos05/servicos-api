import {
    recuperarSenha,
    redefinir,
    atualizarSenha,
    buscarInativos,
    atualizarSituacao,
    confirmar,
    reenviarConfirmacao,
    inativarConta,
    solicitarExclusao,
    buscarPreferencias,
    atualizarPreferencias
} from "../controllers/contaController.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";
import { limitarTentativas, chavePorEmail } from "../middlewares/limitarTentativas.js";

const MINUTO = 60 * 1000;
// Rotas que enviam e-mail ou conferem token: poucas chamadas por origem
const limiteEmails = limitarTentativas({ janelaMs: 15 * MINUTO, max: 5, chave: chavePorEmail });
const limiteTokens = limitarTentativas({ janelaMs: 15 * MINUTO, max: 20 });
// Rotas logadas que conferem a senha atual (alterar senha, inativar, excluir): impedem adivinhar a senha com uma sessão roubada
const limiteSenha = limitarTentativas({ janelaMs: 15 * MINUTO, max: 10, chave: req => req.path });

export function contaRoutes(router) {
    router.get("/conta/preferencias", autenticar, buscarPreferencias);
    router.put("/conta/preferencias", autenticar, atualizarPreferencias);
    router.post("/recuperar-senha", limiteEmails, recuperarSenha);
    router.post("/redefinir-senha", limiteTokens, redefinir);
    router.put("/usuarios/:id/senha", limiteSenha, autenticar, atualizarSenha);
    router.post("/usuarios/inativos", autenticar, somenteAdmin, buscarInativos);
    router.put("/usuarios/:id/situacao", autenticar, somenteAdmin, atualizarSituacao);
    router.post("/confirmar-email", limiteTokens, confirmar);
    router.post("/reenviar-confirmacao", limiteEmails, reenviarConfirmacao);
    router.put("/usuarios/:id/inativar", limiteSenha, autenticar, inativarConta);
    router.post("/usuarios/:id/exclusao", limiteSenha, autenticar, solicitarExclusao);
}
