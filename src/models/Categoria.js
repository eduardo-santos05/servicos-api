import mongoose from 'mongoose'

const categoriaSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: [true, "O nome da categoria é obrigatório"],
        unique: true,
        trim: true
    },

    descricao: {
        type: String,
        trim: true,
        default: ""
    },

    ativo: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' }
})

const Categoria = mongoose.model("Categoria", categoriaSchema)

export default Categoria
