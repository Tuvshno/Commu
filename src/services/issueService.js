class ValidationError extends Error {}
class NotFoundError extends Error {}

const PRIORITIES = ['High Priority', 'Medium Priority', 'Low Priority'];
const MAX_TITLE_LENGTH = 200;
const MAX_ASSIGNEE_LENGTH = 50;

//helper functions...
function parsePositiveInteger(value, message) {
    if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
        throw new ValidationError(message);
    }
    return Number(value);
}

function cleanTitle(title) {
    if (typeof title !== 'string' || !title.trim()) {
        throw new ValidationError('Title is required.');
    }
    const trimmed = title.trim();
    if (trimmed.length > MAX_TITLE_LENGTH) {
        throw new ValidationError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
    }
    return trimmed;
}

class IssueService {
    constructor(repository) {
        this.repository = repository;
    }

    getIssue(issueId) {
        if (!/^\d+$/.test(issueId) || !Number.isSafeInteger(Number(issueId)) || Number(issueId) < 1) {
            throw new ValidationError('Issue ID must be a positive integer.');
        }

        const issue = this.repository.getIssue(Number(issueId));
        if (!issue) {
            throw new NotFoundError('Issue not found.');
        }

        return issue;
    }

        createIssue(projectId, input) {
        const id = parsePositiveInteger(projectId, 'Project ID must be a positive integer.');
        if (!this.repository.projectExists(id)) {
            throw new NotFoundError('Project not found.');
        }

        const { title, priority, assignee } = input ?? {};
        const cleanedTitle = cleanTitle(title);

        if (!PRIORITIES.includes(priority)) {
            throw new ValidationError('Priority must be one of: ' + PRIORITIES.join(', ') + '.');
        }
        if (typeof assignee !== 'string' || !assignee.trim() || assignee.trim().length > MAX_ASSIGNEE_LENGTH) {
            throw new ValidationError('Assignee is required.');
        }

        return this.repository.createIssue({
            title: cleanedTitle,
            status: 'Open',
            priority,
            assignee: assignee.trim(),
            updatedLabel: 'Today',
            projectId: id
        });
    }

    updateIssueTitle(issueId, title) {
        const id = parsePositiveInteger(issueId, 'Issue ID must be a positive integer.');
        const cleanedTitle = cleanTitle(title);

        if (!this.repository.getIssue(id)) {
            throw new NotFoundError('Issue not found.');
        }

        return this.repository.updateIssueTitle(id, cleanedTitle);
    }
}

module.exports = IssueService;
module.exports.ValidationError = ValidationError;
module.exports.NotFoundError = NotFoundError;
