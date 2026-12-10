// Regras do sistema de acessibilidade: preferências de leitura e navegação guardadas neste navegador
const CHAVE = "acessibilidade";

// Cada opção vira uma classe no <html> (ex.: a11y-contraste). "tamanhoTexto" é um nível de 0 a 3.
export const OPCOES = [
    { chave: "contraste", titulo: "Alto contraste", descricao: "Cores mais fortes e bordas evidentes." },
    { chave: "sublinharLinks", titulo: "Destacar links", descricao: "Sublinha todos os links e botões de texto." },
    { chave: "espacamento", titulo: "Espaçamento de texto", descricao: "Mais espaço entre linhas, letras e palavras." },
    { chave: "fonteLegivel", titulo: "Fonte para leitura", descricao: "Fonte mais aberta, que facilita a leitura (dislexia)." },
    { chave: "reduzirMovimento", titulo: "Reduzir animações", descricao: "Desliga transições e animações da interface." },
    { chave: "focoReforcado", titulo: "Foco reforçado", descricao: "Contorno grosso no elemento selecionado pelo teclado." },
    { chave: "escalaCinza", titulo: "Escala de cinza", descricao: "Remove as cores da tela." }
];

export const NIVEIS_TEXTO = ["Normal", "Grande", "Maior", "Máximo"];
const ESCALAS_TEXTO = [1, 1.125, 1.25, 1.4];

const PADRAO = { tamanhoTexto: 0, ...Object.fromEntries(OPCOES.map(o => [o.chave, false])) };

export function obterPreferencias() {
    try {
        return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
    } catch {
        return { ...PADRAO };
    }
}

export function salvarPreferencias(preferencias) {
    const valores = { ...obterPreferencias(), ...preferencias };
    valores.tamanhoTexto = Math.min(Math.max(Number(valores.tamanhoTexto) || 0, 0), NIVEIS_TEXTO.length - 1);
    localStorage.setItem(CHAVE, JSON.stringify(valores));
    aplicarPreferencias(valores);
    return valores;
}

export function restaurarPadrao() {
    localStorage.removeItem(CHAVE);
    aplicarPreferencias(PADRAO);
    return { ...PADRAO };
}

export function alterarTamanhoTexto(passo) {
    return salvarPreferencias({ tamanhoTexto: obterPreferencias().tamanhoTexto + passo });
}

export function aplicarPreferencias(preferencias = obterPreferencias()) {
    const raiz = document.documentElement;

    OPCOES.forEach(({ chave }) => raiz.classList.toggle(`a11y-${chave}`, Boolean(preferencias[chave])));
    raiz.style.setProperty("--escala-texto", ESCALAS_TEXTO[preferencias.tamanhoTexto] ?? 1);
    raiz.classList.toggle("a11y-texto-ampliado", preferencias.tamanhoTexto > 0);
}

export function quantidadeAtivas(preferencias = obterPreferencias()) {
    return OPCOES.filter(o => preferencias[o.chave]).length + (preferencias.tamanhoTexto > 0 ? 1 : 0);
}
