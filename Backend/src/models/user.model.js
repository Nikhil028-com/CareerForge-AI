const mongoose = require("mongoose")


const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [ true, "username already taken" ],
        required: true,
    },

    email: {
        type: String,
        unique: [ true, "Account already exists with this email address" ],
        required: true,
    },

    password: {
        type: String,
        required: true
    }
})

const userModel = mongoose.model("users", userSchema)
const bcrypt = require("bcryptjs")

// In-memory mock fallback when MongoDB is offline (pre-seeded with a demo account)
const mockUsers = [
    {
        _id: "65f1a2b3c4d5e6f7a8b9c0d1",
        username: "demo",
        email: "demo@example.com",
        password: bcrypt.hashSync("password123", 10)
    }
]

module.exports = {
    async findOne(query = {}) {
        if (mongoose.connection.readyState === 1) {
            return userModel.findOne(query)
        }
        return mockUsers.find((u) => {
            if (query.$or) {
                return query.$or.some((cond) =>
                    (cond.username && u.username === cond.username) ||
                    (cond.email && u.email === cond.email)
                )
            }
            if (query.email) return u.email === query.email
            if (query.username) return u.username === query.username
            return false
        }) || null
    },
    async create(data) {
        if (mongoose.connection.readyState === 1) {
            return userModel.create(data)
        }
        const newUser = {
            _id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
            ...data
        }
        mockUsers.push(newUser)
        return newUser
    },
    async findById(id) {
        if (mongoose.connection.readyState === 1) {
            return userModel.findById(id)
        }
        return mockUsers.find((u) => String(u._id) === String(id)) || null
    }
}