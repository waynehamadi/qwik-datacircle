// An API's best plans as a table, called from Datacircle's API: a server render puts the table in the page.
import { component$, Resource, useResource$ } from '@builder.io/qwik';
import { shared } from '../cache';
import { DatacircleClient } from '../client';
import type { DatacircleBest } from '../types';
import { BestPlansTable } from './best-plans-table';

export interface BestPlansProps {
	/** The API's slug, like "email-finder". */
	api: string;
	/** How many plans to show, 1 to 50: 10 when left out. */
	limit?: number;
	/** The table's caption: "Best <API> plans" when left out, none when null. */
	caption?: string | null;
	/** A class of yours, beside `datacircle-best`. */
	class?: string;
	/** The API's address, to call it through a proxy of yours: https://api.datacircle.dev/v1 when left out. */
	baseUrl?: string;
}

export const BestPlans = component$<BestPlansProps>((props) => {
	const best = useResource$<DatacircleBest>(({ track }) => {
		const [api, limit, baseUrl] = track(() => [String(props.api ?? '').trim(), props.limit, props.baseUrl] as const);
		const client = new DatacircleClient({ baseUrl });
		return shared(client.bestUrl(api, { limit }), () => client.best(api, { limit }));
	});
	return (
		<Resource
			value={best}
			onPending={() => <p class="datacircle-loading">Loading…</p>}
			onRejected={(error) => <p class="datacircle-error">{error.message}</p>}
			onResolved={(answer) => <BestPlansTable best={answer} caption={props.caption} class={props.class} />}
		/>
	);
});
