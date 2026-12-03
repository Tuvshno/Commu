// Load local API settings at startup. A missing .env is fine when the host supplies them.
try { process.loadEnvFile(require('node:path').join(__dirname, '.env')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const express = require('express');
const path = require('path');
const ActionRepository = require('./src/repositories/actionRepository');
const ActionService = require('./src/services/actionService');
const IssueRepository = require('./src/repositories/issueRepository');
const IssueService = require('./src/services/issueService');
const PatriotAiService = require('./src/services/patriotAiService');
const QuestionService = require('./src/services/questionservice');
const ChatRepository = require('./src/repositories/chatRepository');
const NotificationRepository = require('./src/repositories/notificationRepository');
const NotificationService = require('./src/services/notificationService');
const SummaryRepository = require('./src/repositories/summaryRepository');
const SummaryService = require('./src/services/summaryService');
const ProjectRepository = require('./src/repositories/projectRepository');
const ProjectService = require('./src/services/projectService');


const app = express();
const port = process.env.PORT || 3000;


const repository = new ActionRepository(process.env.COMMU_DB_PATH || path.join(__dirname, 'commu.db'));
const actionService = new ActionService(repository);
const issueService = new IssueService(new IssueRepository(repository.db));
const notificationService = new NotificationService(new NotificationRepository(repository.db));
const summaryService = new SummaryService(new SummaryRepository(repository.db));
const questionService = new QuestionService(new PatriotAiService(), summaryService, notificationService,
    new ChatRepository(repository.db));
const projectService = new ProjectService(new ProjectRepository(repository.db), new IssueRepository(repository.db));


app.use(express.json());

app.get('/api/projects', (req, res) => {
    res.json(projectService.getProjects());
});

app.get('/api/projects/:projectId/issues', (req, res) => {
    res.json(projectService.getIssues(req.params.projectId));
});


app.get('/api/issues/:issueId', (req, res) => {
    res.json(issueService.getIssue(req.params.issueId));
});

app.post('/api/projects/:projectId/issues', (req, res) => {
    const issue = issueService.createIssue(req.params.projectId, req.body);
    res.status(201).json(issue);
});

app.patch('/api/issues/:issueId', (req, res) => {
    const issue = issueService.updateIssueTitle(req.params.issueId, req.body?.title);
    res.json(issue);
});

app.get('/api/issues/:issueId/notifications', (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    res.json(notificationService.getNotificationsForIssue(String(issue.id)));
});

app.get('/api/issues/:issueId/summary', (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    res.json(summaryService.getSummaryForIssue(issue.id) ?? null);
});

app.put('/api/issues/:issueId/summary', (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    const summary = summaryService.updateSummaryForIssue(
        issue.id,
        req.body?.detail_text
    );
    res.json(summary);
});

app.get('/api/issues/:issueId/actions', (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    res.json(actionService.getActionsForIssue(issue.id));
});


app.get('/api/issues/:issueId/questions', (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    res.set('Cache-Control', 'no-store');
    res.json(questionService.getChats(issue.id));
});

app.post('/api/issues/:issueId/questions', async (req, res) => {
    const issue = issueService.getIssue(req.params.issueId);
    res.json(await questionService.getAnswer(issue, req.body?.question));
});


app.get('/api/actions/:actionId', (req, res) => {
    const decision = actionService.getDecision(req.params.actionId);
    res.json(decision ?? null);
});


app.put('/api/actions/:actionId', (req, res) => {
    const decision = actionService.saveDecision(
        req.params.actionId,
        req.body && req.body.decision
    );
    res.json(decision);
});


app.delete('/api/notifications/:notificationId', (req, res) => {
    notificationService.deleteNotification(req.params.notificationId);
    res.status(204).end();
});


const publicFiles = new Set([
    'index.html',
    'issue.html',
    'summary.html',
    'notifications.html',
    'actions.html',
    'question.html',
    'styles.css',
    'ui.js'
]);


app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


app.get('/:file', (req, res, next) => {
    if (!publicFiles.has(req.params.file)) {
        return next();
    }


    res.sendFile(path.join(__dirname, 'public', req.params.file));
});


app.use((err, req, res, next) => {
    if (err instanceof IssueService.NotFoundError ||
        err instanceof NotificationService.NotFoundError ||
        err instanceof ProjectService.NotFoundError ||
        err instanceof SummaryService.NotFoundError) {
        return res.status(404).json({ error: err.message });
    }


    if (err instanceof ActionService.ValidationError || err instanceof IssueService.ValidationError ||
        err instanceof NotificationService.ValidationError ||
        err instanceof ProjectService.ValidationError ||
        err instanceof SummaryService.ValidationError) {
        return res.status(400).json({ error: err.message });
    }


    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON body.' });
    }


    console.error(err);
    res.status(500).json({ error: 'Could not process the request.' });
});


app.listen(port, () => {
    console.log(`Commu is running at http://localhost:${port}`);
});
