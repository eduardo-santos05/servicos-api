import mongoose from 'mongoose'

let feedbackSchema = new mongoose.Schema({
    nota: {
        type: Number,
        min: [1, "A nota mínima é 1"],
        max: [5, "A nota máxima é 5"]
    },
    comentario: {
        texto: {
            type: String,
            required: [true, "O comentário precisa ser um texto"]
        }
    },
    criadoEm: {
        type: Date,
        default: Date.now
    }
}, { _id: false })

let servicoSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: [true, "O título do serviço é obrigatório"],
        trim: true,
        index: 'text'
    },

    descricao: {
        type: String,
        required: [true, "A descrição do serviço é obrigatória"],
        trim: true
    },

    categoria: {
        id: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'Categoria'
        },
        nome: { 
            type: String, 
            required: [true, "O nome da categoria é obrigatório"]
        },
        subcategoriaId: { type: mongoose.Schema.Types.ObjectId },
        subcategoriaNome: { type: String }
    },

    tipoServico: {
        type: String,
        enum: ['pontual', 'recorrente', 'projeto'],
        default: 'pontual'
    },

    modalidadeAtendimento: {
        type: String,
        enum: ['presencial', 'remoto', 'hibrido'],
        required: [true, "A modalidade de atendimento é obrigatória"]
    },

    precificacao: {
        modelo: { 
            type: String, 
            enum: ['fixo', 'por_hora', 'por_m2', 'sob_orcamento'], 
            required: [true, "O modelo da precificação do serviço é obrigatório"] 
        },
        precoBase: { type: Number, min: 0 }, // Em centavos
        moeda: { type: String, default: 'BRL' },
        duracaoEstimadaMinutos: { type: Number }
    },

    prestadorId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Prestador', 
        required: [true, "O ID do prestador é obrigatório"] 
    },

    // Vazio quando o serviço foi cadastrado pelo próprio prestador (serviço do catálogo, sem atendimento)
    contratanteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contratante',
        default: null
    },

    // Informações do atendimento informadas pelo contratante na solicitação
    localAtendimento: {
        type: String,
        trim: true
    },

    periodoDesejado: {
        type: String,
        trim: true
    },

    tags: [{ type: String, trim: true }],
 
    feedback: {
        type: feedbackSchema,
        default: undefined
    },

    avaliacao: {
        media: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },

        total: {
            type: Number,
            default: 0
        }
    },

    comentarios: [
        {
            texto: {
                type: String,
                required: [true, "O comentario precisa de um texto"]
            }
        }
    ],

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
        enum: ['rascunho', 'ativo', 'pausado', 'arquivado'],
        default: 'rascunho'
    },

    statusAtendimento: {
        type: String,
        enum: ['Solicitado', 'Aceito', 'Concluído', 'Cancelado'],
        default: 'Solicitado'
    }

},
{
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' }
})

servicoSchema.index({ 'categoria.id': 1, statusPublicacao: 1, ativo: 1 });
servicoSchema.index({ prestadorId: 1, ativo: 1 });
servicoSchema.index({ contratanteId: 1, ativo: 1 });

let Servico = mongoose.model("Servico", servicoSchema)

export default Servico