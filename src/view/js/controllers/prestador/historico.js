// Tela 20: histórico de serviços (concluídos e cancelados)
import { iniciarPaginaLista } from "../../components/paginaLista.js";

await iniciarPaginaLista({
    area: "prestador",
    pagina: "historico",
    titulo: "Histórico de serviços",
    status: ["Concluído", "Cancelado"],
    urlDetalhe: "solicitacao.html",
    vazioTitulo: "Histórico vazio",
    vazioTexto: "Serviços concluídos e cancelados aparecem nesta lista."
});
