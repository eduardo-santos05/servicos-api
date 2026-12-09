import mongoose from 'mongoose'

// Pedido de redefinição de senha. Guarda apenas o hash do token enviado ao usuário.
const recuperacaoSenhaSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },

    tokenHash: {
        type: String,
        required: true,
        unique: true
    },

    // O MongoDB apaga o documento sozinho depois desta data
    expiraEm: {
        type: Date,
        required: true,
        expires: 0
    },

    usadoEm: {
        type: Date,
        default: null
    }
}, {
    timestamps: { createdAt: 'criadoEm', updatedAt: false }
})

const RecuperacaoSenha = mongoose.model("RecuperacaoSenha", recuperacaoSenhaSchema)

export default RecuperacaoSenha
