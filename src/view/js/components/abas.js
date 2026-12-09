// Abas com transição suave entre seções.
// HTML: <button class="aba" data-aba="sobre"> ... <section class="aba-painel" data-painel="sobre">
export function iniciarAbas(raiz = document, aoTrocar) {
    const botoes = [...raiz.querySelectorAll("[data-aba]")];
    const paineis = [...raiz.querySelectorAll("[data-painel]")];

    function ativar(nome) {
        botoes.forEach(b => {
            const ativa = b.dataset.aba === nome;
            b.classList.toggle("ativa", ativa);
            b.setAttribute("aria-selected", ativa);
        });

        paineis.forEach(p => {
            p.classList.toggle("oculto", p.dataset.painel !== nome);
        });

        aoTrocar?.(nome);
    }

    botoes.forEach(b => b.addEventListener("click", () => ativar(b.dataset.aba)));
    ativar(botoes.find(b => b.classList.contains("ativa"))?.dataset.aba ?? botoes[0]?.dataset.aba);

    return ativar;
}
