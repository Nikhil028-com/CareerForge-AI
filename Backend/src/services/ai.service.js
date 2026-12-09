const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")

const FALLBACK_MODELS = [
    "gemini-4-hydrogen",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-2.5-flash"
]

function getAiClient() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured in environment variables.")
    }
    return new GoogleGenAI({
        apiKey,
        httpOptions: {
            headers: {
                "User-Agent": "aistudio-build"
            }
        }
    })
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function generateContentWithRetry({ contents, config }) {
    const ai = getAiClient()
    let lastError = null

    for (const model of FALLBACK_MODELS) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                const response = await ai.models.generateContent({
                    model,
                    contents,
                    config
                })
                return response
            } catch (err) {
                lastError = err
                const status = err?.status || err?.code || 0
                const msg = String(err?.message || "")
                const isRetryable =
                    status === 503 ||
                    status === 429 ||
                    status === 500 ||
                    msg.includes("503") ||
                    msg.includes("UNAVAILABLE") ||
                    msg.includes("high demand") ||
                    msg.includes("overloaded")

                const isModelNotFound =
                    status === 404 ||
                    msg.includes("404") ||
                    msg.includes("NOT_FOUND") ||
                    msg.includes("not found")

                if (isModelNotFound) {
                    // Immediately try next model in fallback list
                    break
                }

                if (isRetryable) {
                    const delayMs = attempt * 1500
                    console.warn(`[AI Service] Model ${model} busy (attempt ${attempt}/2), retrying in ${delayMs}ms...`)
                    await sleep(delayMs)
                    continue
                }

                // Non-retryable error (e.g. invalid API key 400/403)
                throw err
            }
        }
    }

    throw lastError || new Error("All Gemini models are currently busy. Please try again in a few seconds.")
}

const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question that can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The behavioral question that can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
    const prompt = `Generate a comprehensive interview preparation report for a candidate with the following details:
Resume: ${resume || "Not provided"}
Self Description: ${selfDescription || "Not provided"}
Job Description: ${jobDescription}`

    const response = await generateContentWithRetry({
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(interviewReportSchema),
        }
    })

    return JSON.parse(response.text)
}

/**
 * Pure Node.js PDF generator that converts HTML/text content into a valid PDF buffer
 * without requiring native Chromium/Puppeteer binaries.
 */
function generatePdfFromHtml(htmlContent) {
    const plainText = (htmlContent || "")
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<\/(h[1-6]|p|div|li|tr|br)>/gi, "\n")
        .replace(/<li[^>]*>/gi, "• ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/[ \t]+/g, " ")

    const rawLines = plainText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l, idx, arr) => l !== "" || (idx > 0 && arr[idx - 1] !== ""))

    // Wrap lines to ~85 chars
    const wrappedLines = []
    for (const line of rawLines) {
        if (line.length <= 85) {
            wrappedLines.push(line)
        } else {
            const words = line.split(" ")
            let current = ""
            for (const word of words) {
                if ((current + " " + word).trim().length <= 85) {
                    current = (current + " " + word).trim()
                } else {
                    if (current) wrappedLines.push(current)
                    current = word
                }
            }
            if (current) wrappedLines.push(current)
        }
    }

    const escapePdfText = (str) =>
        str
            .replace(/[^\x20-\x7E]/g, "-")
            .replace(/\\/g, "\\\\")
            .replace(/\(/g, "\\(")
            .replace(/\)/g, "\\)")

    const linesToRender = wrappedLines.slice(0, 52)
    let streamLines = [ "BT", "/F1 10 Tf", "50 780 Td", "14 TL" ]
    for (const line of linesToRender) {
        streamLines.push(`(${escapePdfText(line)}) Tj T*`)
    }
    streamLines.push("ET")
    const streamContent = streamLines.join("\n")

    const objects = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf-8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
        "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
    ]

    let pdf = "%PDF-1.4\n"
    const offsets = []
    for (const obj of objects) {
        offsets.push(Buffer.byteLength(pdf, "utf-8"))
        pdf += obj
    }

    const xrefOffset = Buffer.byteLength(pdf, "utf-8")
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    for (const offset of offsets) {
        pdf += `${String(offset).padStart(10, "0")} 00000 n \n`
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`

    return Buffer.from(pdf, "utf-8")
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the tailored resume")
    })

    const prompt = `Generate a tailored resume for a candidate with the following details:
Resume: ${resume || "Not provided"}
Self Description: ${selfDescription || "Not provided"}
Job Description: ${jobDescription}

The response must be a JSON object with a single field "html" containing clean HTML content of an ATS-friendly, well-structured professional resume tailored for the job description.`

    const response = await generateContentWithRetry({
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(resumePdfSchema),
        }
    })

    const jsonContent = JSON.parse(response.text)
    return generatePdfFromHtml(jsonContent.html)
}

module.exports = { generateInterviewReport, generateResumePdf }