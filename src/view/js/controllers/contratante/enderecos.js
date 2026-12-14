// Endereços do contratante (tela de perfil)  ->  PUT /contratantes/:id com a lista "enderecos"
import { $, html } from "../../utils/dom.js";
import { esc, enderecoEmLinha, somenteDigitos } from "../../utils/formatar.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { toast } from "../../components/toast.js";
import { ligarBuscaDeCep } from "../../components/buscaCep.js";
import * as contratanteService from "../../services/contratanteService.js";

const campo = (id, rotulo, extra = "", dica = "") => `<div class="campo"><label for="${id}">${rotulo}</label><input type="text" id="${id}" name="${id}" ${extra}>${dica}</div>`;

function formularioEndereco(e = {}) {
    return `
        <form id="form-endereco" novalidate>
            <div class="form-grade">
                ${campo("apelido", "Apelido", 'maxlength="40" placeholder="Ex.: Residência, Escritório"')}
                ${campo("cep", "CEP", 'inputmode="numeric" maxlength="9" placeholder="00000-000" required aria-describedby="cep-aviso"', '<small id="cep-aviso" role="status">Digite o CEP para preencher o endereço.</small>')}
                ${campo("logradouro", "Logradouro", "required")}
                ${campo("numero", "Número", "required")}
                ${campo("complemento", "Complemento")}
                ${campo("bairro", "Bairro", "required")}
                ${campo("cidade", "Cidade", "required")}
                ${campo("estado", "Estado (UF)", 'maxlength="2" required')}
                <div class="campo total"><label for="pontoReferencia">Ponto de referência</label><input type="text" id="pontoReferencia" name="pontoReferencia" placeholder="Ex.: Próximo à praça central"></div>
                <label class="texto-pequeno total"><input type="checkbox" name="principal"> Usar como endereço principal</label>
            </div>
            <p class="form-erro mt" id="erro-endereco" role="alert"></p>
        </form>`;
}

function preencher(form, e) {
    ["apelido", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "estado", "pontoReferencia"].forEach(nome => {
        form.elements[nome].value = e?.[nome] ?? "";
    });
    form.elements.principal.checked = !!e?.principal;
}

function lerEndereco(form) {
    const v = nome => form.elements[nome].value.trim();
    const e = {
        apelido: v("apelido") || "Principal",
        cep: v("cep"),
        logradouro: v("logradouro"),
        numero: v("numero"),
        complemento: v("complemento"),
        bairro: v("bairro"),
        cidade: v("cidade"),
        estado: v("estado").toUpperCase(),
        pontoReferencia: v("pontoReferencia"),
        principal: form.elements.principal.checked
    };

    if (somenteDigitos(e.cep).length !== 8) {
        return { erro: "Informe um CEP com 8 dígitos." };
    }

    if (!e.logradouro || !e.numero || !e.bairro || !e.cidade) {
        return { erro: "Informe logradouro, número, bairro e cidade." };
    }

    if (!/^[A-Z]{2}$/.test(e.estado)) {
        return { erro: "Informe a UF com duas letras." };
    }

    return { e };
}

// Liga a seção ao perfil. "obterPerfil" devolve o perfil atual; "aoMudar" recebe o perfil recarregado.
export function ligarEnderecos({ obterPerfil, aoMudar }) {
    const secao = $("#secao-enderecos");
    const lista = $("#lista-enderecos");

    function desenhar() {
        const perfil = obterPerfil();
        secao.classList.toggle("oculto", !perfil);

        if (!perfil) {
            return;
        }

        const enderecos = perfil.enderecos ?? [];

        html(lista, enderecos.map((e, i) => `
            <div class="linha entre" data-indice="${i}" style="padding:10px 0;border-top:1px solid var(--cinza-200)">
                <div>
                    <strong>${esc(e.apelido || "Endereço")}</strong>
                    ${e.principal ? '<span class="etiqueta verde">Principal</span>' : ""}
                    <div class="texto-pequeno">${esc(enderecoEmLinha(e))}</div>
                    ${e.pontoReferencia ? `<div class="texto-pequeno">Referência: ${esc(e.pontoReferencia)}</div>` : ""}
                </div>
                <div class="linha">
                    ${e.principal ? "" : '<button type="button" class="btn btn-p btn-contorno" data-principal>Tornar principal</button>'}
                    <button type="button" class="btn btn-p btn-contorno" data-editar aria-label="Editar endereço"><i data-icone="editar" data-tamanho="14"></i> Editar</button>
                    <button type="button" class="btn btn-lixeira" data-remover aria-label="Remover endereço" title="Remover endereço"><i data-icone="lixeira" data-tamanho="22"></i></button>
                </div>
            </div>`).join("") || '<p class="texto-pequeno">Nenhum endereço cadastrado. Para serviços presenciais, você ainda pode informar o local direto na solicitação.</p>');
    }

    // Envia a lista inteira (a API valida que exista exatamente um principal)
    async function salvar(enderecos) {
        const perfil = obterPerfil();

        await contratanteService.salvarMeuPerfil(perfil, { enderecos });
        await aoMudar();
        desenhar();
    }

    function editor(indice) {
        const perfil = obterPerfil();
        const enderecos = (perfil.enderecos ?? []).map(e => ({ ...e }));
        const atual = indice === null ? null : enderecos[indice];

        abrirModal({
            titulo: atual ? "Editar endereço" : "Novo endereço",
            conteudo: formularioEndereco(),
            acoes: [
                { texto: "Cancelar" },
                {
                    texto: "Salvar endereço",
                    classe: "btn-primario",
                    aoClicar: async (fundo, botao) => {
                        const form = $("#form-endereco", fundo);
                        const erro = $("#erro-endereco", fundo);
                        const { e, erro: mensagem } = lerEndereco(form);

                        erro.textContent = mensagem ?? "";

                        if (mensagem) {
                            return false;
                        }

                        const resultado = atual ? enderecos.map((x, i) => i === indice ? { ...x, ...e } : x) : [...enderecos, e];

                        // Marcar um como principal desmarca os demais; o primeiro cadastrado vira principal
                        const principal = e.principal || !enderecos.length ? (atual ? indice : resultado.length - 1) : resultado.findIndex(x => x.principal);
                        resultado.forEach((x, i) => { x.principal = i === (principal >= 0 ? principal : 0); });

                        botao.disabled = true;

                        try {
                            await salvar(resultado);
                            toast("Endereço salvo.", "sucesso");
                        } catch (falha) {
                            botao.disabled = false;
                            erro.textContent = falha.message;
                            return false;
                        }
                    }
                }
            ]
        });

        const form = $("#form-endereco");
        preencher(form, atual);
        ligarBuscaDeCep({ form, aviso: $("#cep-aviso") });
    }

    $("#novo-endereco").addEventListener("click", () => editor(null));

    lista.addEventListener("click", async evento => {
        const linha = evento.target.closest("[data-indice]");

        if (!linha) {
            return;
        }

        const indice = Number(linha.dataset.indice);
        const enderecos = (obterPerfil().enderecos ?? []).map(e => ({ ...e }));

        try {
            if (evento.target.closest("[data-editar]")) {
                editor(indice);
            } else if (evento.target.closest("[data-principal]")) {
                enderecos.forEach((e, i) => { e.principal = i === indice; });
                await salvar(enderecos);
                toast("Endereço principal atualizado.", "sucesso");
            } else if (evento.target.closest("[data-remover]")) {
                if (!await confirmar("Remover endereço", "Este endereço será removido do seu perfil. As solicitações já enviadas não são alteradas.", { textoConfirmar: "Remover", perigo: true })) {
                    return;
                }

                const removido = enderecos.splice(indice, 1)[0];

                // Se removeu o principal, o primeiro que sobrou assume
                if (removido.principal && enderecos.length) {
                    enderecos[0].principal = true;
                }

                await salvar(enderecos);
                toast("Endereço removido.", "sucesso");
            }
        } catch (falha) {
            toast(falha.message, "erro");
        }
    });

    desenhar();

    return { desenhar };
}
