const Database = require('better-sqlite3');

class ActionRepository {
    constructor(filename) {
        this.db = new Database(filename);

        this.db.exec(`
            CREATE TABLE IF NOT EXISTS action_decisions (
                action_id TEXT PRIMARY KEY,
                decision TEXT NOT NULL
            )
        `);
    }

    getActionsForIssue(issueId) {
        return this.db.prepare(`
            SELECT a.action_id, a.issue_id, a.title, a.description, a.evidence,
                a.preview_label, a.preview_text, a.confirm_label, a.display_order
            FROM suggested_actions a
            LEFT JOIN action_decisions d ON d.action_id = a.action_id
            WHERE a.issue_id = ?
                AND (d.decision IS NULL OR d.decision != 'denied')
            ORDER BY a.display_order
        `).all(issueId);
    }
    actionExists(actionId) {
        return this.db.prepare(`
            SELECT 1 FROM suggested_actions WHERE action_id = ?
        `).get(actionId) !== undefined;
    }

    saveDecision(actionId, decision) {
        const statement = this.db.prepare(`
            INSERT INTO action_decisions (action_id, decision)
            VALUES (?, ?)
            ON CONFLICT(action_id) DO UPDATE SET decision = excluded.decision
        `);

        statement.run(actionId, decision);
    }

    getDecision(actionId) {
        return this.db.prepare(`
            SELECT action_id, decision
            FROM action_decisions
            WHERE action_id = ?
        `).get(actionId);
    }

    close() {
        this.db.close();
    }
}

module.exports = ActionRepository;