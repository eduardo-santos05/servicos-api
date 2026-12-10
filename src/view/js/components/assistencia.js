// Ponto único que liga os sistemas de ajuda e de acessibilidade em todas as telas
// (chamado pelo cabeçalho público, pelo painel e pelas telas de autenticação)
import { hidratarIcones } from "../utils/icones.js";
import { iniciarAcessibilidade } from "./acessibilidade.js";
import { iniciarAjuda } from "./ajuda.js";

export function iniciarAssistencia() {
    if (document.querySelector(".assistencia")) {
        return;
    }

    const dock = document.createElement("div");
    dock.className = "assistencia";
    dock.setAttribute("role", "region");
    dock.setAttribute("aria-label", "Ajuda e acessibilidade");
    document.body.append(dock);

    iniciarAcessibilidade(dock);
    iniciarAjuda(dock);
    hidratarIcones(dock);
}
