// Reduz uma imagem do computador, mantendo a proporção, e devolve uma data URL JPEG
const LADO_MAXIMO = 1280;
const TAMANHO_MAXIMO = 280_000; // caracteres (o servidor aceita até 300 mil por imagem)

export async function reduzirImagem(arquivo) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
        throw new Error("Escolha uma imagem JPG, PNG ou WebP.");
    }

    if (arquivo.size > 15 * 1024 * 1024) {
        throw new Error("A imagem é grande demais (máximo de 15 MB).");
    }

    const url = URL.createObjectURL(arquivo);

    try {
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => { throw new Error("Não foi possível abrir esta imagem."); });

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        let lado = LADO_MAXIMO;

        // Diminui qualidade e, se preciso, dimensões até caber no limite
        while (true) {
            const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
            canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
            ctx.fillStyle = "#ffffff"; // fundo para PNG/WebP transparentes
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            for (const qualidade of [0.85, 0.75, 0.65, 0.55]) {
                const dados = canvas.toDataURL("image/jpeg", qualidade);
                if (dados.length <= TAMANHO_MAXIMO) return dados;
            }

            lado = Math.round(lado * 0.8);
        }
    } finally {
        URL.revokeObjectURL(url);
    }
}
