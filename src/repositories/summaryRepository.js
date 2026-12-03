class SummaryRepository {
    constructor(db) {
        this.db = db;
    }

    getSummaryForIssue(issueId) {
        return this.db.prepare(`
            SELECT issue_id, dashboard_text, detail_text
            FROM summaries
            WHERE issue_id = ?
        `).get(issueId);
    }

    updateSummaryForIssue(issueId, detailText) {
        const result = this.db.prepare(`
            UPDATE summaries
            SET detail_text = ?
            WHERE issue_id = ?
        `).run(detailText, issueId);

        return result.changes ? this.getSummaryForIssue(issueId) : undefined;
    }
}

module.exports = SummaryRepository;