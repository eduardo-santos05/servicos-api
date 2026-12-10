// Envio de e-mails da plataforma por SMTP (nodemailer).
// Sem SMTP configurado no .env, a mensagem é escrita no console do servidor,
// o que permite desenvolver sem um provedor de e-mail.
import nodemailer from "nodemailer";

let transportador = null;

function smtpConfigurado() {
    return Boolean(process.env.SMTP_HOST);
}

function obterTransportador() {
    if (!transportador) {
        const porta = Number(process.env.SMTP_PORT || 587);

        transportador = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: porta,
            // SMTP_SECURE=true para a porta 465 (TLS direto); nas demais usa STARTTLS
            secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : porta === 465,
            auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
        });
    }

    return transportador;
}

export function enderecoDoSite() {
    return (process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, "");
}

// Envia um e-mail. "html" é opcional; "texto" é sempre enviado como alternativa.
export async function enviarEmail({ para, assunto, texto, html }) {
    if (!smtpConfigurado()) {
        console.log(`\n[E-mail] (SMTP não configurado, exibindo no console)\n[E-mail] Para: ${para}\n[E-mail] Assunto: ${assunto}\n${texto}\n`);
        return { enviado: false, motivo: "smtp_nao_configurado" };
    }

    const remetente = process.env.EMAIL_REMETENTE || `"Encontre Serviços" <${process.env.SMTP_USER}>`;

    try {
        await obterTransportador().sendMail({ from: remetente, to: para, subject: assunto, text: texto, html });
        return { enviado: true };
    } catch (erro) {
        // O erro é registrado, mas não interrompe o fluxo de quem chamou (cadastro, recuperação etc.)
        console.error(`[E-mail] Falha ao enviar para ${para}: ${erro.message}`);
        return { enviado: false, motivo: "falha_envio" };
    }
}
