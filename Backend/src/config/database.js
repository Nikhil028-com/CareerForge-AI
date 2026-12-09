const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")
const userModel = require("../models/user.model")

mongoose.set("bufferCommands", false) // CRITICAL: fail fast, don't hang

async function connectToDB() {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URI
    if (!uri) {
        console.warn("MongoDB URI not configured — using in-memory mock store")
        return
    }
    try {
        await mongoose.connect(uri)
        console.log("Connected to Database")

        // Ensure default demo account exists in MongoDB
        const existingDemo = await userModel.findOne({ email: "demo@example.com" })
        if (!existingDemo) {
            const hash = await bcrypt.hash("password123", 10)
            await userModel.create({
                username: "demo",
                email: "demo@example.com",
                password: hash
            })
        }
    } catch (err) {
        console.warn("MongoDB not connected — using in-memory mock store")
    }
}

module.exports = connectToDB