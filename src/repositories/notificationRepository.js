class NotificationRepository {
    constructor(db) {
        this.db = db;
    }

    getNotificationsForIssue(issueId) {
        return this.db.prepare(`
            SELECT id, issue_id, source, title, author, time_label, body, link_url, link_label
            FROM notifications
            WHERE issue_id = ?
            ORDER BY display_order
        `).all(issueId);
    }

    deleteNotification(notificationId) {
        return this.db.transaction(() => {
            const notification = this.db.prepare(`
                SELECT id, issue_id, source
                FROM notifications
                WHERE id = ?
            `).get(notificationId);

            if (!notification) {
                return false;
            }

            this.db.prepare(`
                DELETE FROM notifications
                WHERE id = ?
            `).run(notification.id);

            this.db.prepare(`
                UPDATE issue_source_counts
                SET item_count = MAX(item_count - 1, 0)
                WHERE issue_id = ? AND source = ?
            `).run(notification.issue_id, notification.source);

            return true;
        })();
    }
}

module.exports = NotificationRepository;