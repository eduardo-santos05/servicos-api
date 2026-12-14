// Mostra o método e o caminho de cada requisição, sem os parâmetros da URL
export function registrarLog(req, res, next) {
    console.log(`${req.method} ${req.url.split("?")[0]}`);
    next();
}
