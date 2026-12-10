// Editor da foto de perfil: a pessoa escolhe uma imagem do dispositivo (galeria ou câmera),
// gira para a esquerda/direita, ajusta o zoom e arrasta para enquadrar.
// Resolve com a foto recortada (data URL JPEG quadrada) ou null se cancelar.
import { abrirModal, confirmar } from "./modal.js";
import { icone } from "../utils/icones.js";

const TAMANHO_SAIDA = 512;      // pixels da foto salva
const TAMANHO_MAXIMO = 650_000; // caracteres da data URL (o servidor aceita até ~700 mil)

function carregarImagem(arquivo) {
    return new Promise((resolver, rejeitar) => {
        const url = URL.createObjectURL(arquivo);
        const img = new Image();
        img.onload = () => resolver({ img, url });
        img.onerror = () => {
            URL.revokeObjectURL(url);
            rejeitar(new Error("Não foi possível abrir esta imagem. Escolha um arquivo JPG, PNG ou WebP."));
        };
        img.src = url;
    });
}

// Desenha a imagem no canvas com rotação, zoom e deslocamento (em pixels da área de recorte)
function desenhar(ctx, tamanho, estado) {
    const { img, rotacao, zoom, x, y } = estado;
    const girada = rotacao % 180 !== 0;
    const largura = girada ? img.naturalHeight : img.naturalWidth;
    const altura = girada ? img.naturalWidth : img.naturalHeight;
    const escala = Math.max(tamanho / largura, tamanho / altura) * zoom;

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tamanho, tamanho);
    ctx.translate(tamanho / 2 + x * tamanho, tamanho / 2 + y * tamanho);
    ctx.rotate((rotacao * Math.PI) / 180);
    ctx.scale(escala, escala);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
}

// Impede que sobre espaço vazio na área de recorte. x e y são frações do tamanho da área.
function limitar(estado) {
    const girada = estado.rotacao % 180 !== 0;
    const largura = girada ? estado.img.naturalHeight : estado.img.naturalWidth;
    const altura = girada ? estado.img.naturalWidth : estado.img.naturalHeight;
    const base = Math.max(1 / largura, 1 / altura) * estado.zoom;
    const folgaX = Math.max(0, (largura * base - 1) / 2);
    const folgaY = Math.max(0, (altura * base - 1) / 2);

    estado.x = Math.min(folgaX, Math.max(-folgaX, estado.x));
    estado.y = Math.min(folgaY, Math.max(-folgaY, estado.y));
}

function exportar(estado) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TAMANHO_SAIDA;
    desenhar(canvas.getContext("2d"), TAMANHO_SAIDA, estado);

    for (const qualidade of [0.88, 0.8, 0.7, 0.6, 0.5]) {
        const dados = canvas.toDataURL("image/jpeg", qualidade);
        if (dados.length <= TAMANHO_MAXIMO) return dados;
    }

    return canvas.toDataURL("image/jpeg", 0.4);
}

// Abre o seletor de arquivos do dispositivo e depois o editor
export function escolherFotoDoDispositivo() {
    return new Promise(resolver => {
        const entrada = document.createElement("input");
        entrada.type = "file";
        entrada.accept = "image/*";
        entrada.addEventListener("change", async () => {
            const arquivo = entrada.files?.[0];
            resolver(arquivo ? await editarFoto(arquivo) : null);
        });
        entrada.addEventListener("cancel", () => resolver(null));
        entrada.click();
    });
}

export async function editarFoto(arquivo) {
    if (arquivo.type && !arquivo.type.startsWith("image/")) {
        throw new Error("Escolha um arquivo de imagem.");
    }

    if (arquivo.size > 15 * 1024 * 1024) {
        throw new Error("A imagem é grande demais (máximo de 15 MB).");
    }

    const { img, url } = await carregarImagem(arquivo);
    const estado = { img, rotacao: 0, zoom: 1, x: 0, y: 0 };

    return await new Promise(resolver => {
        let resultado = null;

        abrirModal({
            titulo: "Ajustar foto de perfil",
            conteudo: `
                <div class="editor-foto">
                    <div class="editor-foto-area">
                        <canvas width="640" height="640" aria-label="Pré-visualização da foto. Arraste para enquadrar."></canvas>
                    </div>
                    <div class="editor-foto-controles">
                        <button type="button" class="btn btn-contorno btn-icone" data-acao="girar-esquerda" aria-label="Girar para a esquerda" title="Girar para a esquerda">${icone("girarEsquerda", 18)}</button>
                        <button type="button" class="btn btn-fantasma btn-icone" data-acao="zoom-menos" aria-label="Diminuir zoom" title="Diminuir zoom">${icone("zoomMenos", 18)}</button>
                        <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom" data-zoom>
                        <button type="button" class="btn btn-fantasma btn-icone" data-acao="zoom-mais" aria-label="Aumentar zoom" title="Aumentar zoom">${icone("zoomMais", 18)}</button>
                        <button type="button" class="btn btn-contorno btn-icone" data-acao="girar-direita" aria-label="Girar para a direita" title="Girar para a direita">${icone("girarDireita", 18)}</button>
                    </div>
                    <p class="texto-pequeno" style="text-align:center">Arraste a imagem para enquadrar. Use dois dedos ou a roda do mouse para o zoom.</p>
                </div>`,
            acoes: [
                { texto: "Cancelar" },
                { texto: "Usar esta foto", classe: "btn-primario", aoClicar: () => { resultado = exportar(estado); } }
            ]
        });

        const fundo = document.querySelector(".modal-fundo:last-of-type");
        const canvas = fundo.querySelector("canvas");
        const ctx = canvas.getContext("2d");
        const controleZoom = fundo.querySelector("[data-zoom]");

        function atualizar() {
            limitar(estado);
            controleZoom.value = estado.zoom;
            desenhar(ctx, canvas.width, estado);
        }

        function definirZoom(valor) {
            estado.zoom = Math.min(4, Math.max(1, valor));
            atualizar();
        }

        fundo.querySelector(".editor-foto-controles").addEventListener("click", evento => {
            const acao = evento.target.closest("[data-acao]")?.dataset.acao;
            if (acao === "girar-esquerda") estado.rotacao = (estado.rotacao + 270) % 360;
            if (acao === "girar-direita") estado.rotacao = (estado.rotacao + 90) % 360;
            if (acao === "zoom-menos") return definirZoom(estado.zoom - 0.25);
            if (acao === "zoom-mais") return definirZoom(estado.zoom + 0.25);
            if (acao) atualizar();
        });

        controleZoom.addEventListener("input", () => definirZoom(Number(controleZoom.value)));

        canvas.addEventListener("wheel", evento => {
            evento.preventDefault();
            definirZoom(estado.zoom * Math.exp(-evento.deltaY * 0.0015));
        }, { passive: false });

        // Arrastar com mouse ou um dedo; pinça com dois dedos
        const toques = new Map();
        let distanciaInicial = 0;
        let zoomInicial = 1;

        canvas.addEventListener("pointerdown", evento => {
            canvas.setPointerCapture(evento.pointerId);
            toques.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

            if (toques.size === 2) {
                const [a, b] = [...toques.values()];
                distanciaInicial = Math.hypot(a.x - b.x, a.y - b.y);
                zoomInicial = estado.zoom;
            }
        });

        canvas.addEventListener("pointermove", evento => {
            const anterior = toques.get(evento.pointerId);
            if (!anterior) return;

            const atual = { x: evento.clientX, y: evento.clientY };
            toques.set(evento.pointerId, atual);

            if (toques.size === 2) {
                const [a, b] = [...toques.values()];
                if (distanciaInicial) definirZoom(zoomInicial * Math.hypot(a.x - b.x, a.y - b.y) / distanciaInicial);
                return;
            }

            const lado = canvas.getBoundingClientRect().width;
            estado.x += (atual.x - anterior.x) / lado;
            estado.y += (atual.y - anterior.y) / lado;
            atualizar();
        });

        const soltar = evento => {
            toques.delete(evento.pointerId);
            if (toques.size < 2) distanciaInicial = 0;
        };
        canvas.addEventListener("pointerup", soltar);
        canvas.addEventListener("pointercancel", soltar);

        atualizar();

        // Resolve quando o modal sai da página (botões, X, fundo ou Esc)
        const observador = new MutationObserver(() => {
            if (!fundo.isConnected) {
                observador.disconnect();
                URL.revokeObjectURL(url);
                resolver(resultado);
            }
        });
        observador.observe(document.body, { childList: true });
    });
}

// Liga o editor a um bloco de foto do formulário: botão "Escolher foto", "Remover" e campo oculto
export function ligarSeletorDeFoto({ campo, botaoEscolher, botaoRemover, aoMudar, aoErro }) {
    function atualizarRemover() {
        botaoRemover.classList.toggle("oculto", !campo.value);
    }

    botaoEscolher.addEventListener("click", async () => {
        try {
            const foto = await escolherFotoDoDispositivo();
            if (foto) {
                campo.value = foto;
                aoMudar();
                atualizarRemover();
            }
        } catch (erro) {
            aoErro(erro.message);
        }
    });

    botaoRemover.addEventListener("click", async () => {
        const confirmado = await confirmar(
            "Remover foto",
            "A sua foto de perfil será removida. Você pode escolher outra a qualquer momento.",
            { textoConfirmar: "Sim, remover", perigo: true }
        );

        if (!confirmado) {
            return;
        }

        campo.value = "";
        aoMudar();
        atualizarRemover();
    });

    atualizarRemover();
    return atualizarRemover;
}

