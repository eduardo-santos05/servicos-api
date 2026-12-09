// Anima os números dos indicadores: <strong data-contador="42">0</strong>
export function animarContadores(raiz = document) {
    raiz.querySelectorAll("[data-contador]").forEach(el => {
        const alvo = Number(el.dataset.contador) || 0;
        const casas = Number(el.dataset.casas) || 0;
        const duracao = 900;
        const inicio = performance.now();

        function quadro(agora) {
            const progresso = Math.min((agora - inicio) / duracao, 1);
            const suave = 1 - Math.pow(1 - progresso, 3);

            el.textContent = (alvo * suave).toFixed(casas).replace(".", ",");

            if (progresso < 1) {
                requestAnimationFrame(quadro);
            }
        }

        requestAnimationFrame(quadro);
    });

    // Barras de distribuição crescem junto
    requestAnimationFrame(() => {
        raiz.querySelectorAll("[data-largura]").forEach(el => { el.style.width = el.dataset.largura + "%"; });
        raiz.querySelectorAll("[data-altura]").forEach(el => { el.style.height = el.dataset.altura + "%"; });
    });
}

export function indicador(nomeIcone, valor, rotulo, cor = "", casas = 0) {
    return `
        <div class="cartao indicador entrar">
            <span class="indicador-icone ${cor}"><i data-icone="${nomeIcone}" data-tamanho="22"></i></span>
            <div>
                <div class="indicador-valor" data-contador="${valor}" data-casas="${casas}">0</div>
                <div class="indicador-rotulo">${rotulo}</div>
            </div>
        </div>`;
}
