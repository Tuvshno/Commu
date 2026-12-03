class ValidationError extends Error {}
class NotFoundError extends Error {}

class SummaryService {
    constructor(repository) {
        this.repository = repository;
    }

    getSummaryForIssue(issueId) {
        return this.repository.getSummaryForIssue(issueId);
    }

    updateSummaryForIssue(issueId, detailText) {
        if (typeof detailText !== 'string' || !detailText.trim()) {
            throw new ValidationError('Summary text must not be empty.');
        }

        const summary = this.repository.updateSummaryForIssue(issueId, detailText);
        if (!summary) {
            throw new NotFoundError('Summary not found.');
        }

        return summary;
    }
}

module.exports = SummaryService;
module.exports.ValidationError = ValidationError;
module.exports.NotFoundError = NotFoundError;