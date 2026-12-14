// Tela 19: atendimentos (serviços aceitos em andamento)
import { iniciarPaginaLista } from "../../components/paginaLista.js";

await iniciarPaginaLista({
    area: "prestador",
    pagina: "atendimentos",
    titulo: "Atendimentos",
    status: ["Aceito", "Em andamento"],
    urlDetalhe: "solicitacao.html",
    vazioTitulo: "Nenhum atendimento em andamento",
    vazioTexto: "Os serviços que você aceitar aparecem nesta lista."
});
