// Botão "Continuar com Google" (Google Identity Services) das telas de login e cadastro
import { CONFIG } from "../config/api.js";
import { obterClienteGoogle } from "../services/sessaoService.js";

function carregarScriptGoogle() {
    return new Promise((resolver, rejeitar) => {
        if (window.google?.accounts?.id) {
            return resolver();
        }

        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.onload = resolver;
        script.onerror = rejeitar;
        document.head.append(script);
    });
}

// Mostra o botão dentro de #area-google; aoEntrar recebe a credencial devolvida pelo Google.
// Sem GOOGLE_CLIENT_ID no servidor (ou no modo demonstração) a área fica escondida.
export async function montarBotaoGoogle({ texto = "continue_with", aoEntrar }) {
    const area = document.querySelector("#area-google");

    if (!area || CONFIG.MODO_DEMO) {
        return;
    }

    const clienteId = await obterClienteGoogle();

    if (!clienteId) {
        return;
    }

    try {
        await carregarScriptGoogle();
    } catch {
        return;
    }

    window.google.accounts.id.initialize({
        client_id: clienteId,
        callback: ({ credential }) => aoEntrar(credential),
        ux_mode: "popup",
        locale: "pt-BR"
    });

    area.hidden = false;
    window.google.accounts.id.renderButton(area.querySelector(".botao-google"), {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: texto,
        logo_alignment: "left",
        locale: "pt-BR",
        width: Math.min(area.clientWidth || 400, 400)
    });
}
