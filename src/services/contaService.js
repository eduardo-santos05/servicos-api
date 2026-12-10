import bcrypt from "bcryptjs";
import crypto from "crypto";
import { buscarPorEmail, buscarPorId, buscarInativos, atualizarPorId } from "../repositories/usuarioRepository.js";
import {
    buscarUsuarioComSenhaPorId,
    atualizarSenhaHash,
    salvarRecuperacao,
    removerRecuperacoesDoUsuario,
    usarRecuperacao,
    salvarConfirmacaoEmail,
    removerConfirmacoesDoUsuario,
    usarConfirmacaoEmail,
    buscarContasComExclusaoVencida,
    excluirContaDefinitivamente
} from "../repositories/contaRepository.js";
import { enviarEmail, enderecoDoSite } from "../utils/enviarEmail.js";
import {
    emailConfirmacaoCadastro,
    emailRecuperacaoSenha,
    emailContaInativada,
    emailExclusaoAgendada,
    emailContaExcluida
} from "../utils/modelosEmail.js";

const MINUTOS_VALIDADE_TOKEN = 30;
const HORAS_VALIDADE_CONFIRMACAO = 24;
// Prazo entre o pedido de exclusão e a exclusão definitiva
export const DIAS_PARA_EXCLUSAO = Number(process.env.DIAS_PARA_EXCLUSAO || 30);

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

    const link = `${enderecoDoSite()}/pages/publico/redefinir-senha.html?token=${token}`;
    const mensagem = emailRecuperacaoSenha(usuario.nome, link, MINUTOS_VALIDADE_TOKEN);

    await enviarEmail({ para: usuario.email, assunto: mensagem.assunto, texto: mensagem.texto, html: mensagem.html });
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

    return await registrarSituacaoPeloAdmin(id, ativo);
}

// Admin: mantém o registro de quem inativou, para o login saber se pode reativar
export async function registrarSituacaoPeloAdmin(id, ativo) {
    return await atualizarPorId(id, {
        $set: ativo
            ? { ativo: true, inativadoPor: null, inativadoEm: null, exclusaoAgendadaPara: null }
            : { ativo: false, inativadoPor: "admin", inativadoEm: new Date() }
    });
}

/* ---------- Confirmação de e-mail ---------- */

export async function enviarConfirmacaoEmail(usuario) {
    const token = crypto.randomBytes(32).toString("hex");

    // Um novo envio invalida os links anteriores
    await removerConfirmacoesDoUsuario(usuario._id);
    await salvarConfirmacaoEmail({
        usuarioId: usuario._id,
        tokenHash: gerarHashDoToken(token),
        expiraEm: new Date(Date.now() + HORAS_VALIDADE_CONFIRMACAO * 60 * 60 * 1000)
    });

    const link = `${enderecoDoSite()}/pages/publico/confirmar-email.html?token=${token}`;
    const email = emailConfirmacaoCadastro(usuario.nome, link, HORAS_VALIDADE_CONFIRMACAO);

    // Devolve { enviado } para quem chamou poder avisar o usuário quando o SMTP falhar
    return await enviarEmail({ para: usuario.email, assunto: email.assunto, texto: email.texto, html: email.html });
}

export async function confirmarEmail(token) {
    if (typeof token !== "string" || !token.trim()) {
        throw new Error("Link de confirmação inválido ou expirado");
    }

    const confirmacao = await usarConfirmacaoEmail(gerarHashDoToken(token.trim()));

    if (!confirmacao) {
        throw new Error("Link de confirmação inválido ou expirado");
    }

    const usuario = await atualizarPorId(confirmacao.usuarioId, { $set: { emailConfirmado: true } });

    if (!usuario) {
        throw new Error("Link de confirmação inválido ou expirado");
    }

    return usuario;
}

// A resposta é sempre a mesma, exista ou não a conta, para não revelar quais e-mails estão cadastrados
export async function reenviarConfirmacaoEmail(email) {
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error("Informe um e-mail válido");
    }

    const usuario = await buscarPorEmail(email);

    if (!usuario || usuario.emailConfirmado !== false) {
        return { enviado: true };
    }

    return await enviarConfirmacaoEmail(usuario);
}

/* ---------- Inativação e exclusão pelo próprio usuário ---------- */

async function conferirSenha(id, senha) {
    if (typeof senha !== "string" || !senha) {
        throw new Error("Informe a sua senha para confirmar");
    }

    const usuario = await buscarUsuarioComSenhaPorId(id);

    if (!usuario) {
        return null;
    }

    if (!await bcrypt.compare(senha, usuario.senhaHash)) {
        throw new Error("Senha incorreta");
    }

    return usuario;
}

// Inativação: o perfil some da plataforma e a sessão é encerrada; fazer login reativa a conta
export async function inativarPropriaConta(id, senha) {
    const usuario = await conferirSenha(id, senha);

    if (!usuario) {
        return null;
    }

    const atualizado = await atualizarPorId(id, { $set: { ativo: false, inativadoPor: "usuario", inativadoEm: new Date() } });
    const email = emailContaInativada(usuario.nome, `${enderecoDoSite()}/pages/publico/login.html`);

    await enviarEmail({ para: usuario.email, assunto: email.assunto, texto: email.texto, html: email.html });

    return atualizado;
}

// Exclusão definitiva: a conta fica inativa e é apagada depois de DIAS_PARA_EXCLUSAO dias.
// Fazer login antes desse prazo cancela a exclusão.
export async function solicitarExclusaoDaConta(id, senha) {
    const usuario = await conferirSenha(id, senha);

    if (!usuario) {
        return null;
    }

    const data = new Date(Date.now() + DIAS_PARA_EXCLUSAO * 24 * 60 * 60 * 1000);
    const atualizado = await atualizarPorId(id, {
        $set: { ativo: false, inativadoPor: "usuario", inativadoEm: new Date(), exclusaoAgendadaPara: data }
    });

    const email = emailExclusaoAgendada(usuario.nome, data.toLocaleDateString("pt-BR"), `${enderecoDoSite()}/pages/publico/login.html`);
    await enviarEmail({ para: usuario.email, assunto: email.assunto, texto: email.texto, html: email.html });

    return atualizado;
}

// Executada periodicamente pelo servidor (src/server.js)
export async function excluirContasVencidas() {
    const contas = await buscarContasComExclusaoVencida();

    for (const usuario of contas) {
        try {
            await excluirContaDefinitivamente(usuario);
            const email = emailContaExcluida(usuario.nome);
            await enviarEmail({ para: usuario.email, assunto: email.assunto, texto: email.texto, html: email.html });
        } catch (erro) {
            console.error(`[Exclusão] Falha ao excluir a conta ${usuario._id}: ${erro.message}`);
        }
    }

    return contas.length;
}
