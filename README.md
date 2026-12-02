# Commu:

To run
-  Install Node.js
- `npm install` to install dependencies


To run the server:
- `node server.js`

Open http://localhost:3000 in the browser to see the website running.

## Connect PatriotAI

1. Go to [PatriotAI](https://patriotai.gmu.edu/chat/onechat) and log in with your GMU account.
2. Open **Settings**, then **API Projects**.
3. Create a new API project and copy its **endpoint** and **primary key**.
4. Create a file named `.env` in the project folder, next to `server.js`. Add these lines, using your endpoint and primary key:

   ```env
   PATRIOT_AI_ENDPOINT=paste_endpoint_here
   PATRIOT_AI_API_KEY=paste_your_primary_key_here
   PATRIOT_AI_DEPLOYMENT=gpt-4o
   PATRIOT_AI_API_VERSION=2024-10-21
   ```

Keep your primary key and env private.

The architecture separates two responsibilities:
- Service: Handles the business logic
- Repository: Handles database access—SQL queries that save and retrieve decisions.

server.js runs and handles the server.

COMMU DB MOCK DATA:

| Table | Purpose | Fields |
|---|---|---|
| `issues` | Stores issue details | `id`, `title`, `status`, `priority`, `assignee`, `updated_label`, `project_id` |
| `summaries` | Stores short and full issue summaries | `issue_id`, `dashboard_text`, `detail_text` |
| `notifications` | Stores related GitHub, Slack, and email content | `id`, `issue_id`, `source`, `title`, `author`, `time_label`, `body`, `link_url`, `link_label`, `display_order` |
| `issue_source_counts` | Stores dashboard counts for each source | `issue_id`, `source`, `item_count` |
| `question_samples` | Stores sample questions and fixed answers | `id`, `issue_id`, `example_question`, `answer_label`, `answer_text`, `references_text`, `link_url`, `link_label` |
| `action_decisions` | Stores Confirm/Deny choices | `action_id`, `decision` |
