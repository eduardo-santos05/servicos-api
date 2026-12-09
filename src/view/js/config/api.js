// Configuração central do front end (equivalente a src/config no back end)
export const CONFIG = {
    API_BASE_URL: "", // Endereço da API. Vazio = mesma origem (o Express serve a pasta src/view).
    MODO_DEMO: false, // true: usa dados de exemplo guardados no navegador, sem chamar a API.
    NOME_PLATAFORMA: "Encontre Serviços",
    CHAVE_TOKEN: "token",
    CHAVE_USUARIO: "usuario"
};

// Raiz do site (pasta src/view), calculada a partir deste arquivo
export const RAIZ = new URL("../../", import.meta.url);

export function rota(caminho) {
    return new URL(caminho, RAIZ).href;
}
