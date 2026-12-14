// Normalização dos textos de categorias e especialidades antes de gravar no banco

// Tira espaços das pontas e repetidos e padroniza a codificação dos acentos
export function limparTexto(valor) {
    return String(valor ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
}

// Chave de comparação: ignora maiúsculas, acentos e espaços ("  ELÉTRICA " = "eletrica")
export function chaveDeTexto(valor) {
    return limparTexto(valor).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

// Primeira letra maiúscula. O restante é mantido para preservar siglas e nomes ("Redes Wi-Fi", "CFTV");
// só um texto longo todo em maiúsculas é convertido ("ILUMINAÇÃO" -> "Iluminação")
export function formatarTermo(valor) {
    let texto = limparTexto(valor);

    if (texto.length > 5 && texto === texto.toLocaleUpperCase("pt-BR")) {
        texto = texto.toLocaleLowerCase("pt-BR");
    }

    return texto.charAt(0).toLocaleUpperCase("pt-BR") + texto.slice(1);
}

// Lista de termos (especialidades, tags): formata, descarta vazios e remove repetidos
export function normalizarTermos(lista, rotulo = "As especialidades") {
    if (!Array.isArray(lista) || !lista.every(item => typeof item === "string")) {
        throw new Error(`${rotulo} devem ser uma lista de textos`);
    }

    const unicos = new Map();

    for (const item of lista) {
        const chave = chaveDeTexto(item);

        if (chave && !unicos.has(chave)) {
            unicos.set(chave, formatarTermo(item));
        }
    }

    return [...unicos.values()];
}

const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e"]);
const capitalizar = (t) => t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);

// Cidade, bairro e logradouro: "PONTA GROSSA" e "ponta grossa" viram "Ponta Grossa".
// Siglas e palavras com maiúsculas no meio são preservadas; algarismos romanos ficam em maiúsculas.
export function formatarLocal(valor) {
    const texto = limparTexto(valor);
    const tudoMaiusculo = texto === texto.toLocaleUpperCase("pt-BR");

    return texto.split(" ").map((palavra, i) => {
        const minuscula = palavra.toLocaleLowerCase("pt-BR");

        if (/\d/.test(palavra)) return palavra;
        if (i > 0 && PARTICULAS.has(minuscula)) return minuscula;
        if (/^[ivx]{2,}$/.test(minuscula)) return palavra.toLocaleUpperCase("pt-BR");
        if (!tudoMaiusculo && palavra !== minuscula) return palavra;

        return minuscula.split("-").map(parte => /^d['’]/.test(parte) ? parte.slice(0, 2) + capitalizar(parte.slice(2)) : capitalizar(parte)).join("-");
    }).join(" ");
}

// Nome de pessoa: só corrige quando veio todo em maiúsculas ou todo em minúsculas
export function formatarNome(valor) {
    const texto = limparTexto(valor);
    const uniforme = texto === texto.toLocaleUpperCase("pt-BR") || texto === texto.toLocaleLowerCase("pt-BR");
    return uniforme ? formatarLocal(texto) : texto;
}

export const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

// Para os "set" dos modelos: aplica a função apenas a textos (undefined e null passam direto)
const seTexto = (funcao) => (valor) => typeof valor === "string" ? funcao(valor) : valor;

export const linha = seTexto(limparTexto);                       // textos de uma linha
export const paragrafo = seTexto(v => v.normalize("NFC").trim()); // textos longos: mantém as quebras de linha
export const local = seTexto(formatarLocal);
export const nomePessoa = seTexto(formatarNome);
export const uf = seTexto(v => v.trim().toUpperCase());
export const cep = seTexto(v => v.replace(/[\s.-]/g, ""));

export const REGRA_CEP = [/^\d{8}$/, "O CEP deve ter 8 números"];
export const REGRA_UF = { values: UFS, message: "Estado (UF) inválido" };
