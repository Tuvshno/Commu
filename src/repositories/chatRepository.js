class ChatRepository {
    constructor(db) {
        this.db = db;
        db.exec(`
            CREATE TABLE IF NOT EXISTS issue_chats (
                id INTEGER PRIMARY KEY,
                issue_id INTEGER NOT NULL REFERENCES issues(id),
                question TEXT NOT NULL,
                answer_label TEXT NOT NULL,
                answer_text TEXT NOT NULL,
                references_text TEXT NOT NULL,
                link_url TEXT NOT NULL,
                link_label TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS issue_chats_issue_id_id ON issue_chats(issue_id, id);
        `);
    }

    getChatsForIssue(issueId) {
        return this.db.prepare('SELECT * FROM issue_chats WHERE issue_id = ? ORDER BY id').all(issueId);
    }

    getRecentChatsForIssue(issueId) {
        return this.db.prepare(`
            SELECT * FROM (
                SELECT * FROM issue_chats WHERE issue_id = ? ORDER BY id DESC LIMIT 5
            ) ORDER BY id
        `).all(issueId);
    }

    saveChat(issueId, question, answer) {
        const result = this.db.prepare(`
            INSERT INTO issue_chats (issue_id, question, answer_label, answer_text,
                references_text, link_url, link_label)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(issueId, question, answer.answer_label, answer.answer_text,
            answer.references_text, answer.link_url, answer.link_label);
        return this.db.prepare('SELECT * FROM issue_chats WHERE id = ?').get(result.lastInsertRowid);
    }
}

module.exports = ChatRepository;
