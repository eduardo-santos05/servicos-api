// Comprovantes de certificação: preparação do arquivo para envio e visualização
import { abrirModal } from "./modal.js";
import { esc } from "../utils/formatar.js";

const LIMITE = 690_000; // caracteres da data URL (o servidor aceita até ~716 mil)

const lerComoDataUrl = (arquivo) => new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(leitor.result);
    leitor.onerror = () => rejeitar(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
});

// PDF é enviado como está; fotos grandes são reduzidas para caber no limite
export async function prepararDocumento(arquivo) {
    if (arquivo.type === "application/pdf") {
        const dados = await lerComoDataUrl(arquivo);
        if (dados.length > LIMITE) throw new Error("O PDF deve ter no máximo 500 KB.");
        return dados;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
        throw new Error("Escolha um arquivo PDF, JPG, PNG ou WebP.");
    }

    const imagem = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1600 / Math.max(imagem.width, imagem.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const ctx = tela.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.drawImage(imagem, 0, 0, tela.width, tela.height);

    for (const qualidade of [0.85, 0.7, 0.55, 0.4]) {
        const dados = tela.toDataURL("image/jpeg", qualidade);
        if (dados.length <= LIMITE) return dados;
    }

    throw new Error("A imagem é grande demais. Envie uma versão menor.");
}

// O navegador não abre data URL em nova aba: converte para blob
export async function mostrarDocumento(dados, titulo) {
    if (!dados.startsWith("data:")) throw new Error("Comprovante em formato não suportado.");

    const blob = await (await fetch(dados)).blob();
    const url = URL.createObjectURL(blob);
    const pdf = blob.type === "application/pdf";

    abrirModal({
        titulo: "Comprovante",
        conteudo: `
            <p class="texto-suave">${esc(titulo)}</p>
            ${pdf ? "" : `<img src="${url}" alt="Comprovante" style="max-width:100%">`}
            <p class="mt"><a class="btn btn-p btn-contorno" href="${url}" target="_blank" rel="noopener"${pdf ? "" : ' download="comprovante.jpg"'}>${pdf ? "Abrir PDF" : "Baixar imagem"}</a></p>`
    });
}
