const mongoose = require('mongoose');

const briefSchema = new mongoose.Schema({

    user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
},

    originalRequest: {
        type: String,
        required: true
    },

    confirmedRequirements: [{
        requirement: String,
        evidence: String
    }],

    unclearRequirements: [{
        item: String,
        reason: String
    }],

    missingDecisions: [{
        decision: String,
        reason: String
    }],

    deliverables: [{
        task: String,
        basedOn: String,
        completed: {
            type: Boolean,
            default: false
        }
    }],

    clientQuestions: [{
    question: {
        type: String,
        required: true
    },

    relatesTo: {
        type: String
    },

    answer: {
        type: String,
        default: null
    },

    status: {
        type: String,
        enum: ['pending', 'answered'],
        default: 'pending'
    }
}],
scopeRisks: [{
    risk: {
        type: String,
        required: true
    },

    reason: {
        type: String,
        required: true
    },

    severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
    },

    relatedTo: {
        type: String
    },  
}],
changeHistory: [{
    summary: {
        type: String
    },

    addedRequirements: [{
        requirement: String,
        evidence: String
    }],

    resolvedAmbiguities: [{
        item: String,
        reason: String
    }],

    remainingRisks: [{
        risk: String,
        reason: String,
        severity: String,
        relatedTo: String
    }],

    newQuestions: [{
        question: String,
        relatesTo: String
    }],

    createdAt: {
        type: Date,
        default: Date.now
    }
}]
}, { timestamps: true });

const Brief = mongoose.model('Brief', briefSchema);

module.exports = Brief;