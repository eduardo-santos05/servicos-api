// Tela 9: minhas solicitações
import { iniciarPaginaLista } from "../../components/paginaLista.js";

await iniciarPaginaLista({
    area: "contratante",
    pagina: "solicitacoes",
    titulo: "Minhas solicitações",
    status: ["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"],
    urlDetalhe: "contratacao.html",
    vazioTitulo: "Nenhuma solicitação por aqui",
    vazioTexto: "As solicitações que você enviar aparecem nesta lista."
});
