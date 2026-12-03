// The answers the hooks and BestPlans got, shared by address: a call asked again within 5 minutes, by any component, is not
// sent again. On a server this keeps a page's renders under the API's 60 calls a minute. A failed call is not kept.
const KEEP_MS = 5 * 60_000;
const MOST = 200;

const answers = new Map<string, { at: number; answer: Promise<unknown> }>();

/** The answer of `url`: the one kept when it is fresh, else `call()`'s, kept. */
export function shared<T>(url: string, call: () => Promise<T>): Promise<T> {
	const now = Date.now();
	const kept = answers.get(url);
	if (kept && now - kept.at < KEEP_MS) return kept.answer as Promise<T>;
	const answer = call();
	answers.delete(url);
	answers.set(url, { at: now, answer });
	answer.catch(() => {
		if (answers.get(url)?.answer === answer) answers.delete(url);
	});
	while (answers.size > MOST) answers.delete(answers.keys().next().value!);
	return answer;
}

/** Forgets every answer kept, so that the next call of each is sent again. */
export function forgetDatacircleAnswers(): void {
	answers.clear();
}
