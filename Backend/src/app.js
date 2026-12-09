const express = require("express")
const path = require("path")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: true,
    credentials: true
}))

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

// Serve built frontend static files
const frontendDistPath = path.join(__dirname, "../../Frontend/dist")
app.use(express.static(frontendDistPath))

// SPA fallback for non-API GET routes
app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
        return res.sendFile(path.join(frontendDistPath, "index.html"))
    }
    next()
})

// Route-level fallback for database queries when MongoDB is offline
app.use((err, req, res, next) => {
    if (err.name === "MongooseError" || err.name === "MongoNetworkError" || (err.message && err.message.includes("buffering timed out"))) {
        console.warn("[AI Studio] Database offline — returning mock empty response")
        if (req.method === "GET") {
            return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {})
        }
        return res.status(503).json({ error: "Service temporarily unavailable (database offline)" })
    }
    next(err)
})

module.exports = app