// Aplica a normalização dos modelos aos registros já gravados.
// Simular: npm run normalizar        Gravar: npm run normalizar -- --aplicar
import mongoose from "../config/conexao.js";
import Prestador from "../models/Prestador.js";
import Contratante from "../models/Contratante.js";
import Servico from "../models/Servico.js";
import Usuario from "../models/Usuario.js";
import Denuncia from "../models/Denuncia.js";
import { formatarNome } from "./normalizarTexto.js";

const aplicar = process.argv.includes("--aplicar");

for (const Modelo of [Usuario, Prestador, Contratante, Servico, Denuncia]) {
    let alterados = 0;

    for await (const doc of Modelo.find().cursor()) {
        // Reatribuir o valor executa o "set" do campo; só o que mudar é marcado como modificado
        const reatribuir = (alvo, caminhos) => caminhos.forEach(c => {
            const valor = alvo.get(c);
            if (typeof valor === "string") alvo.set(c, valor);
        });

        reatribuir(doc, Object.keys(Modelo.schema.paths).filter(c => Modelo.schema.paths[c].options.set));
        doc.enderecos?.forEach(e => reatribuir(e, Object.keys(e.schema.paths).filter(c => e.schema.paths[c].options.set)));
        doc.portfolio?.forEach(p => reatribuir(p, ["titulo", "descricao"]));

        if (doc.tipoPessoa === "PF") {
            doc.razaoSocialOuNomeCompleto = formatarNome(doc.razaoSocialOuNomeCompleto);
        }

        if (!doc.isModified()) continue;

        try {
            await (aplicar ? doc.save({ validateModifiedOnly: true }) : doc.validate({ validateModifiedOnly: true }));
            alterados++;
        } catch (erro) {
            console.warn(`${Modelo.modelName} ${doc._id}: corrija manualmente (${erro.message})`);
        }
    }

    console.log(`${Modelo.modelName}: ${alterados} registro(s) ${aplicar ? "atualizado(s)" : "a atualizar"}`);
}

await mongoose.disconnect();
