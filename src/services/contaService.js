import bcrypt from "bcryptjs";
import crypto from "crypto";
import { buscarPorEmail, buscarPorId, buscarInativos, atualizarPorId } from "../repositories/usuarioRepository.js";
import {
    buscarUsuarioComSenhaPorId,
    atualizarSenhaHash,
    salvarRecuperacao,
    removerRecuperacoesDoUsuario,
    usarRecuperacao
} from "../repositories/contaRepository.js";
import { enviarEmail } from "../utils/enviarEmail.js";

const MINUTOS_VALIDADE_TOKEN = 30;

function validarNovaSenha(senha) {
    // Mesma regra do cadastro
    if (typeof senha !== "string" || senha.length < 8) {
        throw new Error("A senha precisa ter pelo menos 8 caracteres");
    }
}

function gerarHashDoToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

// A resposta é sempre a mesma, exista ou não a conta, para não revelar quais e-mails estão cadastrados
export async function solicitarRecuperacaoSenha(email) {
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error("Informe um e-mail válido");
    }

    const usuario = await buscarPorEmail(email);

    if (!usuario || !usuario.ativo) {
        return;
    }

    const token = crypto.randomBytes(32).toString("hex");

    // Um novo pedido invalida os anteriores
    await removerRecuperacoesDoUsuario(usuario._id);
    await salvarRecuperacao({
        usuarioId: usuario._id,
        tokenHash: gerarHashDoToken(token),
        expiraEm: new Date(Date.now() + MINUTOS_VALIDADE_TOKEN * 60 * 1000)
    });

    const enderecoDoSite = (process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, "");
    const link = `${enderecoDoSite}/pages/publico/redefinir-senha.html?token=${token}`;

    await enviarEmail({
        para: usuario.email,
        assunto: "Redefinição de senha",
        texto: `Olá, ${usuario.nome}. Para criar uma nova senha, abra o link abaixo em até ${MINUTOS_VALIDADE_TOKEN} minutos:\n${link}\nSe você não pediu a redefinição, ignore esta mensagem.`
    });
}

export async function redefinirSenha(token, senha) {
    if (typeof token !== "string" || !token.trim()) {
        throw new Error("Link de redefinição inválido ou expirado");
    }

    validarNovaSenha(senha);

    const recuperacao = await usarRecuperacao(gerarHashDoToken(token.trim()));

    if (!recuperacao) {
        throw new Error("Link de redefinição inválido ou expirado");
    }

    const usuario = await atualizarSenhaHash(recuperacao.usuarioId, await bcrypt.hash(senha, 10));

    if (!usuario) {
        throw new Error("Link de redefinição inválido ou expirado");
    }

    return usuario;
}

export async function alterarSenha(id, senhaAtual, novaSenha) {
    if (typeof senhaAtual !== "string" || !senhaAtual) {
        throw new Error("Informe a senha atual");
    }

    validarNovaSenha(novaSenha);

    const usuario = await buscarUsuarioComSenhaPorId(id);

    if (!usuario) {
        return null;
    }

    if (!await bcrypt.compare(senhaAtual, usuario.senhaHash)) {
        throw new Error("A senha atual está incorreta");
    }

    if (senhaAtual === novaSenha) {
        throw new Error("A nova senha precisa ser diferente da atual");
    }

    return await atualizarSenhaHash(id, await bcrypt.hash(novaSenha, 10));
}

export async function buscarUsuariosInativos() {
    return await buscarInativos();
}

export async function alterarSituacaoUsuario(id, ativo, solicitante) {
    if (typeof ativo !== "boolean") {
        throw new Error("Informe a situação da conta em \"ativo\" (true ou false)");
    }

    if (String(id) === String(solicitante.id)) {
        throw new Error("Você não pode alterar a situação da sua própria conta");
    }

    if (!await buscarPorId(id)) {
        return null;
    }

    return await atualizarPorId(id, { $set: { ativo } });
}
