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

        const secureDefinido = String(process.env.SMTP_SECURE ?? "").trim().toLowerCase();

        transportador = nodemailer.createTransport({
            host: process.env.SMTP_HOST.trim(),
            port: porta,
            // SMTP_SECURE=true para a porta 465 (TLS direto); nas demais usa STARTTLS
            secure: secureDefinido ? secureDefinido === "true" : porta === 465,
            auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
            // Sem estes limites, um SMTP fora do ar deixava o cadastro "pendurado" por mais de 2 minutos
            connectionTimeout: 10 * 1000,
            greetingTimeout: 10 * 1000,
            socketTimeout: 20 * 1000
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

    const remetente = process.env.EMAIL_REMETENTE || `"Encontre Serviços" <${process.env.SMTP_USER || "nao-responda@localhost"}>`;

    try {
        await obterTransportador().sendMail({ from: remetente, to: para, subject: assunto, text: texto, html });
        console.log(`[E-mail] "${assunto}" enviado para ${para}`);
        return { enviado: true };
    } catch (erro) {
        // O erro é registrado, mas não interrompe o fluxo de quem chamou (cadastro, recuperação etc.)
        console.error(`[E-mail] Falha ao enviar para ${para}: ${erro.message}`);
        return { enviado: false, motivo: "falha_envio" };
    }
}

// Confere a configuração SMTP ao iniciar o servidor, para o problema aparecer no console logo de início
export async function verificarSmtp() {
    if (!smtpConfigurado()) {
        console.warn("[E-mail] SMTP_HOST não configurado: os e-mails (inclusive o de confirmação de cadastro) serão apenas exibidos no console.");
        return false;
    }

    try {
        await obterTransportador().verify();
        console.log("[E-mail] Servidor SMTP pronto para enviar.");
        return true;
    } catch (erro) {
        console.error(`[E-mail] Não foi possível conectar ao SMTP: ${erro.message}. Confira SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER e SMTP_PASS.`);
        return false;
    }
}
