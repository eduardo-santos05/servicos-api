import { cadastrarUsuario, fazerLogin, entrarComGoogle } from "../services/authService.js";
// POST /cadastro: 201 ou 400
export async function cadastrar(req, res) {
    try {
        const { usuario, emailEnviado } = await cadastrarUsuario(req.body);
        res.status(201).send({
            ...usuario.toJSON(),
            confirmacaoPendente: true,
            emailEnviado,
            mensagem: emailEnviado
                ? "Conta criada. Enviamos um link de confirmação para o seu e-mail."
                : "Conta criada, mas não conseguimos enviar o e-mail de confirmação agora. Use \"Reenviar e-mail de confirmação\" em instantes."
        });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
// POST /login: 200, 401 ou 403 (e-mail não confirmado)
export async function login(req, res) {
    try {
        let resultado = await fazerLogin(req.body.email, req.body.senha);
        if (resultado === null) {
            return res.status(401).send({ erro: "E-mail ou senha inválidos" });
        }
        res.send(resultado);
    } catch (erro) {
        res.status(erro.status ?? 400).send({ erro: erro.message, codigo: erro.codigo });
    }
}

// POST /login/google: 200, 401, 403, 409 ou 503
export async function loginGoogle(req, res) {
    try {
        res.send(await entrarComGoogle(req.body.credencial));
    } catch (erro) {
        res.status(erro.status ?? 400).send({ erro: erro.message, codigo: erro.codigo });
    }
}

// GET /config/google: ID público do cliente OAuth (vazio = botão do Google escondido)
export function configGoogle(req, res) {
    res.send({ clienteId: process.env.GOOGLE_CLIENT_ID || null });
}
