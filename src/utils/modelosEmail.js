// Modelos dos e-mails enviados pela plataforma. Cada função devolve { assunto, texto, html }.
import { esc } from "./textoSeguro.js";

const COR = "#16794c";

function layout(titulo, paragrafos, botao) {
    const corpo = paragrafos.map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#33404d">${p}</p>`).join("");
    const acao = botao
        ? `<p style="margin:22px 0"><a href="${esc(botao.link)}" style="background:${COR};color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">${esc(botao.texto)}</a></p>
           <p style="margin:0 0 14px;font-size:12px;color:#6b7785">Se o botão não funcionar, copie e cole este endereço no navegador:<br>${esc(botao.link)}</p>`
        : "";

    return `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 24px">
<p style="margin:0 0 20px;font-weight:bold;font-size:18px;color:#0a1f3c">Encontre Serviços</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#0a1f3c">${esc(titulo)}</h1>
${corpo}${acao}
<hr style="border:none;border-top:1px solid #e3e8ee;margin:24px 0">
<p style="margin:0;font-size:12px;color:#8a95a1">Mensagem automática, não responda este e-mail.</p>
</div></body></html>`;
}

export function emailConfirmacaoCadastro(nome, link, horas) {
    return {
        assunto: "Confirme o seu e-mail",
        texto: `Olá, ${nome}. Para ativar a sua conta, confirme o seu e-mail abrindo o link abaixo em até ${horas} horas:\n${link}\nSe você não criou esta conta, ignore esta mensagem.`,
        html: layout("Confirme o seu e-mail", [
            `Olá, ${esc(nome)}.`,
            `Para ativar a sua conta, confirme o seu e-mail em até ${horas} horas.`,
            "Se você não criou esta conta, ignore esta mensagem."
        ], { texto: "Confirmar e-mail", link })
    };
}

export function emailTrocaDeEmail(nome, link, horas) {
    return {
        assunto: "Confirme o seu novo e-mail",
        texto: `Olá, ${nome}. Recebemos um pedido para usar este endereço como e-mail da sua conta. Para confirmar, abra o link abaixo em até ${horas} horas:\n${link}\nSe você não fez este pedido, ignore esta mensagem: nada será alterado.`,
        html: layout("Confirme o seu novo e-mail", [
            `Olá, ${esc(nome)}.`,
            `Recebemos um pedido para usar este endereço como e-mail da sua conta. Para confirmar, use o botão abaixo em até ${horas} horas.`,
            "Se você não fez este pedido, ignore esta mensagem: nada será alterado."
        ], { texto: "Confirmar novo e-mail", link })
    };
}

export function emailAvisoTrocaDeEmail(nome, novoEmail) {
    return {
        assunto: "Pedido de troca do e-mail da sua conta",
        texto: `Olá, ${nome}. Foi pedido que o e-mail da sua conta passe a ser ${novoEmail}. A troca só acontece se o link enviado a esse endereço for confirmado. Se não foi você, altere a sua senha agora.`,
        html: layout("Pedido de troca de e-mail", [
            `Olá, ${esc(nome)}.`,
            `Foi pedido que o e-mail da sua conta passe a ser <strong>${esc(novoEmail)}</strong>. A troca só acontece se o link enviado a esse endereço for confirmado.`,
            "Se não foi você, altere a sua senha agora."
        ])
    };
}

export function emailRecuperacaoSenha(nome, link, minutos) {
    return {
        assunto: "Redefinição de senha",
        texto: `Olá, ${nome}. Para criar uma nova senha, abra o link abaixo em até ${minutos} minutos:\n${link}\nSe você não pediu a redefinição, ignore esta mensagem.`,
        html: layout("Redefinição de senha", [
            `Olá, ${esc(nome)}.`,
            `Para criar uma nova senha, use o botão abaixo em até ${minutos} minutos.`,
            "Se você não pediu a redefinição, ignore esta mensagem."
        ], { texto: "Criar nova senha", link })
    };
}

export function emailContaInativada(nome, link) {
    return {
        assunto: "Sua conta foi inativada",
        texto: `Olá, ${nome}. A sua conta foi inativada a seu pedido. Para reativá-la, basta fazer login novamente: ${link}`,
        html: layout("Sua conta foi inativada", [
            `Olá, ${esc(nome)}.`,
            "A sua conta foi inativada a seu pedido. O seu perfil deixa de aparecer na plataforma.",
            "Para reativá-la, basta fazer login novamente."
        ], { texto: "Entrar", link })
    };
}

export function emailExclusaoAgendada(nome, data, link) {
    return {
        assunto: "Exclusão da conta agendada",
        texto: `Olá, ${nome}. A exclusão definitiva da sua conta foi agendada para ${data}. Até lá, você pode cancelar fazendo login: ${link}`,
        html: layout("Exclusão da conta agendada", [
            `Olá, ${esc(nome)}.`,
            `A exclusão definitiva da sua conta foi agendada para <strong>${esc(data)}</strong>. Depois dessa data, os seus dados serão apagados e não poderão ser recuperados.`,
            "Mudou de ideia? Basta fazer login antes dessa data para cancelar a exclusão."
        ], { texto: "Cancelar exclusão (entrar)", link })
    };
}

export function emailContaExcluida(nome) {
    return {
        assunto: "Sua conta foi excluída",
        texto: `Olá, ${nome}. Conforme solicitado, a sua conta e os seus dados foram excluídos definitivamente.`,
        html: layout("Sua conta foi excluída", [
            `Olá, ${esc(nome)}.`,
            "Conforme solicitado, a sua conta e os seus dados foram excluídos definitivamente da plataforma."
        ])
    };
}

export function emailNotificacao(titulo, texto, link) {
    const url = link;
    return {
        assunto: `Encontre Serviços: ${titulo}`,
        texto: `${texto}\n\nAcesse a plataforma para mais detalhes: ${url}\n\nPara deixar de receber avisos por e-mail, altere suas preferências nas configurações da conta.`,
        html: layout(titulo, [
            esc(texto),
            "Acesse a plataforma para consultar os detalhes desta atualização.",
            "Para deixar de receber avisos por e-mail, altere suas preferências nas configurações da conta."
        ], { texto: "Ver notificação", link: url })
    };
}
