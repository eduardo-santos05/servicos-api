import { cadastrar, login } from "../controllers/authController.js";

export function authRoutes(router) {
    router.post("/cadastro", cadastrar);
    router.post("/login", login);
}