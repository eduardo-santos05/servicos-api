import mongoose from 'mongoose'

const denunciaSchema = new mongoose.Schema({
    // Usuário que registrou a denúncia
    denuncianteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },

    // Nome do denunciante no momento do registro
    denunciante: {
        type: String,
        required: true,
        trim: true
    },

    // Quem está sendo denunciado (nome do prestador, do contratante ou do serviço)
    denunciado: {
        type: String,
        required: [true, "Informe quem está sendo denunciado"],
        trim: true
    },

    servicoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Servico',
        default: null
    },

    descricao: {
        type: String,
        required: [true, "A descrição da denúncia é obrigatória"],
        trim: true
    },

    status: {
        type: String,
        enum: ['Aberta', 'Resolvida'],
        default: 'Aberta'
    },

    providencia: {
        type: String,
        trim: true,
        default: ""
    },

    resolvidoEm: {
        type: Date,
        default: null
    }
}, {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' }
})

denunciaSchema.index({ status: 1, criadoEm: -1 });
denunciaSchema.index({ denuncianteId: 1 });

const Denuncia = mongoose.model("Denuncia", denunciaSchema)

export default Denuncia
