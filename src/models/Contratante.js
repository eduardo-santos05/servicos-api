import { linha, local, uf, cep, REGRA_CEP, REGRA_UF } from "../utils/normalizarTexto.js";
import mongoose from "mongoose";

const enderecoSchema = new mongoose.Schema({
    apelido: {
        type: String, set: linha,
        default: "Principal"
    },

    principal: {
        type: Boolean,
        default: false
    },

    cep: {
        type: String, set: cep, match: REGRA_CEP,
        required: true
    },

    logradouro: {
        type: String, set: local,
        required: true
    },

    numero: {
        type: String, set: linha,
        required: true
    },

    complemento: {
        type: String, set: linha,
    },

    bairro: {
        type: String, set: local,
        required: true
    },

    cidade: {
        type: String, set: local,
        required: true
    },

    estado: {
        type: String, set: uf, enum: REGRA_UF,
        required: true,
        maxlength: 2
    },

    pontoReferencia: {
        type: String, set: linha,
    }
});

let contratanteSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true,
        unique: true
    },

    tipoPessoa: {
        type: String,
        enum: ["PF", "PJ"],
        required: [true, "O tipo de pessoa é obrigatório"]
    },

    // Nome público (apelido ou nome fantasia). Opcional para a pessoa: o service copia o nome formal quando vem vazio
    nomeExibicao: {
        type: String,
        required: [true, "O nome de exibição é obrigatório"],
        trim: true
    },

    // Nome formal: nome completo (PF) ou razão social (PJ)
    razaoSocialOuNomeCompleto: {
        type: String,
        required: [true, "O nome completo ou razão social é obrigatório"],
        trim: true
    },

    // Documento titular único: CPF (PF) ou CNPJ (PJ)
    documento: {
        type: String,
        required: [true, "O documento de CPF ou CNPJ é obrigatório"],
        unique: true
    },

    // PJ: CPF do responsável legal
    cpfResponsavel: {
        type: String,
        default: null
    },

    fotoPerfilUrl: {
        type: String
    },

    contato: {
        telefone: { type: String, required: true },
        whatsapp: { type: String },
        emailFaturamento: { type: String, lowercase: true, trim: true }
    },

    // Endereços para atendimento
    enderecos: {
        type: [enderecoSchema],
        validate: {
            validator: function (enderecos) {
                if (!enderecos || enderecos.length === 0) {
                    return true;
                }
                const principais = enderecos.filter(endereco => endereco.principal === true);
                return principais.length === 1;
            },
            message: "Deve existir exatamente um endereço principal."
        }
    },

    metricas: {
        contratacoesConcluidas: { type: Number, default: 0 },
        cancelamentos: { type: Number, default: 0 }
    },

    ativo: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" }
});

contratanteSchema.index({ 'enderecos.cidade': 1, 'enderecos.estado': 1 });

let Contratante = mongoose.model("Contratante", contratanteSchema);

export default Contratante;
