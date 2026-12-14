import * as cepRepository from "../repositories/cepRepository.js";

// Recebe os 8 dígitos e devolve o endereço com os nomes usados no sistema, ou null se o CEP não existe
export async function consultarCep(cep) {
    const dados = await cepRepository.buscarPorCep(cep);

    if (dados.erro) {
        return null;
    }

    return {
        logradouro: dados.logradouro ?? "",
        bairro: dados.bairro ?? "",
        cidade: dados.localidade ?? "",
        estado: dados.uf ?? ""
    };
}
