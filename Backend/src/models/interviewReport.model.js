const mongoose = require('mongoose');


const technicalQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const behavioralQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const skillGapSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [ true, "Skill is required" ]
    },
    severity: {
        type: String,
        enum: [ "low", "medium", "high" ],
        required: [ true, "Severity is required" ]
    }
}, {
    _id: false
})

const preparationPlanSchema = new mongoose.Schema({
    day: {
        type: Number,
        required: [ true, "Day is required" ]
    },
    focus: {
        type: String,
        required: [ true, "Focus is required" ]
    },
    tasks: [ {
        type: String,
        required: [ true, "Task is required" ]
    } ]
})

const interviewReportSchema = new mongoose.Schema({
    jobDescription: {
        type: String,
        required: [ true, "Job description is required" ]
    },
    resume: {
        type: String,
    },
    selfDescription: {
        type: String,
    },
    matchScore: {
        type: Number,
        min: 0,
        max: 100,
    },
    technicalQuestions: [ technicalQuestionSchema ],
    behavioralQuestions: [ behavioralQuestionSchema ],
    skillGaps: [ skillGapSchema ],
    preparationPlan: [ preparationPlanSchema ],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    },
    title: {
        type: String,
        required: [ true, "Job title is required" ]
    }
}, {
    timestamps: true
})


const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema);

// In-memory mock fallback when MongoDB is offline
const mockReports = [];

module.exports = {
    async create(data) {
        if (mongoose.connection.readyState === 1) {
            return interviewReportModel.create(data);
        }
        const report = {
            _id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...data
        };
        mockReports.push(report);
        return report;
    },
    async findOne(query = {}) {
        if (mongoose.connection.readyState === 1) {
            return interviewReportModel.findOne(query);
        }
        return mockReports.find((r) =>
            String(r._id) === String(query._id) &&
            (!query.user || String(r.user) === String(query.user))
        ) || null;
    },
    async findById(id) {
        if (mongoose.connection.readyState === 1) {
            return interviewReportModel.findById(id);
        }
        return mockReports.find((r) => String(r._id) === String(id)) || null;
    },
    find(query = {}) {
        if (mongoose.connection.readyState === 1) {
            return interviewReportModel.find(query);
        }
        const results = mockReports
            .filter((r) => !query.user || String(r.user) === String(query.user))
            .slice()
            .reverse();
        const chain = {
            sort() { return chain; },
            select() { return Promise.resolve(results); },
            then(resolve, reject) { return Promise.resolve(results).then(resolve, reject); }
        };
        return chain;
    }
};