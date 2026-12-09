import { rota } from "../config/api.js";
import { esc, cidadeEstado } from "../utils/formatar.js";
import { avatar } from "../utils/dom.js";
import { estrelas } from "./estrelas.js";

export function urlPerfilPrestador(id) {
    return rota(`pages/publico/prestador.html?id=${id}`);
}

// Card com foto, nome, descrição resumida, especialidades, localização e avaliação
export function cardPrestador(prestador, indice = 0) {
    const categorias = (prestador.categorias ?? []).map(c => `<span class="etiqueta verde">${esc(c.nome)}</span>`).join("");
    // A API lista todos os prestadores e indica quem já foi verificado
    const verificacao = prestador.statusVerificacao === "verificado"
        ? '<span class="status verificado"><i data-icone="escudo" data-tamanho="12"></i> Verificado</span>'
        : '<span class="status neutro">Não verificado</span>';
    const especialidades = (prestador.especialidades ?? []).slice(0, 3).map(e => `<span class="etiqueta neutra">${esc(e)}</span>`).join("");

    return `
        <a class="card-prestador entrar" style="animation-delay:${Math.min(indice, 8) * 50}ms" href="${urlPerfilPrestador(prestador._id)}">
            <div class="linha" style="flex-wrap:nowrap">
                ${avatar(prestador.nomeExibicao, prestador.fotoPerfilUrl)}
                <div>
                    <h3>${esc(prestador.nomeExibicao)}</h3>
                    <span class="local"><i data-icone="local" data-tamanho="14"></i>${esc(cidadeEstado(prestador.endereco))}</span>
                </div>
            </div>
            <div class="etiquetas">${verificacao}${categorias}${especialidades}</div>
            <p class="descricao">${esc(prestador.biografia ?? "Profissional cadastrado na plataforma.")}</p>
            <div class="rodape-card">
                ${estrelas(prestador.metricas?.mediaAvaliacoes ?? 0, prestador.metricas?.totalAvaliacoes ?? 0)}
                <span class="linha" style="gap:4px">Ver perfil <i data-icone="seta" data-tamanho="14"></i></span>
            </div>
        </a>`;
}
