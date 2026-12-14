import Contratante from "../models/Contratante.js";
import Prestador from "../models/Prestador.js";

// Um mesmo CPF/CNPJ só pode pertencer a uma conta. A mesma conta pode usá-lo nos dois perfis
// (contratante e prestador), mas outra conta não, em nenhum dos dois cadastros.
export async function documentoEmUsoPorOutraConta(documento, usuarioId) {
    const filtro = { documento, usuarioId: { $ne: usuarioId } };

    const [contratante, prestador] = await Promise.all([
        Contratante.exists(filtro),
        Prestador.exists(filtro)
    ]);

    return Boolean(contratante || prestador);
}
