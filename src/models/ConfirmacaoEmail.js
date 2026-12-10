import mongoose from 'mongoose'

// Pedido de confirmação de e-mail feito no cadastro. Guarda apenas o hash do token enviado ao usuário.
const confirmacaoEmailSchema = new mongoose.Schema({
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
    }
}, {
    timestamps: { createdAt: 'criadoEm', updatedAt: false }
})

const ConfirmacaoEmail = mongoose.model("ConfirmacaoEmail", confirmacaoEmailSchema)

export default ConfirmacaoEmail
