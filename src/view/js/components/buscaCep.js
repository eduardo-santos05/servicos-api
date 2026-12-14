// Ao digitar o CEP completo, preenche o endereço. Os campos continuam editáveis.
import { somenteDigitos } from "../utils/formatar.js";
import { consultarCep } from "../services/cepService.js";

// form precisa ter os campos cep, logradouro, numero, bairro, cidade e estado
export function ligarBuscaDeCep({ form, aviso }) {
    const campos = form.elements;
    const preenchidos = {}; // o que a última consulta escreveu em cada campo
    let consultado = somenteDigitos(campos.cep.value);

    // Outro CEP: apaga o que a consulta anterior escreveu e a pessoa não alterou
    function limparPreenchidos() {
        for (const [nome, valor] of Object.entries(preenchidos)) {
            if (campos[nome].value === valor) {
                campos[nome].value = "";
            }

            delete preenchidos[nome];
        }
    }

    campos.cep.addEventListener("input", async () => {
        const cep = somenteDigitos(campos.cep.value).slice(0, 8);
        campos.cep.value = cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;

        if (cep === consultado) {
            return;
        }

        consultado = cep;
        aviso.textContent = "";

        if (cep.length !== 8) {
            return;
        }

        aviso.textContent = "Buscando endereço...";

        try {
            const endereco = await consultarCep(cep);

            // O CEP mudou enquanto a resposta não chegava
            if (cep !== consultado) {
                return;
            }

            if (!endereco) {
                limparPreenchidos();
                aviso.textContent = "CEP não encontrado. Confira ou preencha o endereço manualmente.";
                return;
            }

            for (const [nome, valor] of Object.entries(endereco)) {
                // Valor vazio (CEP único da cidade) só apaga o que veio de uma consulta anterior
                if (valor || campos[nome].value === preenchidos[nome]) {
                    campos[nome].value = valor;
                    preenchidos[nome] = valor;
                }
            }

            aviso.textContent = "Endereço preenchido. Confira os dados e informe o número.";

            if (document.activeElement === campos.cep) {
                (campos.logradouro.value ? campos.numero : campos.logradouro).focus();
            }
        } catch {
            if (cep === consultado) {
                consultado = ""; // permite tentar de novo
                aviso.textContent = "Não foi possível consultar o CEP. Preencha o endereço manualmente.";
            }
        }
    });
}
