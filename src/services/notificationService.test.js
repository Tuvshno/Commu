const test = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const NotificationRepository = require('../repositories/notificationRepository');
const NotificationService = require('./notificationService');

function createDatabase() {
    const db = new Database(':memory:');
    db.exec(`
        CREATE TABLE issues (id INTEGER PRIMARY KEY);
        CREATE TABLE notifications (
            id INTEGER PRIMARY KEY,
            issue_id INTEGER NOT NULL REFERENCES issues(id),
            source TEXT NOT NULL CHECK (source IN ('github', 'slack', 'email')),
            title TEXT,
            author TEXT,
            time_label TEXT,
            body TEXT NOT NULL,
            link_url TEXT,
            link_label TEXT,
            display_order INTEGER NOT NULL,
            UNIQUE (issue_id, display_order)
        );
        CREATE TABLE issue_source_counts (
            issue_id INTEGER NOT NULL REFERENCES issues(id),
            source TEXT NOT NULL CHECK (source IN ('github', 'slack', 'email')),
            item_count INTEGER NOT NULL CHECK (item_count >= 0),
            PRIMARY KEY (issue_id, source)
        );
        INSERT INTO issues VALUES (18);
        INSERT INTO notifications (id, issue_id, source, body, display_order) VALUES
            (1, 18, 'github', 'Issue body', 1),
            (3, 18, 'slack', 'First message', 2),
            (4, 18, 'slack', 'Second message', 3);
        INSERT INTO issue_source_counts VALUES (18, 'github', 1), (18, 'slack', 2);
    `);
    return db;
}

function counts(db) {
    return Object.fromEntries(db.prepare('SELECT source, item_count FROM issue_source_counts')
        .all().map(row => [row.source, row.item_count]));
}

test('deletes a notification and decrements only its source count', () => {
    const db = createDatabase();
    try {
        const service = new NotificationService(new NotificationRepository(db));
        service.deleteNotification('3');
        assert.deepEqual(service.getNotificationsForIssue('18')[1].items.map(item => item.id), [4]);
        assert.deepEqual(counts(db), { github: 1, slack: 1 });
    } finally {
        db.close();
    }
});

test('never decrements a source count below zero', () => {
    const db = createDatabase();
    try {
        const service = new NotificationService(new NotificationRepository(db));
        db.prepare("UPDATE issue_source_counts SET item_count = 0 WHERE source = 'github'").run();
        service.deleteNotification('1');
        assert.equal(counts(db).github, 0);
    } finally {
        db.close();
    }
});

test('rejects missing ids and reports unknown ids without changing data', () => {
    const db = createDatabase();
    try {
        const service = new NotificationService(new NotificationRepository(db));
        assert.throws(() => service.deleteNotification(''), NotificationService.ValidationError);
        assert.throws(() => service.deleteNotification(undefined), NotificationService.ValidationError);
        assert.throws(() => service.deleteNotification('999'), NotificationService.NotFoundError);
        assert.throws(() => service.deleteNotification('abc'), NotificationService.NotFoundError);
        assert.equal(db.prepare('SELECT COUNT(*) AS count FROM notifications').get().count, 3);
        assert.deepEqual(counts(db), { github: 1, slack: 2 });
    } finally {
        db.close();
    }
});
