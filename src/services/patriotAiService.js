class PatriotAiService {
    constructor(env = process.env, fetchRequest = fetch) {
        this.env = env;
        this.fetchRequest = fetchRequest;
    }

    async answer(messages) {
        // Get env vars
        const env = this.env;
        const key = env.PATRIOT_AI_API_KEY;
        if (!key?.trim()) throw new Error('PatriotAI is not set. Set PATRIOT_AI_API_KEY on the server.');
        let url;

        // Connect
        try {
            url = new URL(env.PATRIOT_AI_ENDPOINT);
            if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error();
            url.pathname = url.pathname.replace(/\/$/, '') + '/openai/deployments/' +
                encodeURIComponent(env.PATRIOT_AI_DEPLOYMENT) + '/chat/completions';
            url.searchParams.set('api-version', env.PATRIOT_AI_API_VERSION);
        } catch {
            throw new Error('PatriotAI server configuration is invalid.');
        }

        // Send the conversation and wait
        try {
            const response = await this.fetchRequest(url, {
                method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
                headers: { 'Content-Type': 'application/json', 'api-key': key.trim() },
                body: JSON.stringify({ messages, max_tokens: 800, stream: false })
            });
            if (!response.ok) {
                if (response.status === 429) throw new Error('PatriotAI is busy or its quota has been reached. Please try again later.');
                throw new Error('PatriotAI could not answer. Check the server API configuration or try again later.');
            }
            const data = await response.json();
            const answer = data?.choices?.[0]?.message?.content;
            if (typeof answer !== 'string' || !answer.trim()) throw new Error('PatriotAI returned no answer. Please try rephrasing your question.');
            return answer.trim();
        } catch {
            throw new Error('Could not reach PatriotAI or the request timed out. Please try again.');
        }
    }
}

module.exports = PatriotAiService;
