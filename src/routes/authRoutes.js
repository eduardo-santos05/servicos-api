import { cadastrar, login, loginGoogle, configGoogle } from "../controllers/authController.js";
import { limitarTentativas, chavePorEmail } from "../middlewares/limitarTentativas.js";

const MINUTO = 60 * 1000;

export function authRoutes(router) {
    router.post("/cadastro", limitarTentativas({ janelaMs: 60 * MINUTO, max: 10 }), cadastrar);
    // Por origem + e-mail: segura tentativas de adivinhar a senha de uma conta
    router.post("/login", limitarTentativas({ janelaMs: 15 * MINUTO, max: 10, chave: chavePorEmail }), limitarTentativas({ janelaMs: 15 * MINUTO, max: 60 }), login);
    router.post("/login/google", limitarTentativas({ janelaMs: 15 * MINUTO, max: 30 }), loginGoogle);
    router.get("/config/google", configGoogle);
}
