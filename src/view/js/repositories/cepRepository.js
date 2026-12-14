// Consulta de CEP no ViaCEP (serviço externo, por isso não passa pelo httpClient da nossa API)
export async function buscarPorCep(cep) {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8000) });

    if (!resposta.ok) {
        throw new Error("Falha ao consultar o CEP");
    }

    return await resposta.json();
}
