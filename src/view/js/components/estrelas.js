import { icone } from "../utils/icones.js";

const ESTRELA = icone("estrela", 16).replace('fill="none"', 'fill="currentColor"');

// Estrelas de leitura: estrelas(4.6, 12) -> ★★★★★ 4,6 (12)
export function estrelas(nota = 0, total) {
    const arredondada = Math.round(nota);
    let saida = '<span class="estrelas">';

    for (let i = 1; i <= 5; i++) {
        saida += `<span class="estrela${i <= arredondada ? " cheia" : ""}">${ESTRELA}</span>`;
    }

    saida += `<span class="nota">${Number(nota).toFixed(1).replace(".", ",")}</span>`;

    if (total !== undefined) {
        saida += `<span class="total">(${total})</span>`;
    }

    return saida + "</span>";
}

// Seletor de nota (1 a 5) com animação curta ao preencher
export function seletorEstrelas(container, aoMudar) {
    const grande = ESTRELA.replace(/width="16" height="16"/, 'width="30" height="30"');

    container.className = "seletor-estrelas";
    container.innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" class="estrela" data-nota="${n}" aria-label="${n} estrela${n > 1 ? "s" : ""}">${grande}</button>`).join("");

    container.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-nota]");

        if (!botao) {
            return;
        }

        const nota = Number(botao.dataset.nota);

        container.querySelectorAll("button").forEach((b, indice) => {
            const cheia = indice < nota;
            b.classList.toggle("cheia", cheia);
            b.classList.remove("pop");

            if (cheia) {
                setTimeout(() => b.classList.add("pop"), indice * 60);
            }
        });

        aoMudar(nota);
    });
}
