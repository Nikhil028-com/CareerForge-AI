const mongoose = require('mongoose')


const blacklistTokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [ true, "token is required to be added in blacklist" ]
    }
}, {
    timestamps: true
})

const tokenBlacklistModel = mongoose.model("blacklistTokens", blacklistTokenSchema)

// In-memory mock fallback when MongoDB is offline
const mockBlacklist = new Set()

module.exports = {
    async findOne({ token } = {}) {
        if (mongoose.connection.readyState === 1) {
            return tokenBlacklistModel.findOne({ token })
        }
        return mockBlacklist.has(token) ? { token } : null
    },
    async create({ token } = {}) {
        if (mongoose.connection.readyState === 1) {
            return tokenBlacklistModel.create({ token })
        }
        if (token) mockBlacklist.add(token)
        return { token }
    }
}