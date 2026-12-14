import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { buscarPorEmail, buscarPorEmailComSenha, salvar, atualizarPorId } from "../repositories/usuarioRepository.js";
import { definirSituacaoDosPerfis } from "../repositories/contaRepository.js";
import { enviarConfirmacaoEmail } from "./contaService.js";

// Erro com status HTTP e código para o front end decidir o que mostrar
export class ErroDeAcesso extends Error {
    constructor(mensagem, status, codigo) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
    }
}

function validarNovaSenha(senha) {
    if (typeof senha !== "string" || senha.length < 8) {
        throw new Error("A senha precisa ter pelo menos 8 caracteres");
    }

    if (!/\p{Lu}/u.test(senha)) {
        throw new Error("A senha precisa ter pelo menos uma letra maiúscula");
    }

    if (!/\p{N}/u.test(senha)) {
        throw new Error("A senha precisa ter pelo menos um número");
    }

    if (!/[^\p{L}\p{N}\s]/u.test(senha)) {
        throw new Error("A senha precisa ter pelo menos um caractere especial");
    }
}

export async function cadastrarUsuario(dados) {

    if (typeof dados.nome !== "string" || !dados.nome.trim()) {
        throw new Error("O nome é obrigatório");
    }

    if (typeof dados.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) {
        throw new Error("Informe um e-mail válido");
    }

    validarNovaSenha(dados.senha);

    const email = dados.email.trim().toLowerCase();

    const existente = await buscarPorEmail(email);
    const senhaHash = await bcrypt.hash(dados.senha, 10);

    if (existente && existente.emailConfirmado === false) {
        const usuario = await atualizarPorId(existente._id, { $set: { nome: dados.nome.trim(), senhaHash, senhaAlteradaEm: new Date() } });
        const envio = await enviarConfirmacaoEmail(usuario);

        return { usuario, emailEnviado: envio.enviado };
    }

    if (existente) {
        throw new Error("E-mail já cadastrado");
    }

    // A conta só permite login depois que o e-mail for confirmado pelo link enviado
    const usuario = await salvar({ nome: dados.nome.trim(), email, senhaHash, emailConfirmado: false });
    const envio = await enviarConfirmacaoEmail(usuario);

    return { usuario, emailEnviado: envio.enviado };
}

export async function fazerLogin(email, senha) {
    if (typeof email !== "string" || typeof senha !== "string") {
        return null;
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET não está configurado");
    }

    let usuario = await buscarPorEmailComSenha(email);

    if (!usuario) {
        return null;
    }

    if (!await bcrypt.compare(senha, usuario.senhaHash)) {
        return null;
    }

    // Inativada por um administrador: continua bloqueada
    if (!usuario.ativo && usuario.inativadoPor !== "usuario") {
        return null;
    }

    if (usuario.emailConfirmado === false) {
        throw new ErroDeAcesso("Confirme o seu e-mail para entrar. Enviamos um link para a sua caixa de entrada.", 403, "email_nao_confirmado");
    }

    // Inativada pelo próprio usuário (ou com exclusão agendada): o login reativa a conta e cancela a exclusão
    let aviso = null;

    if (!usuario.ativo || usuario.exclusaoAgendadaPara) {
        aviso = usuario.exclusaoAgendadaPara ? "A exclusão da sua conta foi cancelada e ela está ativa novamente." : "A sua conta foi reativada.";

        await atualizarPorId(usuario._id, { $set: { ativo: true, inativadoPor: null, inativadoEm: null, exclusaoAgendadaPara: null } });
        await definirSituacaoDosPerfis(usuario._id, true);
        usuario = await buscarPorEmailComSenha(email);
    }

    return { usuario: usuario.toJSON(), token: gerarToken(usuario), aviso };
}

export function gerarToken(usuario) {
    return jwt.sign(
        { id: usuario._id.toString(), nome: usuario.nome, email: usuario.email, perfis: usuario.perfis ?? [] },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );
}

// Confere com o Google se o token recebido do botão "Continuar com Google" é válido e foi emitido para este site
async function validarTokenGoogle(credencial) {
    const clienteId = process.env.GOOGLE_CLIENT_ID;

    if (!clienteId) {
        throw new ErroDeAcesso("O login com Google não está configurado", 503, "google_desativado");
    }

    const resposta = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credencial)}`);
    const dados = await resposta.json().catch(() => null);

    const emissorValido = dados?.iss === "accounts.google.com" || dados?.iss === "https://accounts.google.com";

    if (!resposta.ok || !dados || dados.aud !== clienteId || !emissorValido || Number(dados.exp) * 1000 < Date.now()) {
        throw new ErroDeAcesso("Não foi possível confirmar a sua conta Google. Tente novamente.", 401, "google_invalido");
    }

    if (dados.email_verified !== true && dados.email_verified !== "true") {
        throw new ErroDeAcesso("O e-mail da sua conta Google não está verificado.", 401, "google_invalido");
    }

    return { googleId: dados.sub, email: dados.email.toLowerCase(), nome: dados.name || dados.email.split("@")[0] };
}

// Login e cadastro com Google: cria a conta na primeira vez ou vincula a uma conta existente com o mesmo e-mail
export async function entrarComGoogle(credencial) {
    if (typeof credencial !== "string" || !credencial) {
        throw new ErroDeAcesso("Credencial do Google ausente", 400, "google_invalido");
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET não está configurado");
    }

    const google = await validarTokenGoogle(credencial);
    let usuario = await buscarPorEmailComSenha(google.email);
    let novo = false;
    let aviso = null;

    if (!usuario) {
        const senhaHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
        await salvar({ nome: google.nome, email: google.email, senhaHash, googleId: google.googleId, emailConfirmado: true });
        novo = true;
    } else {
        if (!usuario.ativo && usuario.inativadoPor !== "usuario") {
            throw new ErroDeAcesso("Esta conta está inativa. Fale com o suporte.", 403, "conta_inativa");
        }

        if (usuario.googleId && usuario.googleId !== google.googleId) {
            throw new ErroDeAcesso("Este e-mail já está vinculado a outra conta Google.", 409, "google_conflito");
        }

        const alteracoes = { googleId: google.googleId, emailConfirmado: true };

        if (usuario.emailConfirmado === false) {
            alteracoes.senhaHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
            alteracoes.senhaAlteradaEm = new Date();
        }

        if (!usuario.ativo || usuario.exclusaoAgendadaPara) {
            aviso = usuario.exclusaoAgendadaPara ? "A exclusão da sua conta foi cancelada e ela está ativa novamente." : "A sua conta foi reativada.";
            Object.assign(alteracoes, { ativo: true, inativadoPor: null, inativadoEm: null, exclusaoAgendadaPara: null });
        }

        await atualizarPorId(usuario._id, { $set: alteracoes });

        if (alteracoes.ativo === true) {
            await definirSituacaoDosPerfis(usuario._id, true);
        }
    }

    usuario = await buscarPorEmailComSenha(google.email);

    return { usuario: usuario.toJSON(), token: gerarToken(usuario), aviso, novo };
}
