import { cadastrar, login, loginGoogle, configGoogle } from "../controllers/authController.js";

export function authRoutes(router) {
    router.post("/cadastro", cadastrar);
    router.post("/login", login);
    router.post("/login/google", loginGoogle);
    router.get("/config/google", configGoogle);
}
