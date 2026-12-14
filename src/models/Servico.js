import { linha, paragrafo } from "../utils/normalizarTexto.js";
import mongoose from "mongoose";

let feedbackSchema = new mongoose.Schema({
    nota: {
        type: Number,
        min: [1, "A nota mínima é 1"],
        max: [5, "A nota máxima é 5"]
    },
    comentario: {
        // Vazio quando o contratante apaga o comentário ou a moderação o oculta
        texto: { type: String }
    },
    criadoEm: {
        type: Date,
        default: Date.now
    },
    editadoEm: { type: Date },
    ocultadoEm: { type: Date },
    // Registro interno da moderação: nunca é devolvido pelas consultas
    moderacao: {
        motivo: { type: String, select: false },
        adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", select: false },
        textoOriginal: { type: String, select: false }
    }
}, { _id: false });

let servicoSchema = new mongoose.Schema({
    titulo: {
        type: String, set: linha,
        required: [true, "O título do serviço é obrigatório"],
        trim: true,
        index: "text"
    },

    descricao: {
        type: String, set: paragrafo,
        required: [true, "A descrição do serviço é obrigatória"],
        trim: true
    },

    categoria: {
        id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Categoria"
        },
        nome: {
            type: String,
            required: [true, "O nome da categoria é obrigatório"]
        },
    },

    tipoServico: {
        type: String,
        enum: ["pontual", "recorrente", "projeto"],
        default: "pontual"
    },

    modalidadeAtendimento: {
        type: String,
        enum: ["presencial", "remoto", "hibrido"],
        required: [true, "A modalidade de atendimento é obrigatória"]
    },

    precificacao: {
        modelo: {
            type: String,
            enum: ["fixo", "por_hora", "por_m2", "sob_orcamento"],
            required: [true, "O modelo da precificação do serviço é obrigatório"]
        },
        precoBase: { type: Number, min: 0 }, // Em centavos
        moeda: { type: String, default: "BRL" },
        duracaoEstimadaMinutos: { type: Number }
    },

    prestadorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Prestador",
        required: [true, "O ID do prestador é obrigatório"]
    },

    // Vazio quando o serviço foi cadastrado pelo próprio prestador (serviço do catálogo, sem atendimento)
    contratanteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Contratante",
        default: null
    },

    // Informações do atendimento informadas pelo contratante na solicitação
    localAtendimento: {
        type: String, set: linha,
        trim: true
    },

    periodoDesejado: {
        type: String, set: linha,
        trim: true
    },

    tags: [{ type: String, trim: true }],

    feedback: {
        type: feedbackSchema,
        default: undefined
    },

    ativo: {
        type: Boolean,
        default: true
    },

    inativadoEm: {
        type: Date,
        default: null
    },

    statusPublicacao: {
        type: String,
        enum: ["rascunho", "ativo", "pausado", "arquivado"],
        default: "rascunho"
    },

    statusAtendimento: {
        type: String,
        enum: ["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"],
        default: "Solicitado"
    },

    historicoAtendimento: [{
        statusAnterior: { type: String },
        statusNovo: { type: String, required: true },
        alteradoPor: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", default: null },
        papel: { type: String, enum: ["sistema", "prestador", "contratante", "admin"], required: true },
        justificativa: { type: String, trim: true, maxlength: 500 },
        criadoEm: { type: Date, default: Date.now }
    }]

},
{
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" }
});

servicoSchema.index({ 'categoria.id': 1, statusPublicacao: 1, ativo: 1 });
servicoSchema.index({ prestadorId: 1, ativo: 1 });
servicoSchema.index({ contratanteId: 1, ativo: 1 });

servicoSchema.pre("save", function () {
    if (this.isNew && this.contratanteId && this.historicoAtendimento.length === 0) {
        this.historicoAtendimento.push({ statusNovo: this.statusAtendimento, papel: "sistema", criadoEm: this.criadoEm || new Date() });
    }
});

let Servico = mongoose.model("Servico", servicoSchema);

export default Servico;
