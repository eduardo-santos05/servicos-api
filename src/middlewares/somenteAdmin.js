export function somenteAdmin(req, res, next) {
    if (!req.usuario?.perfis?.includes("admin")) {
        return res.status(403).send({ erro: "Apenas o administrador pode fazer isso" });
    }
    next();
}
