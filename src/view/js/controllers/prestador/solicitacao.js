// Tela 16: detalhes da solicitação
import { iniciarPainel } from "../../components/painel.js";
import { montarDetalhe } from "../../components/detalheServico.js";

await iniciarPainel({ area: "prestador", pagina: "solicitacoes", titulo: "Detalhes da solicitação" });
await montarDetalhe({ papel: "prestador" });
