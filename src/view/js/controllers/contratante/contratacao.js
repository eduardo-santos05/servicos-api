// Tela 11: detalhes da contratação
import { iniciarPainel } from "../../components/painel.js";
import { montarDetalhe } from "../../components/detalheServico.js";

await iniciarPainel({ area: "contratante", pagina: "contratacoes", titulo: "Detalhes da contratação" });
await montarDetalhe({ papel: "contratante" });
