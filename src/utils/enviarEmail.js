// Envio de e-mails da plataforma.
// A API ainda não tem um serviço de e-mail configurado: por enquanto a mensagem
// é escrita no console do servidor.
export async function enviarEmail({ para, assunto, texto }) {
    console.log(`\n[E-mail] Para: ${para}\n[E-mail] Assunto: ${assunto}\n${texto}\n`);
}
