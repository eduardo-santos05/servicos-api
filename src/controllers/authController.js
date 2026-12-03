import { cadastrarUsuario, fazerLogin } from "../services/authService.js";
// POST /cadastro: 201 ou 400
export async function cadastrar(req, res) {
    try {
        let usuario = await cadastrarUsuario(req.body);
        res.status(201).send(usuario);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
// POST /login: 200 ou 401
export async function login(req, res) {
    try {
        let resultado = await fazerLogin(req.body.email, req.body.senha);
        if (resultado === null) {
            return res.status(401).send({ erro: "E-mail ou senha inválidos" });
        }
        res.send(resultado);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}